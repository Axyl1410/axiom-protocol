import { SVGProps } from "react";

export type IconSvgProps = SVGProps<SVGSVGElement> & {
  size?: number;
};

export interface Token {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  icon: string;
  price?: number; // USD price for mock calculations
}

export interface SwapPair {
  from: Token;
  to: Token;
  rate: number; // Exchange rate from 'from' to 'to'
  liquidity: number; // Available liquidity
  fee: number; // Trading fee percentage
}

export interface SwapQuote {
  fromAmount: string;
  toAmount: string;
  rate: number;
  priceImpact: number;
  fee: number;
  minimumReceived: string;
  slippage: number;
}

export interface LiquidityPool {
  tokenA: Token;
  tokenB: Token;
  reserveA: number;
  reserveB: number;
  totalLiquidity: number;
  fee: number;
}
