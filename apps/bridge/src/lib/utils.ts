import { formatUnits } from "viem";

export const assertValue = <T>(
  value: T | undefined,
  errorMessage: string,
): T => {
  if (value === undefined) {
    throw new Error(errorMessage);
  }

  return value;
};

/**
 * Format balance with proper decimal places display using viem's formatUnits
 * @param value - The balance value in wei/smallest unit
 * @param decimals - Token decimals
 * @param maxDecimals - Maximum decimal places to show (default: auto-detect)
 * @returns Formatted balance string
 */
export const formatBalance = (
  value: bigint,
  decimals: number,
  maxDecimals?: number,
): string => {
  // Use viem's formatUnits for accurate conversion
  const formatted = formatUnits(value, decimals);

  // If no maxDecimals specified, return the full precision
  if (maxDecimals === undefined) {
    // Remove trailing zeros
    return formatted.replace(/\.?0+$/, "");
  }

  // Parse the number and limit decimal places
  const num = parseFloat(formatted);

  if (num === 0) return "0";

  // Format with specified decimal places and remove trailing zeros
  return num.toFixed(maxDecimals).replace(/\.?0+$/, "");
};
