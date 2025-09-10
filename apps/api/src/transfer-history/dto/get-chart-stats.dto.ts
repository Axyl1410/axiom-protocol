export interface TotalStatsResponse {
  totalLocked: string;
  totalBurned: string;
  totalLockedCount: number;
  totalBurnedCount: number;
  netLocked: string; // totalLocked - totalBurned
}

export interface ChartDataPoint {
  month: string;
  locked: number;
  burned: number;
  year: number;
  monthNumber: number;
}

export interface ChartStatsResponse {
  chartData: ChartDataPoint[];
  totalStats: TotalStatsResponse;
}
