# B+ Tree Storage Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single-threaded Rust key-value storage engine that stores an on-disk B+ tree in 4KB pages, then adds WAL, transactions, and crash recovery for learning.

**Architecture:** `Db` is the facade. Phase 2 talks to `BTree` through `Pager` and `data.db`. Phases 3–4 insert `Wal` and `Transaction` so every dirty page is logged before commit, and `Db::open` replays committed WAL records. The pager never interprets B+ tree nodes; the B+ tree never opens the WAL file.

**Tech Stack:** Rust stable, Cargo, std only (IEEE CRC-32 implemented in `src/wal.rs`). Dev-dependency: none beyond the standard test harness. Optional later: `rand` is not required; property tests use a simple LCG in the test file.

## Global Constraints

- Language: Rust
- Page size: 4096 bytes
- Page id type: `u32`; page `0` is the meta page
- Magic: `BTREEKV1`; version `1`; little-endian
- Key length: 1..=64 bytes; empty key → `Error::KeyEmpty`; longer → `Error::KeyTooLarge`
- Value length: 0..=256 bytes; longer → `Error::ValueTooLarge`
- Leaf split: total cell bytes `> 2048` or `nkeys > 16`
- Internal split: total cell bytes `> 2048` or `nkeys > 32`
- One process, one thread, at most one open transaction
- WAL path: same directory as the db path, with `.wal` replacing `.db` if the db path ends in `.db`; otherwise append `.wal`
- `get` miss → `Ok(None)`; `delete` miss → `Ok(false)`
- No SQL, no threads, no slotted pages, no WAL truncation requirement
- Comments in code must be English
- Spec: `docs/superpowers/specs/2026-12-21-btree-storage-engine-design.md`

## File map

| File | Responsibility |
|---|---|
| `Cargo.toml` | Package metadata |
| `src/lib.rs` | Re-export `Db`, `Error`, `ScanIter` |
| `src/error.rs` | `Error` enum |
| `src/page.rs` | Constants, meta/node/cell encode-decode, no I/O |
| `src/pager.rs` | `data.db` read/write, allocate, free list, page cache |
| `src/btree.rs` | Search, insert, split, delete, merge, scan |
| `src/wal.rs` | WAL record codec, append, fsync, read, CRC-32 |
| `src/txn.rs` | Begin/commit/rollback, dirty tracking, auto-commit |
| `src/db.rs` | Open, recovery, public KV API |
| `tests/pager.rs` | Phase 1 integration tests |
| `tests/btree.rs` | Phase 2 tree tests |
| `tests/persist.rs` | Close/reopen tests |
| `tests/wal_recovery.rs` | WAL + crash simulation |
| `tests/property_vs_btreemap.rs` | Random ops vs `BTreeMap` |
| `README.md` | Build, test, learning order |

---

### Task 1: Scaffold the crate and error type

**Files:**
- Create: `Cargo.toml`
- Create: `src/lib.rs`
- Create: `src/error.rs`
- Create: `src/page.rs`
- Create: `src/pager.rs`
- Create: `src/btree.rs`
- Create: `src/wal.rs`
- Create: `src/txn.rs`
- Create: `src/db.rs`
- Create: `README.md`

**Interfaces:**
- Consumes: nothing
- Produces: `storage_engine::Error` with variants `Io`, `Corrupt`, `KeyEmpty`, `KeyTooLarge`, `ValueTooLarge`, `TxnAlreadyOpen`, `NoTxnOpen`

- [ ] **Step 1: Create `Cargo.toml`**

```toml
[package]
name = "storage-engine"
version = "0.1.0"
edition = "2021"

[lib]
name = "storage_engine"
path = "src/lib.rs"
```

- [ ] **Step 2: Write `src/error.rs`**

```rust
use std::fmt;
use std::io;

#[derive(Debug)]
pub enum Error {
    Io(io::Error),
    Corrupt(&'static str),
    KeyEmpty,
    KeyTooLarge,
    ValueTooLarge,
    TxnAlreadyOpen,
    NoTxnOpen,
}

impl fmt::Display for Error {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Error::Io(err) => write!(f, "io error: {err}"),
            Error::Corrupt(msg) => write!(f, "corrupt: {msg}"),
            Error::KeyEmpty => write!(f, "key is empty"),
            Error::KeyTooLarge => write!(f, "key exceeds 64 bytes"),
            Error::ValueTooLarge => write!(f, "value exceeds 256 bytes"),
            Error::TxnAlreadyOpen => write!(f, "transaction already open"),
            Error::NoTxnOpen => write!(f, "no transaction open"),
        }
    }
}

impl std::error::Error for Error {}

impl From<io::Error> for Error {
    fn from(value: io::Error) -> Self {
        Error::Io(value)
    }
}

pub type Result<T> = std::result::Result<T, Error>;
```

- [ ] **Step 3: Write stub modules and `src/lib.rs`**

`src/lib.rs`:

```rust
mod btree;
mod db;
mod error;
mod page;
mod pager;
mod txn;
mod wal;

pub use db::{Db, ScanIter};
pub use error::Error;
```

Each of `src/page.rs`, `src/pager.rs`, `src/btree.rs`, `src/wal.rs`, `src/txn.rs`, `src/db.rs` starts as:

```rust
// Filled in later tasks.
```

`src/db.rs` must also compile with placeholder types so `lib.rs` exports work:

```rust
use crate::error::Result;

pub struct Db;

pub struct ScanIter;

impl Db {
    pub fn open(_path: impl AsRef<std::path::Path>) -> Result<Db> {
        Ok(Db)
    }
}
```

- [ ] **Step 4: Write `README.md`**

```markdown
# storage-engine

Learning project: on-disk B+ tree key-value store in Rust.

## Build and test

```bash
cargo test
```

## Read in this order

1. `src/page.rs` — 4KB page layout
2. `src/pager.rs` — file I/O and free list
3. `src/btree.rs` — search, split, merge, scan
4. `src/wal.rs` — write-ahead log
5. `src/txn.rs` — commit and rollback
6. `src/db.rs` — public API and recovery
```

- [ ] **Step 5: Verify the crate compiles**

Run: `cargo test --offline`
Expected: compile succeeds; 0 tests.

If crates.io is reachable, `cargo test` is fine. Do not add dependencies.

- [ ] **Step 6: Commit**

```bash
git add Cargo.toml README.md src
git commit -m "chore: scaffold Rust storage-engine crate"
```

---

### Task 2: Page constants and meta codec

**Files:**
- Modify: `src/page.rs`
- Modify: `src/lib.rs` (keep `page` private)
- Test: unit tests inside `src/page.rs`

**Interfaces:**
- Consumes: `crate::error::{Error, Result}`
- Produces:
  - `pub const PAGE_SIZE: usize = 4096`
  - `pub const MAGIC: &[u8; 8] = b"BTREEKV1"`
  - `pub type PageId = u32`
  - `pub struct Meta { pub root_page_id: PageId, pub free_list_head: PageId, pub page_count: u32 }`
  - `pub fn encode_meta(meta: &Meta) -> [u8; PAGE_SIZE]`
  - `pub fn decode_meta(buf: &[u8; PAGE_SIZE]) -> Result<Meta>`

- [ ] **Step 1: Write the failing tests at the bottom of `src/page.rs`**

Replace the stub with constants plus tests. Keep encode/decode unimplemented so tests fail.

```rust
use crate::error::{Error, Result};

pub const PAGE_SIZE: usize = 4096;
pub const MAGIC: &[u8; 8] = b"BTREEKV1";
pub const VERSION: u32 = 1;
pub type PageId = u32;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Meta {
    pub root_page_id: PageId,
    pub free_list_head: PageId,
    pub page_count: u32,
}

pub fn encode_meta(_meta: &Meta) -> [u8; PAGE_SIZE] {
    [0u8; PAGE_SIZE]
}

pub fn decode_meta(_buf: &[u8; PAGE_SIZE]) -> Result<Meta> {
    Err(Error::Corrupt("unimplemented"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn meta_roundtrip() {
        let meta = Meta {
            root_page_id: 7,
            free_list_head: 3,
            page_count: 9,
        };
        let buf = encode_meta(&meta);
        assert_eq!(&buf[0..8], MAGIC);
        assert_eq!(decode_meta(&buf).unwrap(), meta);
    }

    #[test]
    fn decode_meta_rejects_bad_magic() {
        let mut buf = encode_meta(&Meta {
            root_page_id: 0,
            free_list_head: 0,
            page_count: 1,
        });
        buf[0] = b'X';
        assert!(matches!(decode_meta(&buf), Err(Error::Corrupt(_))));
    }
}
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cargo test --lib page::tests -- --nocapture`
Expected: FAIL (`meta_roundtrip` assertion or `Corrupt("unimplemented")`)

