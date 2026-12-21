# B+ Tree Storage Engine — Design Spec

Date: 2026-12-21  
Status: approved  
Goal: learn B-trees by building a small storage engine with a pager, an on-disk B+ tree, WAL, transactions, and crash recovery.

## 1. Purpose

This repo is a Rust library for learning B+ tree structure and the path data takes from the API down to disk.

The learner must be able to observe:

- B+ tree nodes stored in 4KB pages
- search walking from root to leaf by `page_id`
- insert causing leaf/internal splits, which may increase tree height
- delete causing borrow or merge
- scan following leaf links
- commit succeeding only after the WAL has been `fsync`ed
- recovery replaying the WAL when the DB is reopened after a crash

## 2. Scope

### In scope

- Language: Rust
- Key-value API: `put`, `get`, `delete`, `scan`
- One process, one thread
- Pager + `data.db` file
- On-disk B+ tree, packed cells with max key 64 bytes and max value 256 bytes
- WAL file `data.wal` with full-page redo
- Transactions: `begin` / `commit` / `rollback`
- Auto-commit when `put` / `delete` is called outside a transaction
- Recovery on DB open
- Tests compared against `BTreeMap`, plus persistence and simulated-crash tests

### Out of scope

- SQL, parser, planner
- Multiple threads, lock manager, MVCC
- Large buffer pool / complex eviction
- Slotted pages, arbitrary-length keys/values
- Background checkpoint, complex WAL truncation
- Compression, replication, encryption

Slotted pages are a later extension after split/merge works. They are not part of this plan.

## 3. Architecture

```
App / tests
    |
    v
Db  (open, close, put, get, delete, scan, begin, commit, rollback)
    |
    v
Transaction + WAL
    |
    v
B+ tree
    |
    v
Pager
    |
    +-- data.db
    +-- data.wal   (WAL module reads/writes this file directly, not through the pager)
```

### Layers

| Unit | Does | Depends on |
|---|---|---|
| `Db` | Facade: open files, recovery, KV API, close files | Transaction, B+ tree, Pager, WAL |
| `Transaction` | Collect changes, auto-commit, commit/rollback | WAL, B+ tree |
| `Wal` | Append records, fsync, read back during recovery | filesystem |
| `BTree` | search / insert / delete / scan / split / merge | Pager, page codec |
| `Pager` | read/write pages, allocate, free list, meta | `data.db` |
| page codec | encode/decode headers and cells | no I/O |

Each unit must be understandable without reading another unit's internals. The pager does not know about the B-tree. The B-tree does not open the WAL file.

### Learning phases

Each phase must build, test, and demo on its own.

1. **Pager + page format** — create a DB, read/write pages, allocate, free list. No tree yet.
2. **On-disk B+ tree** — `put/get/delete/scan`. Durability = write pages + `fsync` db. No WAL yet.
3. **WAL** — every dirty page is written to the WAL first. Commit `fsync`s the WAL.
4. **Transaction + recovery** — begin/commit/rollback; opening the DB replays the WAL.

## 4. File layout

### 4.1 `data.db`

- Fixed page size: **4096 bytes**
- Page id is `u32`; page `0` is the meta page
- Offset of page `n` = `n * 4096`

#### Meta page (page 0)

Little-endian.

| Offset | Size | Field |
|---|---|---|
| 0 | 8 | magic = `BTREEKV1` |
| 8 | 4 | version = `1` |
| 12 | 4 | page_size = `4096` |
| 16 | 4 | `root_page_id` (`0` means the tree is empty and has no root) |
| 20 | 4 | `free_list_head` (`0` means the free list is empty) |
| 24 | 4 | `page_count` (allocated pages, including meta) |
| 28 | 4068 | reserved, zero |

On new DB creation: write meta, `page_count = 1`, `root_page_id = 0`, `free_list_head = 0`.

#### Free list

A freed page has:

- `page_type = FREE`
- the first 4 payload bytes (offset 20) store `next_free_page_id` (`0` = end of list)

