"use client";

import { motion } from "framer-motion";

import LiquidityForm from "@/components/liquidity-form";

export default function LiquidityPage() {
  return (
    <section className="flex w-full flex-col items-center justify-center gap-8 py-8 md:py-10">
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
        <LiquidityForm />
      </motion.div>
    </section>
  );
}