- [ ] **Step 3: Implement meta encode/decode**

```rust
fn put_u32(buf: &mut [u8], offset: usize, value: u32) {
    buf[offset..offset + 4].copy_from_slice(&value.to_le_bytes());
}

fn get_u32(buf: &[u8], offset: usize) -> u32 {
    u32::from_le_bytes(buf[offset..offset + 4].try_into().unwrap())
}

pub fn encode_meta(meta: &Meta) -> [u8; PAGE_SIZE] {
    let mut buf = [0u8; PAGE_SIZE];
    buf[0..8].copy_from_slice(MAGIC);
    put_u32(&mut buf, 8, VERSION);
    put_u32(&mut buf, 12, PAGE_SIZE as u32);
    put_u32(&mut buf, 16, meta.root_page_id);
    put_u32(&mut buf, 20, meta.free_list_head);
    put_u32(&mut buf, 24, meta.page_count);
    buf
}

pub fn decode_meta(buf: &[u8; PAGE_SIZE]) -> Result<Meta> {
    if &buf[0..8] != MAGIC {
        return Err(Error::Corrupt("bad magic"));
    }
    if get_u32(buf, 8) != VERSION {
        return Err(Error::Corrupt("bad version"));
    }
    if get_u32(buf, 12) != PAGE_SIZE as u32 {
        return Err(Error::Corrupt("bad page size"));
    }
    Ok(Meta {
        root_page_id: get_u32(buf, 16),
        free_list_head: get_u32(buf, 20),
        page_count: get_u32(buf, 24),
    })
}
```

Keep `put_u32` / `get_u32` crate-visible (`pub(crate)`) for later codecs. Add `put_u16` / `get_u16` the same way.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cargo test --lib page::tests`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/page.rs
git commit -m "feat: encode and decode the meta page"
```

---

### Task 3: Node header and packed cell codec

**Files:**
- Modify: `src/page.rs`

**Interfaces:**
- Consumes: `PAGE_SIZE`, `PageId`, `put_u16`, `put_u32`, `get_u16`, `get_u32`
- Produces:
  - `pub const HEADER_SIZE: usize = 20`
  - `pub const MAX_KEY: usize = 64`
  - `pub const MAX_VALUE: usize = 256`
  - `pub const LEAF_MAX_KEYS: usize = 16`
  - `pub const INTERNAL_MAX_KEYS: usize = 32`
  - `pub const SPLIT_BYTES: usize = 2048`
  - `pub enum PageType { Internal = 1, Leaf = 2, Free = 3 }`
  - `pub struct NodeHeader { pub page_type: PageType, pub nkeys: u16, pub parent_page_id: PageId, pub special: PageId, pub prev_leaf: PageId }`
  - `pub struct LeafCell { pub key: Vec<u8>, pub value: Vec<u8> }`
  - `pub struct InternalCell { pub child_page_id: PageId, pub key: Vec<u8> }`
  - `pub fn validate_key(key: &[u8]) -> Result<()>`
  - `pub fn validate_value(value: &[u8]) -> Result<()>`
  - `pub fn encode_leaf(header: &NodeHeader, cells: &[LeafCell]) -> Result<[u8; PAGE_SIZE]>`
  - `pub fn decode_leaf(buf: &[u8; PAGE_SIZE]) -> Result<(NodeHeader, Vec<LeafCell>)>`
  - `pub fn encode_internal(header: &NodeHeader, cells: &[InternalCell]) -> Result<[u8; PAGE_SIZE]>`
  - `pub fn decode_internal(buf: &[u8; PAGE_SIZE]) -> Result<(NodeHeader, Vec<InternalCell>)>`
  - `pub fn encode_free(next_free: PageId) -> [u8; PAGE_SIZE]`
  - `pub fn decode_free(buf: &[u8; PAGE_SIZE]) -> Result<PageId>`
  - `pub fn leaf_cell_bytes(cells: &[LeafCell]) -> usize`
  - `pub fn internal_cell_bytes(cells: &[InternalCell]) -> usize`

`header.special` is `next_leaf` on leaves and `rightmost_child` on internal pages. `header.prev_leaf` is unused (0) on internal pages.

- [ ] **Step 1: Write failing tests in `src/page.rs`**

Add to the existing `tests` module:

```rust
    #[test]
    fn leaf_roundtrip() {
        let header = NodeHeader {
            page_type: PageType::Leaf,
            nkeys: 2,
            parent_page_id: 1,
            special: 4,
            prev_leaf: 0,
        };
        let cells = vec![
            LeafCell { key: b"a".to_vec(), value: b"1".to_vec() },
            LeafCell { key: b"b".to_vec(), value: b"2".to_vec() },
        ];
        let buf = encode_leaf(&header, &cells).unwrap();
        let (got_header, got_cells) = decode_leaf(&buf).unwrap();
        assert_eq!(got_header, header);
        assert_eq!(got_cells, cells);
    }

    #[test]
    fn reject_empty_and_oversized_key() {
        assert!(matches!(validate_key(b""), Err(Error::KeyEmpty)));
        assert!(matches!(validate_key(&[1u8; 65]), Err(Error::KeyTooLarge)));
        assert!(validate_key(&[1u8; 64]).is_ok());
    }

    #[test]
    fn reject_oversized_value() {
        assert!(matches!(validate_value(&[1u8; 257]), Err(Error::ValueTooLarge)));
        assert!(validate_value(&[1u8; 256]).is_ok());
    }

    #[test]
    fn free_page_roundtrip() {
        let buf = encode_free(9);
        assert_eq!(decode_free(&buf).unwrap(), 9);
    }
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cargo test --lib page::tests`
Expected: FAIL with missing types/functions

- [ ] **Step 3: Implement validation, header codec, leaf/internal/free codecs**