Allocate: if the free list has a page, take the head; otherwise increment `page_count` and grow the file by 4096 bytes.

### 4.2 Node page header (20 bytes)

Used for leaf and internal pages. Little-endian.

| Offset | Size | Field |
|---|---|---|
| 0 | 1 | `page_type`: `1` = internal, `2` = leaf, `3` = free |
| 1 | 1 | reserved = 0 |
| 2 | 2 | `nkeys` |
| 4 | 4 | `parent_page_id` (`0` if this page is the root) |
| 8 | 4 | leaf: `next_leaf` (`0` = last leaf); internal: `rightmost_child` |
| 12 | 4 | leaf: `prev_leaf` (`0` = first leaf); internal: reserved 0 |
| 16 | 4 | reserved 0 |

Payload starts at offset 20. Remaining bytes: `4096 - 20 = 4076`.

### 4.3 Packed cells with max sizes

Learning limits:

- key: 1..=64 bytes
- value: 0..=256 bytes
- empty keys are rejected

Cells are packed at their real length, bounded by the maxima above. This is not a general slotted page: there is no slot directory. Cells sit contiguously from offset 20 in ascending key order.

**Leaf cell**

| Field | Size |
|---|---|
| `key_len` | 1 |
| `key` | `key_len` |
| `val_len` | 2 |
| `value` | `val_len` |

Max leaf cell = `1 + 64 + 2 + 256 = 323` bytes.

**Internal cell**

Each cell is a left child plus a separator key:

| Field | Size |
|---|---|
| `child_page_id` | 4 |
| `key_len` | 1 |
| `key` | `key_len` |

`rightmost_child` lives in the header. With `nkeys = n`, an internal page has `n` cells and `n + 1` children.

Max internal cell = `4 + 1 + 64 = 69` bytes.

### 4.4 Capacity and split thresholds

To make splits happen early and stay easy to observe, thresholds sit below physical capacity:

- Leaf splits when, after insert, total cell bytes `> 2048` **or** `nkeys > 16`
- Internal splits when, after insert, total cell bytes `> 2048` **or** `nkeys > 32`

These thresholds are always below 4076 bytes, so a page never overflows physically with the chosen max key/value sizes.

Tests may lower the thresholds through constants in code, as long as the spec and tests share one definition site.

## 5. B+ tree behavior

The tree stores every key-value pair in leaves. Internal pages only route.

Key comparison: byte order, like `memcmp` on `Vec<u8>`. Equal keys mean `put` overwrites the value.

### Search

1. If `root_page_id = 0`, the tree is empty and `get` returns `None`.
2. Read the root and binary-search the keys in the page.
3. Internal: choose the matching child and repeat until a leaf.
4. Leaf: binary search, return the value or `None`.

### Insert

1. Find the target leaf. If the key already exists, overwrite the value. The cell may grow if the new value is longer than the old one.
2. If the key is new, insert it into the leaf in ascending order.
3. If the leaf exceeds a threshold after insert or overwrite: split the leaf into left/right and push the first key of the right leaf up to the parent (B+ tree rule: that key stays in the right leaf).
4. The parent receives one extra key + child. If the parent exceeds a threshold: split the internal page and push the middle key up to its parent. The middle key of an internal split is **not** kept in either child.
5. If the root splits: create a new root, increase tree height by 1, update meta `root_page_id`.
6. Update `next_leaf` / `prev_leaf` on leaf split.
7. Update `parent_page_id` of children moved to another page.

### Delete

1. Find the leaf and delete the key if present. If absent, return success with no change (`Ok(false)`), not an error.
2. If the leaf still has at least one key, or the leaf is the root, stop. A root leaf may be empty; then `root_page_id` keeps the root page and `nkeys = 0`.
3. If a leaf underflows (`nkeys = 0` and it is not the root):
   - borrow one cell from a sibling under the same parent if the sibling has spare keys (`nkeys >= 2` for a leaf)
   - if borrow is impossible, merge with the sibling, remove the separator key from the parent, and put the merged-away page on the free list
