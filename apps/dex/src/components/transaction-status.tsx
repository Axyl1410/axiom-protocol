"use client";

import { motion } from "framer-motion";
import { CheckCircle, Clock, Loader2, XCircle } from "lucide-react";

interface TransactionStatusProps {
  status: "idle" | "pending" | "confirming" | "success" | "error";
  hash?: string;
  error?: any;
  onRetry?: () => void;
  className?: string;
}

export function TransactionStatus({
  status,
  hash,
  error,
  onRetry,
  className = "",
}: TransactionStatusProps) {
  const getStatusConfig = () => {
    switch (status) {
      case "pending":
        return {
          icon: <Loader2 className="h-4 w-4 animate-spin" />,
          title: "Transaction Pending",
          description: "Your transaction is being processed...",
          color: "text-blue-600",
          bgColor: "bg-blue-50 dark:bg-blue-950",
          iconColor: "text-blue-500",
        };
      case "confirming":
        return {
          icon: <Clock className="h-4 w-4 animate-pulse" />,
          title: "Confirming Transaction",
          description: "Waiting for blockchain confirmation...",
          color: "text-yellow-600",
          bgColor: "bg-yellow-50 dark:bg-yellow-950",
          iconColor: "text-yellow-500",
        };
      case "success":
        return {
          icon: <CheckCircle className="h-4 w-4" />,
          title: "Transaction Successful",
          description: "Your transaction has been confirmed!",
          color: "text-green-600",
          bgColor: "bg-green-50 dark:bg-green-950",
          iconColor: "text-green-500",
        };
      case "error":
        return {
          icon: <XCircle className="h-4 w-4" />,
          title: "Transaction Failed",
          description: error?.message || "An error occurred",
          color: "text-red-600",
          bgColor: "bg-red-50 dark:bg-red-950",
          iconColor: "text-red-500",
        };
      default:
        return null;
    }
  };

  const config = getStatusConfig();

  if (!config) return null;

  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-lg p-4 ${config.bgColor} ${className}`}
      exit={{ opacity: 0, y: -10 }}
      initial={{ opacity: 0, y: -10 }}
    >
      <div className="flex items-start gap-3">
        <div className={`flex-shrink-0 ${config.iconColor}`}>{config.icon}</div>

        <div className="min-w-0 flex-1">
          <h4 className={`text-sm font-medium ${config.color}`}>
            {config.title}
          </h4>
          <p className={`mt-1 text-xs ${config.color} opacity-75`}>
            {config.description}
          </p>

          {hash && (
            <div className="mt-2">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Transaction Hash:
              </p>
              <p className="mt-1 rounded bg-gray-100 p-1 font-mono text-xs break-all dark:bg-gray-800">
                {hash}
              </p>
            </div>
          )}

          {status === "error" && onRetry && (
            <button
              className="mt-2 text-xs text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              onClick={onRetry}
            >
              Try Again
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// Loading indicator component
export function LoadingIndicator({
  message = "Loading...",
  className = "",
}: {
  message?: string;
  className?: string;
}) {
  return (
    <motion.div
      animate={{ opacity: 1 }}
      className={`flex items-center justify-center gap-2 p-4 ${className}`}
      initial={{ opacity: 0 }}
    >
      <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
      <span className="text-sm text-gray-600 dark:text-gray-400">
        {message}
      </span>
    </motion.div>
  );
}

// Progress bar component
export function ProgressBar({
  progress,
  className = "",
}: {
  progress: number;
  className?: string;
}) {
  return (
    <div
      className={`h-2 w-full rounded-full bg-gray-200 dark:bg-gray-700 ${className}`}
    >
      <motion.div
        animate={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        className="h-2 rounded-full bg-blue-500"
        initial={{ width: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      />
    </div>
  );
}
