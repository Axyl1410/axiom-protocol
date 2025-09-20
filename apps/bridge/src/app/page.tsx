"use client";

import { motion } from "framer-motion";

import BridgeForm from "@/components/bridge-form";

export default function Home() {
  return (
    <section className="flex flex-col items-center justify-center gap-8 py-8 md:py-10">
      {/* Header */}
      <motion.div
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
          className="bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-4xl font-bold text-transparent"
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
          Axiom Bridge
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
          Bridge tokens across different blockchains securely and efficiently.
          Connect your wallet and start bridging on the Axiom Protocol.
        </motion.p>
      </motion.div>

      {/* Bridge Form */}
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
          delay: 0.6,
          ease: "easeOut",
        }}
      >
        <BridgeForm />
      </motion.div>
    </section>
  );
}