```rust
pub const HEADER_SIZE: usize = 20;
pub const MAX_KEY: usize = 64;
pub const MAX_VALUE: usize = 256;
pub const LEAF_MAX_KEYS: usize = 16;
pub const INTERNAL_MAX_KEYS: usize = 32;
pub const SPLIT_BYTES: usize = 2048;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[repr(u8)]
pub enum PageType {
    Internal = 1,
    Leaf = 2,
    Free = 3,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct NodeHeader {
    pub page_type: PageType,
    pub nkeys: u16,
    pub parent_page_id: PageId,
    pub special: PageId,
    pub prev_leaf: PageId,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LeafCell {
    pub key: Vec<u8>,
    pub value: Vec<u8>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct InternalCell {
    pub child_page_id: PageId,
    pub key: Vec<u8>,
}

pub fn validate_key(key: &[u8]) -> Result<()> {
    if key.is_empty() {
        return Err(Error::KeyEmpty);
    }
    if key.len() > MAX_KEY {
        return Err(Error::KeyTooLarge);
    }
    Ok(())
}

pub fn validate_value(value: &[u8]) -> Result<()> {
    if value.len() > MAX_VALUE {
        return Err(Error::ValueTooLarge);
    }
    Ok(())
}

fn write_header(buf: &mut [u8; PAGE_SIZE], header: &NodeHeader) {
    buf[0] = header.page_type as u8;
    buf[1] = 0;
    put_u16(buf, 2, header.nkeys);
    put_u32(buf, 4, header.parent_page_id);
    put_u32(buf, 8, header.special);
    put_u32(buf, 12, header.prev_leaf);
    put_u32(buf, 16, 0);
}

fn read_header(buf: &[u8; PAGE_SIZE]) -> Result<NodeHeader> {
    let page_type = match buf[0] {
        1 => PageType::Internal,
        2 => PageType::Leaf,
        3 => PageType::Free,
        _ => return Err(Error::Corrupt("bad page type")),
    };
    Ok(NodeHeader {
        page_type,
        nkeys: get_u16(buf, 2),
        parent_page_id: get_u32(buf, 4),
        special: get_u32(buf, 8),
        prev_leaf: get_u32(buf, 12),
    })
}

pub fn leaf_cell_bytes(cells: &[LeafCell]) -> usize {
    cells.iter().map(|c| 1 + c.key.len() + 2 + c.value.len()).sum()
}

pub fn internal_cell_bytes(cells: &[InternalCell]) -> usize {
    cells.iter().map(|c| 4 + 1 + c.key.len()).sum()
}

pub fn encode_leaf(header: &NodeHeader, cells: &[LeafCell]) -> Result<[u8; PAGE_SIZE]> {
    let mut buf = [0u8; PAGE_SIZE];
    let mut header = header.clone();
    header.page_type = PageType::Leaf;
    header.nkeys = cells.len() as u16;
    write_header(&mut buf, &header);
    let mut offset = HEADER_SIZE;
    for cell in cells {
        validate_key(&cell.key)?;
        validate_value(&cell.value)?;
        let need = 1 + cell.key.len() + 2 + cell.value.len();
        if offset + need > PAGE_SIZE {
            return Err(Error::Corrupt("leaf overflow"));
        }
        buf[offset] = cell.key.len() as u8;
        offset += 1;
        buf[offset..offset + cell.key.len()].copy_from_slice(&cell.key);
        offset += cell.key.len();
        put_u16(&mut buf, offset, cell.value.len() as u16);
        offset += 2;
        buf[offset..offset + cell.value.len()].copy_from_slice(&cell.value);
        offset += cell.value.len();
    }
    Ok(buf)
}

pub fn decode_leaf(buf: &[u8; PAGE_SIZE]) -> Result<(NodeHeader, Vec<LeafCell>)> {
    let header = read_header(buf)?;
    if header.page_type != PageType::Leaf {
        return Err(Error::Corrupt("expected leaf"));
    }
    let mut cells = Vec::new();
    let mut offset = HEADER_SIZE;
    for _ in 0..header.nkeys {
        if offset >= PAGE_SIZE {
            return Err(Error::Corrupt("truncated cell"));
        }
        let key_len = buf[offset] as usize;
        offset += 1;
        if offset + key_len + 2 > PAGE_SIZE {
            return Err(Error::Corrupt("truncated cell"));
        }
        let key = buf[offset..offset + key_len].to_vec();
        offset += key_len;
        let val_len = get_u16(buf, offset) as usize;
        offset += 2;
        if offset + val_len > PAGE_SIZE {
            return Err(Error::Corrupt("truncated cell"));
        }
        let value = buf[offset..offset + val_len].to_vec();
        offset += val_len;
        cells.push(LeafCell { key, value });
    }
    Ok((header, cells))
}

pub fn encode_internal(header: &NodeHeader, cells: &[InternalCell]) -> Result<[u8; PAGE_SIZE]> {
    let mut buf = [0u8; PAGE_SIZE];
    let mut header = header.clone();
    header.page_type = PageType::Internal;
    header.nkeys = cells.len() as u16;
    write_header(&mut buf, &header);
    let mut offset = HEADER_SIZE;
    for cell in cells {
        validate_key(&cell.key)?;
        let need = 4 + 1 + cell.key.len();
        if offset + need > PAGE_SIZE {
            return Err(Error::Corrupt("internal overflow"));
        }
        put_u32(&mut buf, offset, cell.child_page_id);
        offset += 4;
        buf[offset] = cell.key.len() as u8;
        offset += 1;
        buf[offset..offset + cell.key.len()].copy_from_slice(&cell.key);
        offset += cell.key.len();
    }
    Ok(buf)
}

pub fn decode_internal(buf: &[u8; PAGE_SIZE]) -> Result<(NodeHeader, Vec<InternalCell>)> {
    let header = read_header(buf)?;
    if header.page_type != PageType::Internal {
        return Err(Error::Corrupt("expected internal"));
    }
    let mut cells = Vec::new();
    let mut offset = HEADER_SIZE;
    for _ in 0..header.nkeys {
        if offset + 5 > PAGE_SIZE {
            return Err(Error::Corrupt("truncated cell"));
        }
        let child_page_id = get_u32(buf, offset);
        offset += 4;
        let key_len = buf[offset] as usize;
        offset += 1;
        if offset + key_len > PAGE_SIZE {
            return Err(Error::Corrupt("truncated cell"));
        }
        let key = buf[offset..offset + key_len].to_vec();
        offset += key_len;
        cells.push(InternalCell { child_page_id, key });
    }
    Ok((header, cells))
}

pub fn encode_free(next_free: PageId) -> [u8; PAGE_SIZE] {
    let mut buf = [0u8; PAGE_SIZE];
    buf[0] = PageType::Free as u8;
    put_u32(&mut buf, HEADER_SIZE, next_free);
    buf
}

pub fn decode_free(buf: &[u8; PAGE_SIZE]) -> Result<PageId> {
    if buf[0] != PageType::Free as u8 {
        return Err(Error::Corrupt("expected free page"));
    }
    Ok(get_u32(buf, HEADER_SIZE))
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cargo test --lib page::tests`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/page.rs
git commit -m "feat: encode and decode B+ tree node pages"
```

---

### Task 4: Pager create, read, write, reopen

**Files:**
- Modify: `src/pager.rs`

**Interfaces:**
- Consumes: `page::{PAGE_SIZE, Meta, encode_meta, decode_meta, PageId}`
- Produces:
  - `pub struct Pager { ... }`
  - `impl Pager { pub fn create(path: &Path) -> Result<Pager>; pub fn open(path: &Path) -> Result<Pager>; pub fn read_page(&mut self, id: PageId) -> Result<[u8; PAGE_SIZE]>; pub fn write_page(&mut self, id: PageId, buf: &[u8; PAGE_SIZE]) -> Result<()>; pub fn meta(&self) -> Meta; pub fn set_meta(&mut self, meta: Meta) -> Result<()>; pub fn sync(&mut self) -> Result<()>; }`

Phase 1 `read_page` / `write_page` go to disk immediately. The dirty `HashMap` cache is added in Task 13 when WAL needs in-memory pages. For Task 4, keep an optional cache anyway so later tasks do not rewrite the pager API: `write_page` updates cache and disk; `read_page` hits cache first.

- [ ] **Step 1: Write the failing pager unit tests**

Pager is private. Put pager tests in `src/pager.rs` under `#[cfg(test)]`. Do not create `tests/pager.rs` until Task 11.

In `src/pager.rs`:

```rust
#[cfg(test)]
mod tests {
    use super::*;
    use std::env::temp_dir;
    use std::fs;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn temp_db() -> std::path::PathBuf {
        let nanos = SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_nanos();
        temp_db_dir().join(format!("pager-{nanos}.db"))
    }

    fn temp_db_dir() -> std::path::PathBuf {
        let dir = temp_dir().join("storage-engine-tests");
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn create_writes_meta_page() {
        let path = temp_db();
        let mut pager = Pager::create(&path).unwrap();
        let meta = pager.meta();
        assert_eq!(meta.page_count, 1);
        assert_eq!(meta.root_page_id, 0);
        assert_eq!(meta.free_list_head, 0);
        pager.sync().unwrap();
        drop(pager);
        let mut pager = Pager::open(&path).unwrap();
        assert_eq!(pager.meta().page_count, 1);
        let _ = fs::remove_file(path);
    }

    #[test]
    fn write_then_read_page() {
        let path = temp_db();
        let mut pager = Pager::create(&path).unwrap();
        let id = pager.allocate().unwrap();
        let mut buf = [0u8; crate::page::PAGE_SIZE];
        buf[0] = 42;
        pager.write_page(id, &buf).unwrap();
        let got = pager.read_page(id).unwrap();
        assert_eq!(got[0], 42);
        let _ = fs::remove_file(path);
    }
}
```

`allocate` is implemented in Task 5. For Task 4, `write_then_read_page` may allocate by calling a stub that returns `Corrupt("unimplemented")` so the test fails.

- [ ] **Step 2: Run tests to verify they fail**