4. Internal underflow: a non-root internal page must keep at least 1 key. Underflow borrows or merges the same way.
5. If an internal root has exactly 1 child and 0 keys: demote that child to the new root, free the old root page, decrease tree height by 1.

Leaf underflow is defined as `nkeys = 0` so the learning phase can focus on real merges. Internal borrow/merge must still be implemented so the tree never leaves an empty internal page after a leaf merge.

### Scan

`scan(start, end)` returns an iterator in ascending key order. `start` is inclusive, `end` is exclusive. `end = None` means scan to the end of the tree.

Method: find the leaf that contains `start` (or the first leaf if `start = None`), then follow `next_leaf` until a key is `>= end`.

`ScanIter` yields `Result<(Vec<u8>, Vec<u8>), Error>`.

### Invariants

After every successful operation:

- every leaf has the same depth
- keys in a page are strictly ascending
- every leaf key is `>=` the left separator and `<` the right separator, per B+ tree rules
- walking `next_leaf` from the leftmost leaf yields every key in order
- each child's `parent_page_id` matches the real parent
- pages on the free list are not referenced by the tree

## 6. WAL

File: `data.wal`, in the same directory as `data.db`.

### Record format

Little-endian. Each record:

| Field | Size |
|---|---|
| `lsn` | 8 |
| `txn_id` | 8 |
| `record_type` | 1 |
| `page_id` | 4 |
| `payload_len` | 4 |
| `payload` | `payload_len` |
| `crc32` | 4 |

`crc32` is computed over the whole record except the trailing 4 crc bytes. Use IEEE CRC-32.

`record_type`:

- `1` begin
- `2` page_redo — valid `page_id`, `payload` is exactly 4096 bytes of the page image after the edit
- `3` commit
- `4` rollback

`lsn` starts at 1 and increases by 1 per record. `txn_id` starts at 1 and increases by 1 per transaction, including auto-commit.

Phases 3–4 use full-page redo. No physiological logging.

### Write path

Inside a transaction:

1. Edit the page in memory.
2. Append `page_redo` for each dirty page.
3. On commit: append `commit`, `fsync` the WAL.
4. Write dirty pages to `data.db`, `fsync` the db.
5. After the db is durable, the WAL may stay in place for learning. Recovery must tolerate leftover WAL records: replay is idempotent because it writes the same page image again.

Do not return success to the caller before step 3. Step 4 may run after success has been returned; if a crash happens between step 3 and step 4, recovery on the next open rewrites the pages from the WAL.

### Minimal checkpoint

There is no checkpoint thread. After a successful commit, pages are already on `data.db`. The WAL is kept so recovery can be studied. On DB open, recovery runs and may leave the WAL in place; truncation is not required in this plan.

## 7. Transactions

Single-thread means at most one open transaction at a time.

- `begin`: if a txn is already open, return `TxnAlreadyOpen`. Write WAL `begin`.
- `put` / `delete` inside a txn: edit the tree on dirty pages, write `page_redo`.
- `get` / `scan` inside a txn: see that txn's uncommitted changes.
- `commit`: write `commit`, `fsync` WAL, flush dirty pages, `fsync` db, close the txn.
- `rollback`: append WAL `rollback`, drop dirty pages in memory, reload pages from db if cached. Do not write that txn's dirty pages to db. Recovery treats a txn with no `commit` as aborted, even if the `rollback` record is missing.
- `put` / `delete` outside a txn: auto-commit, equivalent to `begin` + op + `commit`.

Phase 2 has no WAL: auto-commit writes pages + `fsync` db immediately.

Dirty page cache for the learning phases: a `HashMap<PageId, [u8; 4096]>` in the transaction/pager. No eviction.

## 8. Recovery

Runs on every `Db::open`.

1. Open or create `data.db`. Check magic, version, page_size. On mismatch return `Corrupt`.
2. If `data.wal` does not exist, skip recovery.
3. Read the WAL from the start. If a record has a bad crc or is truncated: stop reading there and discard the incomplete tail.
4. Collect every `txn_id` that has a `commit` record.
5. Read the WAL again in ascending `lsn` order. For each `page_redo` whose txn committed, write `payload` into `data.db` at `page_id`.
6. Skip every `page_redo` whose txn has no `commit`.
7. `fsync` the db.

