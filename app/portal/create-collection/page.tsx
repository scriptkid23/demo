"use client";

import { FileText, Eye, Save } from "lucide-react";

export default function CreateCollectionPage() {
  return (
    <>
      {/* Page Header - Left Aligned */}
      <div className="mb-12">
        <h1 className="text-3xl font-bold text-foreground mb-4">
          Create NFT Collection
        </h1>
        <p className="text-muted-foreground text-lg max-w-2xl">
          Fill in the details below to launch your NFT collection
        </p>
      </div>
      
      {/* Form Content - Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Form */}
        <div className="lg:col-span-2">
          <form className="space-y-8">
            {/* Basic Information Section */}
            <div className="bg-card rounded-lg border border-border p-8">
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-foreground mb-2">
                  Basic Information
                </h2>
                <p className="text-muted-foreground">
                  Essential details about your NFT collection
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* NFT Name */}
                <div className="md:col-span-2">
                  <label htmlFor="nftName" className="block text-sm font-medium text-foreground mb-2">
                    NFT Name *
                  </label>
                  <input
                    type="text"
                    id="nftName"
                    placeholder="Enter collection name"
                    className="w-full px-4 py-3 bg-background border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    required
                  />
                </div>
                
                {/* NFT Dynasty */}
                <div className="md:col-span-2">
                  <label htmlFor="nftDynasty" className="block text-sm font-medium text-foreground mb-2">
                    NFT Dynasty *
                  </label>
                  <input
                    type="text"
                    id="nftDynasty"
                    placeholder="e.g., Genesis, Alpha, Beta"
                    className="w-full px-4 py-3 bg-background border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    required
                  />
                </div>
                
                {/* Description */}
                <div className="md:col-span-2">
                  <label htmlFor="description" className="block text-sm font-medium text-foreground mb-2">
                    Description *
                  </label>
                  <textarea
                    id="description"
                    rows={4}
                    placeholder="Describe your NFT collection..."
                    className="w-full px-4 py-3 bg-background border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent resize-vertical"
                    required
                  />
                </div>
                
                {/* Total Supply */}
                <div>
                  <label htmlFor="totalSupply" className="block text-sm font-medium text-foreground mb-2">
                    Total Supply *
                  </label>
                  <input
                    type="number"
                    id="totalSupply"
                    defaultValue="1000"
                    className="w-full px-4 py-3 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    required
                  />
                </div>
                
                {/* NFT Price */}
                <div>
                  <label htmlFor="nftPrice" className="block text-sm font-medium text-foreground mb-2">
                    NFT Price (USD) *
                  </label>
                  <input
                    type="number"
                    id="nftPrice"
                    defaultValue="0"
                    step="0.01"
                    className="w-full px-4 py-3 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    required
                  />
                </div>
                
                {/* NFT Height */}
                <div>
                  <label htmlFor="nftHeight" className="block text-sm font-medium text-foreground mb-2">
                    NFT Height (px)
                  </label>
                  <input
                    type="number"
                    id="nftHeight"
                    defaultValue="0"
                    className="w-full px-4 py-3 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>
            
            {/* NFT Attributes Section */}
            <div className="bg-card rounded-lg border border-border p-8">
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-foreground mb-2">
                  NFT Attributes
                </h2>
                <p className="text-muted-foreground">
                  Define the characteristics of your NFT collection
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* NFT Material */}
                <div>
                  <label htmlFor="nftMaterial" className="block text-sm font-medium text-foreground mb-2">
                    NFT Material
                  </label>
                  <input
                    type="text"
                    id="nftMaterial"
                    placeholder="e.g., Gold, Silver, Diamond"
                    className="w-full px-4 py-3 bg-background border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>
                
                {/* NFT Pattern */}
                <div>
                  <label htmlFor="nftPattern" className="block text-sm font-medium text-foreground mb-2">
                    NFT Pattern
                  </label>
                  <input
                    type="text"
                    id="nftPattern"
                    placeholder="e.g., Geometric, Abstract, Floral"
                    className="w-full px-4 py-3 bg-background border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>
          </form>
        </div>
        
        {/* Right Column - Sidebar */}
        <div className="space-y-6">
          {/* Whitelist Section */}
          <div className="bg-card rounded-lg border border-border p-6">
            <h3 className="text-lg font-semibold text-foreground mb-2">
              Whitelist
            </h3>
            <p className="text-muted-foreground text-sm mb-4">
              Import whitelist addresses from CSV
            </p>
            
            {/* CSV Upload Area */}
            <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
              <FileText className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground mb-4">Upload CSV file</p>
              <button
                type="button"
                className="bg-green-600 hover:bg-green-700 transition-colors duration-200 text-white px-4 py-2 rounded-lg text-sm font-medium"
              >
                Choose CSV
              </button>
            </div>
            
            <p className="text-xs text-muted-foreground mt-3">
              CSV should contain columns: address, maxMints, tier
            </p>
          </div>
          
          {/* Summary Section */}
          <div className="bg-card rounded-lg border border-border p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">
              Summary
            </h3>
            
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Collection Name:</span>
                <span className="text-sm text-foreground">Not set</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Total Supply:</span>
                <span className="text-sm text-foreground">1,000</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Price per NFT:</span>
                <span className="text-sm text-green-500">$0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Total Value:</span>
                <span className="text-sm text-green-500">$0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Pictures:</span>
                <span className="text-sm text-foreground">0 files</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Whitelist:</span>
                <span className="text-sm text-foreground">None</span>
              </div>
            </div>
          </div>
          
          {/* Save Button */}
          <button
            type="submit"
            className="w-full bg-green-600 hover:bg-green-700 transition-colors duration-200 text-white px-6 py-3 rounded-lg font-medium flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            Save Collection
          </button>
        </div>
      </div>
    </>
  );
}