Run: `cargo test --lib pager::tests`
Expected: FAIL (`Pager::create` missing or allocate unimplemented)

- [ ] **Step 3: Implement `Pager::create`, `open`, `read_page`, `write_page`, `meta`, `set_meta`, `sync`**

Rules:

- `create`: create/truncate file, write encoded meta page 0, `page_count = 1`
- `open`: file must exist and be a multiple of 4096; decode meta; reject bad magic via `decode_meta`
- `read_page`: if `id >= page_count` return `Corrupt("page id out of range")`; seek `id * 4096`; read exact 4096
- `write_page`: same range check; seek and write 4096
- `sync`: `file.sync_all()`
- Store `meta` in memory; `set_meta` writes page 0 and updates the in-memory copy

Add a temporary `allocate` that grows the file by one zero page and increments `page_count`, enough for `write_then_read_page`. Task 5 replaces it with free-list logic.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cargo test --lib pager::tests`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/pager.rs
git commit -m "feat: create, read, and write 4KB database pages"
```

---

### Task 5: Allocate and free list

**Files:**
- Modify: `src/pager.rs`

**Interfaces:**
- Consumes: `Pager::{read_page, write_page, meta, set_meta}`, `page::{encode_free, decode_free}`
- Produces: `Pager::allocate(&mut self) -> Result<PageId>`, `Pager::free(&mut self, id: PageId) -> Result<()>`

- [ ] **Step 1: Write failing tests in `src/pager.rs`**

```rust
    #[test]
    fn allocate_grows_page_count() {
        let path = temp_db();
        let mut pager = Pager::create(&path).unwrap();
        let a = pager.allocate().unwrap();
        let b = pager.allocate().unwrap();
        assert_eq!(a, 1);
        assert_eq!(b, 2);
        assert_eq!(pager.meta().page_count, 3);
        let _ = fs::remove_file(path);
    }

    #[test]
    fn free_then_allocate_reuses_page() {
        let path = temp_db();
        let mut pager = Pager::create(&path).unwrap();
        let a = pager.allocate().unwrap();
        let b = pager.allocate().unwrap();
        pager.free(a).unwrap();
        let c = pager.allocate().unwrap();
        assert_eq!(c, a);
        assert_eq!(pager.meta().page_count, 3);
        assert_ne!(b, c);
        let _ = fs::remove_file(path);
    }
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cargo test --lib pager::tests::free_then_allocate_reuses_page`
Expected: FAIL if free list is missing

- [ ] **Step 3: Implement allocate/free**

```rust
pub fn allocate(&mut self) -> Result<PageId> {
    let mut meta = self.meta;
    if meta.free_list_head != 0 {
        let id = meta.free_list_head;
        let buf = self.read_page(id)?;
        let next = crate::page::decode_free(&buf)?;
        meta.free_list_head = next;
        self.set_meta(meta)?;
        let zero = [0u8; crate::page::PAGE_SIZE];
        self.write_page(id, &zero)?;
        return Ok(id);
    }
    let id = meta.page_count;
    meta.page_count += 1;
    self.set_meta(meta)?;
    let zero = [0u8; crate::page::PAGE_SIZE];
    self.write_page_grow(id, &zero)?;
    Ok(id)
}

pub fn free(&mut self, id: PageId) -> Result<()> {
    if id == 0 {
        return Err(Error::Corrupt("cannot free meta page"));
    }
    let mut meta = self.meta;
    let buf = crate::page::encode_free(meta.free_list_head);
    self.write_page(id, &buf)?;
    meta.free_list_head = id;
    self.set_meta(meta)?;
    Ok(())
}
```

`write_page_grow` extends the file if `id == old page_count - 1` after meta was incremented. `read_page` must allow the newly allocated id.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cargo test --lib pager::tests`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/pager.rs
git commit -m "feat: allocate pages and reuse them from the free list"
```

---

### Task 6: Single-leaf B+ tree put/get

**Files:**
- Modify: `src/btree.rs`
- Modify: `src/pager.rs` (no API change)

**Interfaces:**
- Consumes: `Pager`, page leaf codec, `validate_key`, `validate_value`
- Produces:
  - `pub struct BTree<'a> { pager: &'a mut Pager }`
  - `impl BTree { pub fn new(pager: &mut Pager) -> BTree; pub fn get(&mut self, key: &[u8]) -> Result<Option<Vec<u8>>>; pub fn put(&mut self, key: &[u8], value: &[u8]) -> Result<()>; }`

Until the first insert, `root_page_id = 0`. The first `put` allocates a leaf root.

- [ ] **Step 1: Write failing tests in `src/btree.rs`**

```rust
#[cfg(test)]
mod tests {
    use super::*;
    use crate::pager::Pager;
    use std::fs;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn setup() -> (std::path::PathBuf, Pager) {
        let nanos = SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_nanos();
        let path = std::env::temp_dir().join(format!("btree-{nanos}.db"));
        let pager = Pager::create(&path).unwrap();
        (path, pager)
    }

    #[test]
    fn put_then_get() {
        let (path, mut pager) = setup();
        {
            let mut tree = BTree::new(&mut pager);
            tree.put(b"alpha", b"one").unwrap();
            assert_eq!(tree.get(b"alpha").unwrap(), Some(b"one".to_vec()));
            assert_eq!(tree.get(b"missing").unwrap(), None);
        }
        let _ = fs::remove_file(path);
    }

    #[test]
    fn overwrite_existing_key() {
        let (path, mut pager) = setup();
        {
            let mut tree = BTree::new(&mut pager);
            tree.put(b"alpha", b"one").unwrap();
            tree.put(b"alpha", b"two").unwrap();
            assert_eq!(tree.get(b"alpha").unwrap(), Some(b"two".to_vec()));
        }
        let _ = fs::remove_file(path);
    }
}
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cargo test --lib btree::tests`
Expected: FAIL

- [ ] **Step 3: Implement leaf-only get/put**

Rules:

- `get`: if root is 0, return `Ok(None)`; decode leaf; binary search by key
- `put`: validate key/value; if root is 0, allocate leaf, set meta root, parent 0
- Insert cell in sorted order; overwrite if key exists
- If after put the leaf exceeds `LEAF_MAX_KEYS` or `SPLIT_BYTES`, return `Corrupt("split not implemented")` for now — Task 7 adds split. Tests in this task use 1–2 keys only
- Binary search helper: `fn search_leaf(cells: &[LeafCell], key: &[u8]) -> Result<usize, usize>` using `Vec<u8>::as_slice().cmp`

- [ ] **Step 4: Run tests to verify they pass**

Run: `cargo test --lib btree::tests`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/btree.rs
git commit -m "feat: put and get keys in a single leaf root"
```

---

### Task 7: Leaf split and root split

**Files:**
- Modify: `src/btree.rs`

**Interfaces:**
- Consumes: `BTree::put`, `Pager::allocate`, leaf/internal codecs
- Produces: `put` that splits a full leaf and creates an internal root when the root leaf splits

- [ ] **Step 1: Write the failing test**

```rust
    #[test]
    fn seventeenth_insert_splits_root_leaf() {
        let (path, mut pager) = setup();
        {
            let mut tree = BTree::new(&mut pager);
            for i in 0..17u8 {
                let key = format!("k{i:02}");
                tree.put(key.as_bytes(), b"v").unwrap();
            }
            for i in 0..17u8 {
                let key = format!("k{i:02}");
                assert_eq!(tree.get(key.as_bytes()).unwrap(), Some(b"v".to_vec()));
            }
            assert_ne!(pager.meta().root_page_id, 0);
            let root = pager.read_page(pager.meta().root_page_id).unwrap();
            assert_eq!(root[0], crate::page::PageType::Internal as u8);
        }
        let _ = fs::remove_file(path);
    }
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cargo test --lib btree::tests::seventeenth_insert_splits_root_leaf`
Expected: FAIL (`split not implemented` or missing key)

- [ ] **Step 3: Implement leaf split**

Algorithm for `split_leaf(leaf_id)`:

1. Decode leaf cells. Mid = `cells.len() / 2`.
2. Left keeps `cells[..mid]`, right gets `cells[mid..]`.
3. Allocate `right_id`. Write right leaf with `next_leaf = old next`, `prev_leaf = leaf_id`, parent updated later.
4. Update left `next_leaf = right_id`. If old next exists, set its `prev_leaf = right_id`.
5. Separator = first key of right.
6. If leaf was root (`parent_page_id == 0`): allocate internal root with one cell `{ child: left_id, key: separator }` and `rightmost_child = right_id`; set both children's parent to new root; set meta root.
7. If leaf had a parent: `insert_into_parent(parent_id, separator, right_id)`. Task 8 implements parent insert fully; for this task parent insert may assume the parent is the root internal page created in step 6 and has room.

Also add:

```rust
    #[test]
    fn print_root_split_for_learning() {
        let (path, mut pager) = setup();
        let mut tree = BTree::new(&mut pager);
        for i in 0..17u8 {
            tree.put(format!("k{i:02}").as_bytes(), b"v").unwrap();
        }
        eprintln!(
            "root split: root_page_id={} page_count={}",
            pager.meta().root_page_id,
            pager.meta().page_count
        );
        let _ = fs::remove_file(path);
    }
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cargo test --lib btree::tests`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/btree.rs
git commit -m "feat: split full leaves and grow a new root"
```

