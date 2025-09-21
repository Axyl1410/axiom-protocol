"use client";

import { Button } from "@heroui/button";
import { motion } from "framer-motion";

import { LoadingScreen } from "./loading";

interface ApprovalButtonProps {
  tokenSymbol: string;
  isApproving: boolean;
  onApprove: () => void;
  className?: string;
}

export function ApprovalButton({
  tokenSymbol,
  isApproving,
  onApprove,
  className = "",
}: ApprovalButtonProps) {
  return (
    <>
      {/* Show loading screen when approving */}
      {/* {isApproving && <LoadingScreen />} */}

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className={className}
      >
        <Button
          className="w-full bg-gradient-to-r from-yellow-500 to-orange-600 py-3 font-semibold text-white"
          color="warning"
          isLoading={isApproving}
          size="lg"
          onPress={onApprove}
        >
          {isApproving ? (
            <div className="flex items-center gap-2">
              Approving {tokenSymbol}...
            </div>
          ) : (
            `Approve ${tokenSymbol}`
          )}
        </Button>
        <p className="mt-1 text-center text-xs text-gray-500 dark:text-gray-400">
          You need to approve {tokenSymbol} before swapping
        </p>
      </motion.div>
    </>
  );
}

export default ApprovalButton;
