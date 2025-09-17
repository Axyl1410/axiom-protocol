import DexSwapForm from "@/components/dex-swap-form";

export default function Home() {
  return (
    <section className="flex flex-col items-center justify-center gap-8 py-8 md:py-10">
      {/* Header */}
      {/* <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          Axiom DEX
        </h1>
        <p className="text-gray-600 dark:text-gray-400 max-w-2xl">
          Trade tokens instantly with low fees and high liquidity. Connect your
          wallet and start swapping on the Axiom Protocol.
        </p>
        <div className="flex justify-center">
          <WalletConnect />
        </div>
      </div> */}

      {/* Features */}
      {/* <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-4xl">
        <Card className="p-4">
          <CardBody className="text-center space-y-2">
            <Zap className="h-8 w-8 text-blue-500 mx-auto" />
            <h3 className="font-semibold">Fast Swaps</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Execute trades in seconds with our optimized smart contracts
            </p>
          </CardBody>
        </Card>
        <Card className="p-4">
          <CardBody className="text-center space-y-2">
            <TrendingUp className="h-8 w-8 text-green-500 mx-auto" />
            <h3 className="font-semibold">Low Fees</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Competitive trading fees starting from 0.3% per transaction
            </p>
          </CardBody>
        </Card>
        <Card className="p-4">
          <CardBody className="text-center space-y-2">
            <Shield className="h-8 w-8 text-purple-500 mx-auto" />
            <h3 className="font-semibold">Secure</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Audited smart contracts with non-custodial trading
            </p>
          </CardBody>
        </Card>
      </div> */}

      {/* Swap Form */}
      <div className="w-full max-w-2xl">
        <DexSwapForm />
      </div>
    </section>
  );
}