---

### Task 8: Internal search, parent insert, internal split

**Files:**
- Modify: `src/btree.rs`

**Interfaces:**
- Consumes: leaf split from Task 7
- Produces: `put`/`get` on trees taller than 2 levels; `insert_into_parent`; `split_internal`

- [ ] **Step 1: Write failing tests**

```rust
    #[test]
    fn insert_enough_keys_to_split_internal_root() {
        let (path, mut pager) = setup();
        {
            let mut tree = BTree::new(&mut pager);
            // 16 keys per leaf, 32 keys per internal → 17 leaves split the first internal root.
            // 17 * 16 = 272 keys fills 17 leaves; the 273rd key creates the 18th leaf? 
            // Safer bound: insert 600 distinct keys.
            for i in 0..600u32 {
                let key = format!("k{i:04}");
                tree.put(key.as_bytes(), b"v").unwrap();
            }
            for i in 0..600u32 {
                let key = format!("k{i:04}");
                assert_eq!(tree.get(key.as_bytes()).unwrap(), Some(b"v".to_vec()));
            }
            assert!(pager.meta().page_count > 20);
        }
        let _ = fs::remove_file(path);
    }

    #[test]
    fn descending_inserts_are_found() {
        let (path, mut pager) = setup();
        {
            let mut tree = BTree::new(&mut pager);
            for i in (0..80u32).rev() {
                let key = format!("k{i:04}");
                tree.put(key.as_bytes(), b"v").unwrap();
            }
            for i in 0..80u32 {
                let key = format!("k{i:04}");
                assert_eq!(tree.get(key.as_bytes()).unwrap(), Some(b"v".to_vec()));
            }
        }
        let _ = fs::remove_file(path);
    }
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cargo test --lib btree::tests::insert_enough_keys_to_split_internal_root`
Expected: FAIL

- [ ] **Step 3: Implement internal routing and splits**

Search:

```rust
fn find_leaf(&mut self, key: &[u8]) -> Result<PageId> {
    let mut page_id = self.pager.meta().root_page_id;
    loop {
        let buf = self.pager.read_page(page_id)?;
        match buf[0] {
            x if x == PageType::Leaf as u8 => return Ok(page_id),
            x if x == PageType::Internal as u8 => {
                let (header, cells) = decode_internal(&buf)?;
                page_id = choose_child(&header, &cells, key);
            }
            _ => return Err(Error::Corrupt("expected node page")),
        }
    }
}
```

`choose_child`: first cell whose key is `> search_key` gives that cell's child; otherwise `rightmost_child`. Separator rule: left child holds keys `< separator`, right child holds keys `>= separator`. When pushing a leaf split, separator is the first key of the right leaf.

`insert_into_parent(parent_id, key, new_child_id)`:

1. Decode parent.
2. Insert `(key, new_child)` so keys stay sorted. If `new_child` belongs at the far right, update `rightmost_child` and use the previous rightmost as the cell child.
3. Set `parent_page_id` of `new_child_id` to `parent_id`.
4. If parent exceeds `INTERNAL_MAX_KEYS` or `SPLIT_BYTES`, `split_internal`.

`split_internal`:

1. Mid index = `nkeys / 2`. Middle key moves up. Left keeps cells before mid. Right gets cells after mid.
2. Right's `rightmost_child` = old rightmost. Left's `rightmost_child` = child that sat immediately right of the middle key (the first cell of the old right half, or old rightmost if mid was last — implement carefully and assert with the 600-key test).
3. Update parent pointers of every child moved to the right page.
4. If splitting the root, create a new internal root.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cargo test --lib btree::tests`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/btree.rs
git commit -m "feat: route through internal pages and split them"
```

---

### Task 9: Delete, borrow, merge, root demotion

**Files:**
- Modify: `src/btree.rs`

**Interfaces:**
- Consumes: `find_leaf`, parent pointers, free list
- Produces: `BTree::delete(&mut self, key: &[u8]) -> Result<bool>`

- [ ] **Step 1: Write failing tests**

```rust
    #[test]
    fn delete_missing_key_returns_false() {
        let (path, mut pager) = setup();
        let mut tree = BTree::new(&mut pager);
        tree.put(b"a", b"1").unwrap();
        assert_eq!(tree.delete(b"zzz").unwrap(), false);
        let _ = fs::remove_file(path);
    }

    #[test]
    fn delete_then_get_misses() {
        let (path, mut pager) = setup();
        let mut tree = BTree::new(&mut pager);
        tree.put(b"a", b"1").unwrap();
        tree.put(b"b", b"2").unwrap();
        assert_eq!(tree.delete(b"a").unwrap(), true);
        assert_eq!(tree.get(b"a").unwrap(), None);
        assert_eq!(tree.get(b"b").unwrap(), Some(b"2".to_vec()));
        let _ = fs::remove_file(path);
    }

    #[test]
    fn delete_all_keys_after_splits_merges_and_finds_none() {
        let (path, mut pager) = setup();
        let mut tree = BTree::new(&mut pager);
        for i in 0..80u32 {
            tree.put(format!("k{i:04}").as_bytes(), b"v").unwrap();
        }
        for i in 0..80u32 {
            assert_eq!(tree.delete(format!("k{i:04}").as_bytes()).unwrap(), true);
        }
        for i in 0..80u32 {
            assert_eq!(tree.get(format!("k{i:04}").as_bytes()).unwrap(), None);
        }
        eprintln!("after merge storm: root={}", pager.meta().root_page_id);
        let _ = fs::remove_file(path);
    }
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cargo test --lib btree::tests::delete_then_get_misses`
Expected: FAIL (`delete` missing)

- [ ] **Step 3: Implement delete**

Rules from the spec:

- Missing key → `Ok(false)`
- Remove cell from leaf
- If leaf `nkeys > 0` or leaf is root, write leaf and return `Ok(true)`
- If leaf `nkeys == 0` and not root: try borrow from left sibling if `prev_leaf != 0` and sibling `nkeys >= 2`; else try right sibling; else merge
- Borrow leaf: move one cell, update parent separator to the right leaf's new first key
- Merge leaf: append right cells onto left, fix `next_leaf`/`prev_leaf`, free the right page, delete separator from parent
- After parent loses a key, if parent is not root and `nkeys == 0`, rebalance internal the same way
- If internal root has `nkeys == 0`, set meta root to `rightmost_child` (the only child), set that child's parent to 0, free old root

- [ ] **Step 4: Run tests to verify they pass**

