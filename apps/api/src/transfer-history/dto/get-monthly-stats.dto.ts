export class GetMonthlyStatsDto {
  year?: number;
  bridgeAddress?: string;
  chainId?: number;
  token?: string;
}

export interface MonthlyStatsData {
  month: number; // 1-12
  monthName: string;
  totalLocked: string;
  totalBurned: string;
  lockedCount: number;
  burnedCount: number;
}

export interface MonthlyStatsResponse {
  year: number;
  data: MonthlyStatsData[];
  summary: {
    totalLocked: string;
    totalBurned: string;
    totalLockedCount: number;
    totalBurnedCount: number;
  };
}
