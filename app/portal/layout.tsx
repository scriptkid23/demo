"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { WalletInfo } from "@/components/ui/wallet-info";

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header Section */}
      <header className="bg-card border-b border-border">
        <div className="container mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            {/* Left Content - Title and Subtitle */}
            <div className="flex flex-col">
              <h1 className="text-3xl font-bold text-foreground mb-1">
                Artbase Portal
              </h1>
              <p className="text-muted-foreground text-lg">
                Launch Your NFT Collection with Ease
              </p>
            </div>
            
            {/* Center Content - Navigation Menu */}
            <nav className="hidden md:flex items-center space-x-8">
              <Link 
                href="/portal" 
                className={`font-medium transition-colors duration-200 border-b-2 pb-1 ${
                  pathname === "/portal" 
                    ? "text-foreground border-green-500" 
                    : "text-muted-foreground border-transparent hover:text-green-500"
                }`}
              >
                Dashboard
              </Link>
              <Link 
                href="/portal/collections" 
                className={`font-medium transition-colors duration-200 border-b-2 pb-1 ${
                  pathname === "/portal/collections" 
                    ? "text-foreground border-green-500" 
                    : "text-muted-foreground border-transparent hover:text-green-500"
                }`}
              >
                Collections
              </Link>
            </nav>
            
            {/* Right Content - Wallet Info and Create Button */}
            <div className="flex items-center gap-4">
              <WalletInfo />
              <Link 
                href="/portal/create-collection"
                className="bg-green-600 hover:bg-green-700 transition-colors duration-200 text-white px-6 py-3 rounded-lg flex items-center gap-2 font-medium"
              >
                <Plus className="w-5 h-5" />
                Create NFT Collection
              </Link>
            </div>
          </div>
        </div>
      </header>
      
      {/* Main Content Area */}
      <main className="flex-1 container mx-auto px-6 py-8">
        {children}
      </main>
      
      {/* Footer Section */}
      <footer className="bg-card border-t border-border">
        <div className="container mx-auto px-6 py-6">
          <div className="text-center">
            <p className="text-muted-foreground text-sm">
              © 2024 Artbase Portal. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