Run: `cargo test --lib btree::tests`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/btree.rs
git commit -m "feat: delete keys and rebalance the B+ tree"
```

---

### Task 10: Scan iterator

**Files:**
- Modify: `src/btree.rs`
- Modify: `src/db.rs` (`ScanIter` will wrap tree scan in Task 11; for now implement `BTree::scan`)

**Interfaces:**
- Consumes: leaf links, `find_leaf`
- Produces: `BTree::scan(&mut self, start: Option<&[u8]>, end: Option<&[u8]>) -> Result<Vec<(Vec<u8>, Vec<u8>)>>` as the internal collector used by `ScanIter`

Collecting into a `Vec` is acceptable for this learning engine because the tree is small. `ScanIter` in Task 11 iterates that `Vec`.

- [ ] **Step 1: Write the failing test**

```rust
    #[test]
    fn scan_returns_sorted_range() {
        let (path, mut pager) = setup();
        let mut tree = BTree::new(&mut pager);
        tree.put(b"c", b"3").unwrap();
        tree.put(b"a", b"1").unwrap();
        tree.put(b"b", b"2").unwrap();
        let got = tree.scan(Some(b"b"), Some(b"c")).unwrap();
        assert_eq!(got, vec![(b"b".to_vec(), b"2".to_vec())]);
        let all = tree.scan(None, None).unwrap();
        let keys: Vec<_> = all.into_iter().map(|(k, _)| k).collect();
        assert_eq!(keys, vec![b"a".to_vec(), b"b".to_vec(), b"c".to_vec()]);
        let _ = fs::remove_file(path);
    }
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cargo test --lib btree::tests::scan_returns_sorted_range`
Expected: FAIL

- [ ] **Step 3: Implement scan**

1. If root is 0, return empty vec.
2. Find leftmost leaf by walking internal child 0 until a leaf, or `find_leaf(start)` when start is `Some`.
3. Walk `next_leaf`. Emit cells whose key `>= start` (if start set) and `< end` (if end set). Stop when a key is `>= end`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cargo test --lib btree::tests`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/btree.rs
git commit -m "feat: scan B+ tree leaves in key order"
```

---

### Task 11: Public Db API and persistence (phase 2 durability)

**Files:**
- Modify: `src/db.rs`
- Modify: `src/lib.rs`
- Create: `tests/pager.rs`
- Create: `tests/btree.rs`
- Create: `tests/persist.rs`

**Interfaces:**
- Consumes: `Pager`, `BTree`
- Produces: public `Db::{open, put, get, delete, scan}` and `ScanIter` implementing `Iterator<Item = Result<(Vec<u8>, Vec<u8>)>>`

Phase 2: `open` creates the db file if missing. No WAL yet. Each `put`/`delete` writes pages and `pager.sync()`.

WAL path helper:

```rust
pub fn wal_path_for(db_path: &Path) -> PathBuf {
    let mut wal = db_path.to_path_buf();
    if db_path.extension().and_then(|s| s.to_str()) == Some("db") {
        wal.set_extension("wal");
    } else {
        wal.as_mut_os_string().push(".wal");
    }
    wal
}
```

- [ ] **Step 1: Write failing public tests**

`tests/btree.rs`:

```rust
use storage_engine::Db;

fn temp_db() -> std::path::PathBuf {
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    let dir = std::env::temp_dir().join("storage-engine-tests");
    std::fs::create_dir_all(&dir).unwrap();
    dir.join(format!("api-{nanos}.db"))
}

#[test]
fn public_put_get_delete_scan() {
    let path = temp_db();
    let mut db = Db::open(&path).unwrap();
    db.put(b"b", b"2").unwrap();
    db.put(b"a", b"1").unwrap();
    assert_eq!(db.get(b"a").unwrap(), Some(b"1".to_vec()));
    assert_eq!(db.delete(b"a").unwrap(), true);
    assert_eq!(db.get(b"a").unwrap(), None);
    let rows: Vec<_> = db.scan(None, None).unwrap().map(|r| r.unwrap()).collect();
    assert_eq!(rows, vec![(b"b".to_vec(), b"2".to_vec())]);
    let _ = std::fs::remove_file(path);
}
```

`tests/persist.rs`:

```rust
use storage_engine::Db;

#[test]
fn reopen_keeps_committed_keys() {
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    let dir = std::env::temp_dir().join("storage-engine-tests");
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join(format!("persist-{nanos}.db"));
    {
        let mut db = Db::open(&path).unwrap();
        db.put(b"alpha", b"one").unwrap();
    }
    let mut db = Db::open(&path).unwrap();
    assert_eq!(db.get(b"alpha").unwrap(), Some(b"one".to_vec()));
    let _ = std::fs::remove_file(&path);
}
```

Replace `tests/pager.rs` dummy test with:

```rust
use storage_engine::Db;

#[test]
fn open_creates_db_file() {
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    let dir = std::env::temp_dir().join("storage-engine-tests");
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join(format!("open-{nanos}.db"));
    let _db = Db::open(&path).unwrap();
    assert!(path.exists());
    let _ = std::fs::remove_file(path);
}
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cargo test --test btree --test persist --test pager`
Expected: FAIL (`put` missing on placeholder `Db`)

- [ ] **Step 3: Implement `Db` for phase 2**

```rust
pub struct Db {
    pager: crate::pager::Pager,
}

pub struct ScanIter {
    rows: std::vec::IntoIter<(Vec<u8>, Vec<u8>)>,
}

impl Iterator for ScanIter {
    type Item = crate::error::Result<(Vec<u8>, Vec<u8>)>;
    fn next(&mut self) -> Option<Self::Item> {
        self.rows.next().map(Ok)
    }
}

impl Db {
    pub fn open(path: impl AsRef<std::path::Path>) -> Result<Db> {
        let path = path.as_ref();
        let pager = if path.exists() {
            crate::pager::Pager::open(path)?
        } else {
            if let Some(parent) = path.parent() {
                std::fs::create_dir_all(parent)?;
            }
            crate::pager::Pager::create(path)?
        };
        Ok(Db { pager })
    }

    pub fn put(&mut self, key: &[u8], value: &[u8]) -> Result<()> {
        {
            let mut tree = crate::btree::BTree::new(&mut self.pager);
            tree.put(key, value)?;
        }
        self.pager.sync()?;
        Ok(())
    }

    pub fn get(&mut self, key: &[u8]) -> Result<Option<Vec<u8>>> {
        let mut tree = crate::btree::BTree::new(&mut self.pager);
        tree.get(key)
    }

    pub fn delete(&mut self, key: &[u8]) -> Result<bool> {
        let deleted = {
            let mut tree = crate::btree::BTree::new(&mut self.pager);
            tree.delete(key)?
        };
        self.pager.sync()?;
        Ok(deleted)
    }

    pub fn scan(
        &mut self,
        start: Option<&[u8]>,
        end: Option<&[u8]>,
    ) -> Result<ScanIter> {
        let rows = {
            let mut tree = crate::btree::BTree::new(&mut self.pager);
            tree.scan(start, end)?
        };
        Ok(ScanIter {
            rows: rows.into_iter(),
        })
    }
}
```

Do not add `begin`, `commit`, or `rollback` until Task 14. Public tests in this task do not call them.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cargo test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/db.rs src/lib.rs tests/btree.rs tests/persist.rs tests/pager.rs
git commit -m "feat: expose durable put/get/delete/scan on Db"
```

---

### Task 12: WAL record codec and CRC-32

**Files:**
- Modify: `src/wal.rs`

**Interfaces:**
- Consumes: `PAGE_SIZE`
- Produces:
  - `pub enum RecordType { Begin = 1, PageRedo = 2, Commit = 3, Rollback = 4 }`
  - `pub struct WalRecord { pub lsn: u64, pub txn_id: u64, pub record_type: RecordType, pub page_id: u32, pub payload: Vec<u8> }`
  - `pub fn crc32(data: &[u8]) -> u32`
  - `pub fn encode_record(rec: &WalRecord) -> Vec<u8>`
  - `pub fn decode_record(bytes: &[u8]) -> Result<(WalRecord, usize)>` — second value is bytes consumed
  - `pub struct Wal { ... }`
  - `Wal::create/open`, `Wal::append(&mut self, rec: WalRecord) -> Result<u64>`, `Wal::sync`, `Wal::read_all(&mut self) -> Result<Vec<WalRecord>>`, `Wal::next_lsn`, `Wal::next_txn_id`

- [ ] **Step 1: Write failing tests in `src/wal.rs`**

