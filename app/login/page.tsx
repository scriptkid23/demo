import { ConnectWalletCard } from "@/components/ui/connect-wallet-card";

export default function LoginPage() {
  return (
    <div className="bg-noisy min-h-screen flex items-center justify-center p-4">
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse"></div>
      </div>
      
      {/* Main content */}
      <div className="relative z-10 w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">
            Welcome to Artbase
          </h1>
          <p className="text-gray-300 text-lg">
            Connect your wallet to get started
          </p>
        </div>
        
        {/* Connect Wallet Card */}
        <ConnectWalletCard />
        
        {/* Footer */}
        <div className="text-center mt-8">
          <p className="text-gray-400 text-sm">
            By connecting your wallet, you agree to our{" "}
            <a href="#" className="text-purple-400 hover:text-purple-300 underline">
              Terms of Service
            </a>{" "}
            and{" "}
            <a href="#" className="text-purple-400 hover:text-purple-300 underline">
              Privacy Policy
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
