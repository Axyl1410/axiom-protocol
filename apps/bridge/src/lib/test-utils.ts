import { formatUnits, parseUnits } from "viem";

// Test function to validate parseUnits behavior
export function testParseUnits() {
  // Test ETH (18 decimals)
  const ethAmount = "10";
  const ethDecimals = 18;
  const ethBigInt = parseUnits(ethAmount, ethDecimals);
  const ethExpected = "10000000000000000000";
  const ethMatch = ethBigInt.toString() === ethExpected;

  // Test USDC (6 decimals)
  const usdcAmount = "10";
  const usdcDecimals = 6;
  const usdcBigInt = parseUnits(usdcAmount, usdcDecimals);
  const usdcExpected = "10000000";
  const usdcMatch = usdcBigInt.toString() === usdcExpected;

  // Test conversion back
  const ethFormatted = formatUnits(ethBigInt, ethDecimals);
  const usdcFormatted = formatUnits(usdcBigInt, usdcDecimals);

  // Test edge cases
  const decimalAmount = "10.5";
  const ethDecimalBigInt = parseUnits(decimalAmount, ethDecimals);
  const ethDecimalExpected = "10500000000000000000";

  const smallAmount = "0.1";
  const ethSmallBigInt = parseUnits(smallAmount, ethDecimals);
  const ethSmallExpected = "100000000000000000";

  return {
    eth: {
      input: ethAmount,
      output: ethBigInt.toString(),
      expected: ethExpected,
      match: ethMatch,
      formatted: ethFormatted,
    },
    usdc: {
      input: usdcAmount,
      output: usdcBigInt.toString(),
      expected: usdcExpected,
      match: usdcMatch,
      formatted: usdcFormatted,
    },
    decimal: {
      input: decimalAmount,
      output: ethDecimalBigInt.toString(),
      expected: ethDecimalExpected,
      match: ethDecimalBigInt.toString() === ethDecimalExpected,
    },
    small: {
      input: smallAmount,
      output: ethSmallBigInt.toString(),
      expected: ethSmallExpected,
      match: ethSmallBigInt.toString() === ethSmallExpected,
    },
  };
}

// Test token configuration
export const testTokens = {
  ETH: {
    address: "0x0000000000000000000000000000000000000000",
    symbol: "ETH",
    name: "Ethereum",
    decimals: 18,
    icon: "🔷",
  },
  USDC: {
    address: "0xe7f1725e7734ce288f8367e1bb143e90bb3f0512",
    symbol: "USDC",
    name: "USD Coin",
    decimals: 6,
    icon: "💵",
  },
};
