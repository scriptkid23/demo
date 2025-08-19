"use client";

import { Grid3X3, Search, Filter } from "lucide-react";
import Link from "next/link";

export default function CollectionsPage() {
  return (
    <>
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-foreground mb-2">
            NFT Collections
          </h2>
          <p className="text-muted-foreground">
            Manage and organize your NFT collections
          </p>
        </div>
        
        {/* Search and Filter */}
        <div className="flex items-center gap-4 mt-4 sm:mt-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <input
              type="text"
              placeholder="Search collections..."
              className="pl-10 pr-4 py-2 bg-card border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-card border border-border rounded-lg text-foreground hover:bg-muted transition-colors duration-200">
            <Filter className="w-4 h-4" />
            Filter
          </button>
        </div>
      </div>
      
      {/* Collections Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Empty State - Show when no collections exist */}
        <div className="col-span-full">
          <div className="bg-card rounded-lg border border-border p-12 text-center">
            <div className="flex flex-col items-center justify-center space-y-4">
              <div className="w-16 h-16 bg-muted rounded-lg flex items-center justify-center">
                <Grid3X3 className="w-8 h-8 text-muted-foreground" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-medium text-foreground">
                  No collections found
                </h3>
                <p className="text-muted-foreground">
                  Create your first NFT collection to get started
                </p>
                <Link 
                  href="/portal/create-collection"
                  className="bg-green-600 hover:bg-green-700 transition-colors duration-200 text-white px-6 py-3 rounded-lg font-medium mt-4 inline-block"
                >
                  Create Your First Collection
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Example Collection Cards (commented out for now) */}
      {/*
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-card rounded-lg border border-border overflow-hidden hover:shadow-lg transition-shadow duration-200">
          <div className="aspect-square bg-muted flex items-center justify-center">
            <Grid3X3 className="w-12 h-12 text-muted-foreground" />
          </div>
          <div className="p-4">
            <h3 className="font-semibold text-foreground mb-2">My First Collection</h3>
            <p className="text-muted-foreground text-sm mb-3">A collection of digital art pieces</p>
            <div className="flex items-center justify-between">
              <span className="text-green-500 text-sm font-medium">0 NFTs</span>
              <span className="text-muted-foreground text-sm">Draft</span>
            </div>
          </div>
        </div>
      </div>
      */}
    </>
  );
}
