"use client";

import { useState } from "react";
import { ChevronDown, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";

export function WalletInfo() {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const router = useRouter();

  const handleDisconnect = () => {
    // Simulate wallet disconnection
    console.log('Disconnecting wallet...');
    router.push('/login');
  };

  return (
    <div className="flex items-center gap-2">
            {/* Network Selector */}
      <div className="flex items-center gap-2 px-3 py-2 bg-card border border-border rounded-lg cursor-pointer hover:bg-muted transition-colors duration-200">
        <div className="w-6 h-6 rounded-full bg-gradient-to-b from-white to-blue-500 relative">
          <div className="absolute bottom-0 w-full h-1/2 bg-blue-500 rounded-b-full"></div>
        </div>
        <div className="w-1 h-1 bg-white rounded-full"></div>
        <ChevronDown className="w-3 h-3 text-white" />
      </div>
      
      {/* Divider */}
      <div className="w-px h-6 bg-border"></div>
      
      {/* Balance */}
      <div className="flex items-center gap-2 px-3 py-2 bg-card border border-border rounded-lg cursor-pointer hover:bg-muted transition-colors duration-200">
        <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center">
          <div className="w-3 h-3 bg-white transform rotate-45"></div>
        </div>
        <span className="text-white font-semibold">18.3 BNB</span>
      </div>
      
      {/* Divider */}
      <div className="w-px h-6 bg-border"></div>
      
      {/* User Avatar with Dropdown */}
      <div 
        className="relative"
        onMouseEnter={() => setIsDropdownOpen(true)}
        onMouseLeave={() => setIsDropdownOpen(false)}
      >
        <div className="w-8 h-8 rounded-full bg-teal-500 flex items-center justify-center hover:bg-teal-600 transition-colors duration-200 cursor-pointer">
          <span className="text-white font-semibold text-sm">L</span>
        </div>
        
        {/* Invisible bridge for hover continuity */}
        {isDropdownOpen && (
          <div className="absolute right-0 top-full w-8 h-2 bg-transparent"></div>
        )}
        
        {/* Dropdown Menu */}
        {isDropdownOpen && (
          <div className="absolute right-0 top-full mt-2 w-48 bg-card border border-border rounded-lg shadow-lg z-50">
            <div className="py-1">
              <button
                onClick={handleDisconnect}
                className="w-full flex items-center gap-3 px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors duration-200"
              >
                <LogOut className="w-4 h-4" />
                Disconnect
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
