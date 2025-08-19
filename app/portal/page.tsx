"use client";

import { Grid3X3 } from "lucide-react";
import Link from "next/link";

export default function PortalPage() {
  return (
    <>
      {/* Metrics Summary Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Total Collections Card */}
        <div className="bg-card rounded-lg p-6 border border-border">
          <h3 className="text-muted-foreground text-sm font-medium mb-2">
            Total Collections
          </h3>
          <p className="text-green-500 text-3xl font-bold">0</p>
        </div>
        
        {/* Published Card */}
        <div className="bg-card rounded-lg p-6 border border-border">
          <h3 className="text-muted-foreground text-sm font-medium mb-2">
            Published
          </h3>
          <p className="text-green-500 text-3xl font-bold">0</p>
        </div>
        
        {/* Total NFTs Card */}
        <div className="bg-card rounded-lg p-6 border border-border">
          <h3 className="text-muted-foreground text-sm font-medium mb-2">
            Total NFTs
          </h3>
          <p className="text-green-500 text-3xl font-bold">0</p>
        </div>
        
        {/* Total Value Card */}
        <div className="bg-card rounded-lg p-6 border border-border">
          <h3 className="text-muted-foreground text-sm font-medium mb-2">
            Total Value
          </h3>
          <p className="text-green-500 text-3xl font-bold">$0</p>
        </div>
      </div>
      
      {/* Recent Collections Section */}
      <div className="bg-card rounded-lg border border-border">
        <div className="p-6 border-b border-border">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-foreground mb-1">
                Recent Collections
              </h2>
              <p className="text-muted-foreground text-sm">
                Your latest NFT collection projects.
              </p>
            </div>
          </div>
        </div>
        
        {/* Empty State */}
        <div className="p-12 text-center">
          <div className="flex flex-col items-center justify-center space-y-4">
            <div className="w-16 h-16 bg-muted rounded-lg flex items-center justify-center">
              <Grid3X3 className="w-8 h-8 text-muted-foreground" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-medium text-foreground">
                No collections created yet.
              </h3>
                             <Link 
                 href="/portal/create-collection"
                 className="bg-green-600 hover:bg-green-700 transition-colors duration-200 text-white px-6 py-3 rounded-lg font-medium inline-block"
               >
                 Create Your First Collection
               </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
