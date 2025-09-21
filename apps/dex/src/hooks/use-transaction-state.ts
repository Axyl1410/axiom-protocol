import { useEffect, useState } from "react";

export interface TransactionState {
  isLoading: boolean;
  isPending: boolean;
  isConfirming: boolean;
  isConfirmed: boolean;
  error: Error | null;
}

export interface TransactionActions {
  reset: () => void;
  setError: (error: Error | null) => void;
}

/**
 * Custom hook to manage transaction states with proper cleanup
 * This ensures loading states are reset when errors occur or transactions are cancelled
 */
export function useTransactionState(wagmiState: {
  isPending?: boolean;
  isConfirming?: boolean;
  isConfirmed?: boolean;
  error?: Error | null;
}): TransactionState & TransactionActions {
  const [localError, setLocalError] = useState<Error | null>(null);

  const {
    isPending = false,
    isConfirming = false,
    isConfirmed = false,
    error = null,
  } = wagmiState;

  // Reset local error when transaction starts
  useEffect(() => {
    if (isPending && localError) {
      setLocalError(null);
    }
  }, [isPending, localError]);

  // Handle wagmi errors
  useEffect(() => {
    if (error) {
      setLocalError(error);
      console.log("Transaction error:", error);
    }
  }, [error]);

  // Reset states after successful transaction
  useEffect(() => {
    if (isConfirmed) {
      setLocalError(null);
    }
  }, [isConfirmed]);

  const reset = () => {
    setLocalError(null);
  };

  const setError = (error: Error | null) => {
    setLocalError(error);
  };

  return {
    isLoading: isPending || isConfirming,
    isPending,
    isConfirming,
    isConfirmed,
    error: localError || error,
    reset,
    setError,
  };
}
