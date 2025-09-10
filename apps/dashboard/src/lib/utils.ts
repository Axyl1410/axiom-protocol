import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Utility functions for converting and formatting values
export function formatEthValue(value: string | number): string {
  const numValue = typeof value === 'string' ? parseFloat(value) : value;
  
  if (numValue === 0) return '0 ETH';
  
  // Convert from Wei to ETH (divide by 10^18)
  const ethValue = numValue / Math.pow(10, 18);
  
  if (ethValue >= 1e9) {
    return `${(ethValue / 1e9).toFixed(2)}B ETH`;
  } else if (ethValue >= 1e6) {
    return `${(ethValue / 1e6).toFixed(2)}M ETH`;
  } else if (ethValue >= 1e3) {
    return `${(ethValue / 1e3).toFixed(2)}K ETH`;
  } else if (ethValue >= 1) {
    return `${ethValue.toFixed(4)} ETH`;
  } else {
    return `${ethValue.toFixed(8)} ETH`;
  }
}

export function formatLargeNumber(value: string | number): string {
  const numValue = typeof value === 'string' ? parseFloat(value) : value;
  
  if (numValue === 0) return '0';
  
  if (numValue >= 1e9) {
    return `${(numValue / 1e9).toFixed(2)}B`;
  } else if (numValue >= 1e6) {
    return `${(numValue / 1e6).toFixed(2)}M`;
  } else if (numValue >= 1e3) {
    return `${(numValue / 1e3).toFixed(2)}K`;
  } else {
    return numValue.toString();
  }
}

export function formatPercentage(value: number): string {
  return `${value.toFixed(1)}%`;
}

// Convert Wei string to readable ETH amount
export function weiToEth(weiString: string): number {
  return parseFloat(weiString) / Math.pow(10, 18);
}

// Format chart data values for display
export function formatChartValue(value: number): string {
  if (value >= 1e6) {
    return `${(value / 1e6).toFixed(1)}M`;
  } else if (value >= 1e3) {
    return `${(value / 1e3).toFixed(1)}K`;
  } else {
    return value.toString();
  }
}
