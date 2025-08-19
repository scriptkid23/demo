"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const wallets = [
  { name: "Metamask", icon: "/icons/metamask.png", lastUsed: true },
  // { name: "Phantom", icon: "/icons/phantom.png" },
  // { name: "Trust Wallet", icon: "/icons/trust-wallet.png" },
];


export function ConnectWalletCard() {
  const router = useRouter();

  const handleWalletConnect = (walletName: string) => {
    // Simulate wallet connection
    console.log(`Connecting to ${walletName}...`);
    
    // Redirect to portal after successful connection
    router.push('/portal');
  };

  const handleGoogleSignIn = () => {
    // Simulate Google sign in
    console.log('Signing in with Google...');
    
    // Redirect to portal after successful sign in
    router.push('/portal');
  };

  return (
    <Card className="w-full max-w-md mx-auto bg-card backdrop-blur-sm border border-border shadow-2xl rounded-[16px]">
     
      <CardContent className="space-y-4">
        <div className="space-y-2">
          {wallets.map((wallet) => (
            <Button
              key={wallet.name}
              variant="secondary"
              className="w-full flex justify-between items-center p-4 h-auto rounded-xl bg-white/5 hover:bg-white/10"
              onClick={() => handleWalletConnect(wallet.name)}
            >
              <div className="flex items-center gap-4">
                <Image src={wallet.icon} alt={wallet.name} width={40} height={40} className="rounded-lg"/>
                <span className="font-funnel text-base font-normal text-foreground">{wallet.name}</span>
              </div>
              <div className="flex items-center gap-2">
                {wallet.lastUsed && (
                  <span className="text-sm text-muted-foreground font-funnel">Last Used</span>
                )}
                <Image src="/icons/chevron-right.svg" alt="Arrow" width={20} height={20} />
              </div>
            </Button>
          ))}
        </div>


        <div className="relative">
            <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground font-funnel">
                    Or continue with
                </span>
            </div>
        </div>
        <Button
            variant="secondary"
            className="w-full flex justify-center items-center p-4 h-auto rounded-xl bg-white/5 hover:bg-white/10"
            onClick={handleGoogleSignIn}
        >
            <div className="flex items-center gap-4">
                <Image src="/icons/google.svg" alt="Google" width={24} height={24} />
                <span className="font-funnel text-base font-normal text-foreground">Sign in with Google</span>
            </div>
        </Button>
      </CardContent>
    </Card>
  );
}