```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn record_roundtrip() {
        let rec = WalRecord {
            lsn: 1,
            txn_id: 1,
            record_type: RecordType::PageRedo,
            page_id: 3,
            payload: vec![7u8; crate::page::PAGE_SIZE],
        };
        let bytes = encode_record(&rec);
        let (got, n) = decode_record(&bytes).unwrap();
        assert_eq!(n, bytes.len());
        assert_eq!(got.lsn, 1);
        assert_eq!(got.payload, rec.payload);
    }

    #[test]
    fn truncated_record_is_rejected() {
        let rec = WalRecord {
            lsn: 1,
            txn_id: 1,
            record_type: RecordType::Commit,
            page_id: 0,
            payload: vec![],
        };
        let mut bytes = encode_record(&rec);
        bytes.pop();
        assert!(decode_record(&bytes).is_err());
    }
}
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cargo test --lib wal::tests`
Expected: FAIL

- [ ] **Step 3: Implement CRC-32 and record codec**

```rust
pub fn crc32(data: &[u8]) -> u32 {
    let mut crc = 0xFFFF_FFFFu32;
    for byte in data {
        crc ^= u32::from(*byte);
        for _ in 0..8 {
            let mask = (!(crc & 1)).wrapping_add(1);
            crc = (crc >> 1) ^ (0xEDB8_8320 & mask);
        }
    }
    !crc
}
```

Record layout: `lsn u64`, `txn_id u64`, `record_type u8`, `page_id u32`, `payload_len u32`, payload, `crc32 u32`. All little-endian. Header size before payload is 25 bytes. CRC covers every byte except the trailing 4 crc bytes.

```rust
pub fn encode_record(rec: &WalRecord) -> Vec<u8> {
    let mut out = Vec::new();
    out.extend_from_slice(&rec.lsn.to_le_bytes());
    out.extend_from_slice(&rec.txn_id.to_le_bytes());
    out.push(rec.record_type as u8);
    out.extend_from_slice(&rec.page_id.to_le_bytes());
    out.extend_from_slice(&(rec.payload.len() as u32).to_le_bytes());
    out.extend_from_slice(&rec.payload);
    let crc = crc32(&out);
    out.extend_from_slice(&crc.to_le_bytes());
    out
}

pub fn decode_record(bytes: &[u8]) -> Result<(WalRecord, usize)> {
    if bytes.len() < 29 {
        return Err(Error::Corrupt("truncated wal"));
    }
    let payload_len = u32::from_le_bytes(bytes[21..25].try_into().unwrap()) as usize;
    let total = 25 + payload_len + 4;
    if bytes.len() < total {
        return Err(Error::Corrupt("truncated wal"));
    }
    let got = u32::from_le_bytes(bytes[total - 4..total].try_into().unwrap());
    if crc32(&bytes[..total - 4]) != got {
        return Err(Error::Corrupt("bad wal crc"));
    }
    let record_type = match bytes[16] {
        1 => RecordType::Begin,
        2 => RecordType::PageRedo,
        3 => RecordType::Commit,
        4 => RecordType::Rollback,
        _ => return Err(Error::Corrupt("bad wal record type")),
    };
    Ok((
        WalRecord {
            lsn: u64::from_le_bytes(bytes[0..8].try_into().unwrap()),
            txn_id: u64::from_le_bytes(bytes[8..16].try_into().unwrap()),
            record_type,
            page_id: u32::from_le_bytes(bytes[17..21].try_into().unwrap()),
            payload: bytes[25..25 + payload_len].to_vec(),
        },
        total,
    ))
}
```

`Wal::read_all`: read records until EOF or first corrupt/truncated record; return the good prefix (spec: discard incomplete tail). `Wal::append` writes `encode_record` and increments `next_lsn`. `Wal::sync` calls `file.sync_all()`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cargo test --lib wal::tests`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/wal.rs
git commit -m "feat: encode, checksum, and read WAL records"
```

---

### Task 13: Dirty page cache and WAL-before-db writes

**Files:**
- Modify: `src/pager.rs`
- Modify: `src/db.rs`
- Modify: `src/btree.rs` only if pager write semantics change (they should not)

**Interfaces:**
- Consumes: `Wal`, `Pager`
- Produces:
  - `Pager::write_page` writes cache only
  - `Pager::flush_dirty(&mut self) -> Result<()>` writes cache to db
  - `Pager::dirty_pages(&self) -> Vec<(PageId, [u8; PAGE_SIZE])>`
  - `Db::put` auto-commit path: mutate tree, append `page_redo` for each dirty page, append `commit`, `wal.sync()`, `pager.flush_dirty()`, `pager.sync()`

- [ ] **Step 1: Write failing test `tests/wal_recovery.rs`**

```rust
use storage_engine::Db;

#[test]
fn wal_file_exists_after_put() {
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    let dir = std::env::temp_dir().join("storage-engine-tests");
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join(format!("wal-{nanos}.db"));
    let wal = dir.join(format!("wal-{nanos}.wal"));
    {
        let mut db = Db::open(&path).unwrap();
        db.put(b"k", b"v").unwrap();
    }
    assert!(wal.exists());
    let _ = std::fs::remove_file(&path);
    let _ = std::fs::remove_file(&wal);
}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cargo test --test wal_recovery wal_file_exists_after_put`
Expected: FAIL (WAL file missing)

- [ ] **Step 3: Change pager writes to cache + add WAL to auto-commit**

Pager fields: `cache: HashMap<PageId, [u8; PAGE_SIZE]>`, `dirty: HashSet<PageId>`.

- `read_page`: cache hit or disk read into cache
- `write_page`: insert cache, mark dirty, do **not** write db yet
- `flush_dirty`: write every dirty page to db, clear dirty set
- `allocate`/`free`/`set_meta` go through `write_page` so meta changes are also WAL-logged

`Db` holds `wal: Wal`. On open, create WAL if missing.

Auto-commit `put`:

1. `txn_id = wal.next_txn_id()`
2. append begin
3. tree.put
4. for each dirty page, append page_redo with full 4096 image
5. append commit
6. `wal.sync()`
7. `pager.flush_dirty()`; `pager.sync()`

- [ ] **Step 4: Run tests to verify they pass**

Run: `cargo test`
Expected: PASS, including persist tests

- [ ] **Step 5: Commit**

```bash
git add src/pager.rs src/db.rs tests/wal_recovery.rs
git commit -m "feat: write dirty pages to the WAL before the database"
```

---

### Task 14: Explicit transactions and rollback

**Files:**
- Modify: `src/txn.rs`
- Modify: `src/db.rs`
- Modify: `tests/wal_recovery.rs`

**Interfaces:**
- Consumes: `Db` auto-commit path, `Pager` cache
- Produces: `Db::{begin, commit, rollback}` with errors `TxnAlreadyOpen` and `NoTxnOpen`

- [ ] **Step 1: Write failing tests**

Add to `tests/wal_recovery.rs`:

```rust
#[test]
fn rollback_hides_uncommitted_put() {
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    let dir = std::env::temp_dir().join("storage-engine-tests");
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join(format!("rb-{nanos}.db"));
    let mut db = Db::open(&path).unwrap();
    db.begin().unwrap();
    db.put(b"k", b"v").unwrap();
    assert_eq!(db.get(b"k").unwrap(), Some(b"v".to_vec()));
    db.rollback().unwrap();
    assert_eq!(db.get(b"k").unwrap(), None);
}

#[test]
fn begin_twice_fails() {
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    let dir = std::env::temp_dir().join("storage-engine-tests");
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join(format!("bt-{nanos}.db"));
    let mut db = Db::open(&path).unwrap();
    db.begin().unwrap();
    assert!(matches!(db.begin(), Err(storage_engine::Error::TxnAlreadyOpen)));
}
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cargo test --test wal_recovery rollback_hides_uncommitted_put`
Expected: FAIL

- [ ] **Step 3: Implement transaction state on `Db`**

```rust
enum TxnState {
    Idle,
    Open { txn_id: u64 },
}
```

- `begin`: if open, `TxnAlreadyOpen`; else append begin, set Open
- `put`/`delete` while Open: mutate tree, append page_redo immediately for pages dirtied by this call; do not flush db
- `get`/`scan` while Open: read through pager cache, so uncommitted writes are visible
- `commit`: if Idle, `NoTxnOpen`; append commit; `wal.sync()`; flush dirty; `pager.sync()`; Idle
- `rollback`: if Idle, `NoTxnOpen`; append rollback; `pager.discard_cache()` which drops cache and dirty set so the next read comes from db; Idle
- auto-commit when Idle: begin + op + commit
- `Drop` for `Db`: if Open, rollback