Replay must be idempotent. Crash after commit but before db flush: recovery restores the page image. Crash in the middle of an uncommitted txn: db keeps the old data.

## 9. Public API

```rust
pub struct Db { /* private */ }

pub struct ScanIter { /* private */ }

impl Db {
    pub fn open(path: impl AsRef<Path>) -> Result<Db, Error>;
    pub fn put(&mut self, key: &[u8], value: &[u8]) -> Result<(), Error>;
    pub fn get(&mut self, key: &[u8]) -> Result<Option<Vec<u8>>, Error>;
    pub fn delete(&mut self, key: &[u8]) -> Result<bool, Error>;
    pub fn scan(&mut self, start: Option<&[u8]>, end: Option<&[u8]>) -> Result<ScanIter, Error>;
    pub fn begin(&mut self) -> Result<(), Error>;
    pub fn commit(&mut self) -> Result<(), Error>;
    pub fn rollback(&mut self) -> Result<(), Error>;
}
```

`open(path)` takes the db file path, for example `./data/demo.db`. The WAL sits next to it: `./data/demo.wal`.

`get` and `scan` take `&mut self` because the pager may read disk and update the page cache. This plan does not use interior mutability.

`Drop` for `Db`: if a txn is still open, roll it back; a flush must not turn an un-`fsync`ed commit into success.

## 10. Errors

```rust
pub enum Error {
    Io(std::io::Error),
    Corrupt(&'static str),
    KeyEmpty,
    KeyTooLarge,
    ValueTooLarge,
    TxnAlreadyOpen,
    NoTxnOpen,
}
```

Conventions:

- `get` miss → `Ok(None)`
- `delete` miss → `Ok(false)`
- invalid user data → typed error, no panic
- broken internal invariant → panic in debug/test; release returns `Corrupt` if detected while reading a page

## 11. Crate layout

```
storage-engine/
  Cargo.toml
  README.md
  src/lib.rs
  src/error.rs
  src/page.rs
  src/pager.rs
  src/btree.rs
  src/wal.rs
  src/txn.rs
  src/db.rs
  tests/pager.rs
  tests/btree.rs
  tests/persist.rs
  tests/wal_recovery.rs
  tests/property_vs_btreemap.rs
  docs/superpowers/specs/2026-12-21-btree-storage-engine-design.md
```

`README.md` explains how to build, run tests, and the module reading order for learning.

## 12. Testing

- Unit `page`: encode/decode meta, leaf, internal, free; reject oversized key/value
- Unit pager: create file, allocate, free, read back after reopen
- B+ tree: ascending insert, descending insert, random insert, overwrite, root split, tree taller than 1 level
- Delete: delete in the middle of a leaf, empty a leaf and merge, demote root
- Scan: order is correct, `start`/`end` bounds work
- Persistence: close `Db`, reopen, `get`/`scan` match
- WAL recovery: after commit, simulate a crash by skipping db flush but keeping the WAL; reopen must see the new data
- WAL recovery: uncommitted txn; reopen must not see the new data
- Property: random `put/get/delete/scan` sequences compared with `std::collections::BTreeMap`

Each phase adds only that phase's tests plus regression tests from earlier phases.

## 13. Success criteria

Learning is complete when:

1. The learner can explain why a B+ tree keeps values in leaves and links leaves together
2. A root split and a merge can be printed
3. `cargo test` passes
4. After the process is killed post-commit, reopen still `get`s the correct value
5. After the process is killed mid uncommitted txn, reopen does not expose partial data

## 14. Implementation order

Do not write engine code before this spec is approved.

After spec approval, write one implementation plan with the 4 phases in section 3, executed in order. Phase 1 does not depend on the B+ tree. Phase 2 does not depend on the WAL. Phases 3–4 add full durability. Do not split into 4 separate plans, because each later phase needs the previous phase's artifacts.
