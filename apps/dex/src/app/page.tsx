"use client";

import { motion } from "framer-motion";

import DexSwapForm from "@/components/dex-swap-form";

export default function Home() {
  return (
    <section className="flex flex-col items-center justify-center gap-8 py-8 md:py-10">
      {/* Header */}
      {/* <motion.div
        animate={{
          opacity: 1,
          y: 0,
          filter: "blur(0px)",
        }}
        className="space-y-4 text-center"
        initial={{
          opacity: 0,
          y: 50,
          filter: "blur(10px)",
        }}
        transition={{
          duration: 0.5,
          ease: "easeOut",
        }}
      >
        <motion.h1
          animate={{
            opacity: 1,
            y: 0,
            filter: "blur(0px)",
          }}
          className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-4xl font-bold text-transparent"
          initial={{
            opacity: 0,
            y: 30,
            filter: "blur(8px)",
          }}
          transition={{
            duration: 0.5,
            delay: 0.2,
            ease: "easeOut",
          }}
        >
          Pione DEX - Swap
        </motion.h1>
        <motion.p
          animate={{
            opacity: 1,
            y: 0,
            filter: "blur(0px)",
          }}
          className="max-w-2xl text-white"
          initial={{
            opacity: 0,
            y: 20,
            filter: "blur(6px)",
          }}
          transition={{
            duration: 0.5,
            delay: 0.4,
            ease: "easeOut",
          }}
        >
          Trade tokens instantly with low fees. Connect your wallet and start
          trading on the Pione Protocol.
        </motion.p>
      </motion.div> */}

      {/* Swap Form */}
      <motion.div
        animate={{
          opacity: 1,
          y: 0,
          filter: "blur(0px)",
        }}
        className="w-full max-w-2xl"
        initial={{
          opacity: 0,
          y: 30,
          filter: "blur(5px)",
        }}
        transition={{
          duration: 0.5,
          // delay: 0.6,
          ease: "easeOut",
        }}
      >
        <DexSwapForm />
      </motion.div>

      {/* Features */}
      {/* <div className="mt-8 grid w-full max-w-4xl grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="p-4">
          <CardBody className="space-y-2 text-center">
            <ArrowRightLeft className="mx-auto h-8 w-8 text-blue-500" />
            <h3 className="font-semibold">Fast Swaps</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Execute trades in seconds with our optimized smart contracts
            </p>
          </CardBody>
        </Card>
        <Card className="p-4">
          <CardBody className="space-y-2 text-center">
            <Plus className="mx-auto h-8 w-8 text-green-500" />
            <h3 className="font-semibold">Earn Rewards</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Provide liquidity and earn trading fees from every transaction
            </p>
          </CardBody>
        </Card>
        <Card className="p-4">
          <CardBody className="space-y-2 text-center">
            <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 text-purple-500 dark:bg-purple-900">
              <span className="text-sm font-bold">🔒</span>
            </div>
            <h3 className="font-semibold">Secure</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Audited smart contracts with non-custodial trading
            </p>
          </CardBody>
        </Card>
      </div> */}
    </section>
  );
}