`Pager::discard_cache` must not write dirty pages.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cargo test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/db.rs src/txn.rs src/pager.rs tests/wal_recovery.rs
git commit -m "feat: add begin, commit, and rollback"
```

---

### Task 15: Recovery on open

**Files:**
- Modify: `src/db.rs`
- Modify: `src/pager.rs`
- Modify: `tests/wal_recovery.rs`

**Interfaces:**
- Consumes: `Wal::read_all`, `Pager::write_page`, `Pager::flush_dirty`
- Produces: `Db::open` runs recovery before returning

Add a test-only crash hook:

```rust
impl Db {
    #[cfg(test)]
    pub fn crash_after_wal_commit_for_test(&mut self) {
        self.pager.discard_cache();
        // do not flush dirty pages; WAL already has commit
    }
}
```

`crash_after_wal_commit_for_test` may be `pub` behind `#[cfg(feature = "test-hooks")]` if integration tests cannot see `cfg(test)` on the library. Integration tests compile the library without `cfg(test)`. Use a Cargo feature:

`Cargo.toml`:

```toml
[features]
test-hooks = []
```

`tests/wal_recovery.rs` cannot enable the feature unless:

```toml
[dev-dependencies]
```

Cargo does not enable crate features for integration tests automatically. Simpler approach: always compile the hook, documented as test-only:

```rust
/// Test hook: drop dirty db pages after WAL commit without flushing.
pub fn simulate_crash_after_commit(&mut self) -> Result<()> {
    self.pager.discard_cache();
    Ok(())
}
```

Do not mention this in the public README as a production API. It exists so recovery can be tested without killing the process.

- [ ] **Step 1: Write failing recovery tests**

```rust
#[test]
fn recovery_replays_committed_wal() {
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    let dir = std::env::temp_dir().join("storage-engine-tests");
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join(format!("rec-{nanos}.db"));
    {
        let mut db = Db::open(&path).unwrap();
        db.put(b"k", b"v").unwrap();
        db.simulate_crash_after_commit().unwrap();
    }
    let mut db = Db::open(&path).unwrap();
    assert_eq!(db.get(b"k").unwrap(), Some(b"v".to_vec()));
}

#[test]
fn recovery_ignores_uncommitted_wal() {
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    let dir = std::env::temp_dir().join("storage-engine-tests");
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join(format!("unc-{nanos}.db"));
    {
        let mut db = Db::open(&path).unwrap();
        db.begin().unwrap();
        db.put(b"k", b"v").unwrap();
        db.simulate_crash_uncommitted().unwrap();
    }
    let mut db = Db::open(&path).unwrap();
    assert_eq!(db.get(b"k").unwrap(), None);
}
```

`simulate_crash_uncommitted` discards cache and does not write commit.

- [ ] **Step 2: Run tests to verify they fail**

Run: `cargo test --test wal_recovery recovery_replays_committed_wal`
Expected: FAIL

- [ ] **Step 3: Implement recovery in `Db::open`**

After opening pager + wal:

1. `records = wal.read_all()?`
2. `committed = set of txn_id with Commit`
3. For records in lsn order, if `PageRedo` and `txn_id` in committed: `pager.write_page(page_id, payload_as_array)` then remember to flush
4. `pager.flush_dirty()?; pager.sync()?`
5. Reload meta from page 0 into pager (`pager.reload_meta()`)

`simulate_crash_after_commit`: call after a successful `put`. Because Task 13 flushes db on commit, change commit so the test hook can skip flush:

Keep a field `skip_flush_for_crash_test: bool`. `simulate_crash_after_commit` sets nothing if commit already flushed. Correct sequence for the test:

1. Change `commit` flush to always happen in production.
2. Test hook `simulate_crash_after_commit` is used **instead of** relying on put's flush: add `Db::put_without_db_flush_for_test`? Cleaner: `commit` writes WAL and fsyncs WAL, then flushes db. The crash test calls:

```rust
db.begin()?;
db.put(b"k", b"v")?;
// commit writes WAL, fsyncs, then flushes. To simulate crash after WAL:
```

Add:

```rust
pub fn commit_wal_only_for_test(&mut self) -> Result<()> 
```

which appends commit, `wal.sync()`, then `discard_cache()` without flushing db.

And for uncommitted:

```rust
pub fn abandon_without_commit_for_test(&mut self) -> Result<()>
```

which `discard_cache()` and sets state Idle without writing commit.

Update the tests to use these two hooks instead of the names in Step 1. Keep the test assertions the same.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cargo test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/db.rs src/pager.rs tests/wal_recovery.rs
git commit -m "feat: replay committed WAL records on open"
```

---

### Task 16: Property tests against BTreeMap and README polish

**Files:**
- Create: `tests/property_vs_btreemap.rs`
- Modify: `README.md`

**Interfaces:**
- Consumes: public `Db` API
- Produces: random operation test that fails if the engine diverges from `BTreeMap`

- [ ] **Step 1: Write the property test**

```rust
use std::collections::BTreeMap;
use storage_engine::Db;

struct Lcg(u64);
impl Lcg {
    fn next(&mut self) -> u64 {
        self.0 = self.0.wrapping_mul(6364136223846793005).wrapping_add(1);
        self.0
    }
}

#[test]
fn random_ops_match_btreemap() {
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    let dir = std::env::temp_dir().join("storage-engine-tests");
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join(format!("prop-{nanos}.db"));
    let mut db = Db::open(&path).unwrap();
    let mut model = BTreeMap::new();
    let mut rng = Lcg(0xC0FFEE);

    for _ in 0..500 {
        let key = format!("k{:02}", rng.next() % 40);
        match rng.next() % 3 {
            0 => {
                let val = format!("v{}", rng.next() % 100);
                db.put(key.as_bytes(), val.as_bytes()).unwrap();
                model.insert(key.into_bytes(), val.into_bytes());
            }
            1 => {
                let got = db.get(key.as_bytes()).unwrap();
                let expect = model.get(key.as_bytes()).cloned();
                assert_eq!(got, expect);
            }
            _ => {
                let got = db.delete(key.as_bytes()).unwrap();
                let expect = model.remove(key.as_bytes()).is_some();
                assert_eq!(got, expect);
            }
        }
    }

    let scan: Vec<_> = db.scan(None, None).unwrap().map(|r| r.unwrap()).collect();
    let expect: Vec<_> = model.into_iter().collect();
    assert_eq!(scan, expect);
    let _ = std::fs::remove_file(path);
}
```

- [ ] **Step 2: Run the test**

Run: `cargo test --test property_vs_btreemap -- --nocapture`
Expected: PASS. If FAIL, fix the engine, not the model.

- [ ] **Step 3: Update README learning notes**

Add:

```markdown
## What to observe

- Insert 17 keys with the default leaf limit (`nkeys > 16`) to force a root split.
- Delete keys until a leaf hits `nkeys = 0` to force a merge.
- After `put`, both `*.db` and `*.wal` exist.
- `cargo test --test wal_recovery` covers commit replay and uncommitted discard.
```

- [ ] **Step 4: Run the full suite**

Run: `cargo test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add tests/property_vs_btreemap.rs README.md
git commit -m "test: compare random engine ops with BTreeMap"
```

---

## Spec coverage checklist

| Spec section | Tasks |
|---|---|
| Page format, meta, free list | 2, 3, 4, 5 |
| B+ tree search/insert/split | 6, 7, 8 |
| Delete/borrow/merge | 9 |
| Scan | 10 |
| Public API + persistence | 11 |
| WAL format and write path | 12, 13 |
| Transactions | 14 |
| Recovery | 15 |
| Tests vs BTreeMap, crash | 15, 16 |
| README learning order | 1, 16 |

## Execution notes

- Implement tasks in order. Do not start WAL before `cargo test` passes for Task 11.
- After Task 7, run the root-split test with `--nocapture` and read the printed page ids.
- After Task 9, run the merge test with `--nocapture`.
- Do not add crates unless a task says so. This plan uses std only.
