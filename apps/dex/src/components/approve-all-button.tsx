"use client";

import { Button } from "@heroui/button";
import { motion } from "framer-motion";

interface ApproveAllButtonProps {
  tokenASymbol: string;
  tokenBSymbol: string;
  isApproving: boolean;
  onApproveAll: () => void;
  className?: string;
}

export function ApproveAllButton({
  tokenASymbol,
  tokenBSymbol,
  isApproving,
  onApproveAll,
  className = "",
}: ApproveAllButtonProps) {
  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className={className}
      initial={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.3 }}
    >
      <Button
        className="w-full bg-gradient-to-r from-yellow-500 to-orange-600 py-3 font-semibold text-white"
        color="warning"
        isLoading={isApproving}
        size="lg"
        onPress={onApproveAll}
      >
        {isApproving ? (
          <div className="flex items-center gap-2">Approving Tokens...</div>
        ) : (
          `Approve ${tokenASymbol} & ${tokenBSymbol}`
        )}
      </Button>
      <p className="mt-1 text-center text-xs text-gray-500 dark:text-gray-400">
        You need to approve both tokens before adding liquidity
      </p>
    </motion.div>
  );
}

export default ApproveAllButton;
