"use client";

import { motion } from "framer-motion";

import BridgeForm from "@/components/bridge-form";

export default function Home() {
  return (
    <section className="flex w-full flex-col items-center justify-center gap-6 px-3 py-6 sm:gap-8 md:px-0 md:py-10">
      <motion.div
        animate={{
          opacity: 1,
          y: 0,
          filter: "blur(0px)",
        }}
        className="w-full max-w-xl sm:max-w-2xl"
        initial={{
          opacity: 0,
          y: 30,
          filter: "blur(5px)",
        }}
        transition={{
          duration: 0.5,
          ease: "easeOut",
        }}
      >
        <BridgeForm />
      </motion.div>
    </section>
  );
}
