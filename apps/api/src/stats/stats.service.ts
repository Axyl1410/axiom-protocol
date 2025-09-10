import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma/prisma.service';
import {
  ChartDataPoint,
  ChartStatsResponse,
  TotalStatsResponse,
} from './dto/chart-stats.dto';
import {
  GetStatsDto,
  MonthlyStatsData,
  MonthlyStatsResponse,
} from './dto/monthly-stats.dto';

@Injectable()
export class StatsService {
  constructor(private prisma: PrismaService) {}

  async getMonthlyStats(dto: GetStatsDto): Promise<MonthlyStatsResponse> {
    const {
      year = new Date().getFullYear(),
      bridgeAddress,
      chainId,
      token,
    } = dto;

    // Create start and end dates for the year
    const startDate = new Date(year, 0, 1); // January 1st
    const endDate = new Date(year + 1, 0, 1); // January 1st of next year

    // Build where clause
    const whereClause = {
      timestamp: {
        gte: startDate,
        lt: endDate,
      },
      ...(bridgeAddress && { bridgeAddress }),
      ...(chainId && { chainId }),
      ...(token && { token }),
    };

    // Get all locked events for the year
    const lockedEvents = await this.prisma.lockedEvent.findMany({
      where: whereClause,
      select: {
        amount: true,
        timestamp: true,
      },
    });

    // Get all burn events for the year
    const burnEvents = await this.prisma.burnInitiatedEvent.findMany({
      where: whereClause,
      select: {
        amount: true,
        timestamp: true,
      },
    });

    // Initialize monthly data
    const monthNames = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ];

    const monthlyData: MonthlyStatsData[] = [];
    let totalLocked = BigInt(0);
    let totalBurned = BigInt(0);
    let totalLockedCount = 0;
    let totalBurnedCount = 0;

    // Process each month
    for (let month = 1; month <= 12; month++) {
      const monthStart = new Date(year, month - 1, 1);
      const monthEnd = new Date(year, month, 1);

      // Filter events for this month
      const monthLockedEvents = lockedEvents.filter(
        (event) => event.timestamp >= monthStart && event.timestamp < monthEnd,
      );
      const monthBurnEvents = burnEvents.filter(
        (event) => event.timestamp >= monthStart && event.timestamp < monthEnd,
      );

      // Calculate totals for this month
      const monthLockedTotal = monthLockedEvents.reduce(
        (sum, event) => sum + BigInt(event.amount),
        BigInt(0),
      );
      const monthBurnedTotal = monthBurnEvents.reduce(
        (sum, event) => sum + BigInt(event.amount),
        BigInt(0),
      );

      // Add to running totals
      totalLocked += monthLockedTotal;
      totalBurned += monthBurnedTotal;
      totalLockedCount += monthLockedEvents.length;
      totalBurnedCount += monthBurnEvents.length;

      monthlyData.push({
        month,
        monthName: monthNames[month - 1],
        totalLocked: monthLockedTotal.toString(),
        totalBurned: monthBurnedTotal.toString(),
        lockedCount: monthLockedEvents.length,
        burnedCount: monthBurnEvents.length,
      });
    }

    return {
      year,
      data: monthlyData,
      summary: {
        totalLocked: totalLocked.toString(),
        totalBurned: totalBurned.toString(),
        totalLockedCount,
        totalBurnedCount,
      },
    };
  }

  async getChartStats(dto: GetStatsDto): Promise<ChartStatsResponse> {
    const monthlyStats = await this.getMonthlyStats(dto);

    // Convert to chart data format with normalized amounts (divide by 10^18 for ETH/tokens)
    const chartData: ChartDataPoint[] = monthlyStats.data.map((monthData) => {
      // Convert from wei to ether (divide by 10^18) and then to number for charts
      const lockedEther = Number(BigInt(monthData.totalLocked)) / 1e18;
      const burnedEther = Number(BigInt(monthData.totalBurned)) / 1e18;

      return {
        month: monthData.monthName.substring(0, 3), // "Jan", "Feb", etc.
        locked: Math.round(lockedEther * 100) / 100, // Round to 2 decimal places
        burned: Math.round(burnedEther * 100) / 100,
        year: monthlyStats.year,
        monthNumber: monthData.month,
      };
    });

    // Calculate net locked
    const totalLockedBig = BigInt(monthlyStats.summary.totalLocked);
    const totalBurnedBig = BigInt(monthlyStats.summary.totalBurned);
    const netLockedBig = totalLockedBig - totalBurnedBig;

    const totalStats: TotalStatsResponse = {
      totalLocked: monthlyStats.summary.totalLocked,
      totalBurned: monthlyStats.summary.totalBurned,
      totalLockedCount: monthlyStats.summary.totalLockedCount,
      totalBurnedCount: monthlyStats.summary.totalBurnedCount,
      netLocked: netLockedBig.toString(),
    };

    return {
      chartData,
      totalStats,
    };
  }

  async getTotalStats(
    dto: Omit<GetStatsDto, 'year'>,
  ): Promise<TotalStatsResponse> {
    const { bridgeAddress, chainId, token } = dto;

    // Build where clause (no date filter for total stats)
    const whereClause = {
      ...(bridgeAddress && { bridgeAddress }),
      ...(chainId && { chainId }),
      ...(token && { token }),
    };

    // Get all locked and burn events
    const [lockedEvents, burnEvents] = await Promise.all([
      this.prisma.lockedEvent.findMany({
        where: whereClause,
        select: {
          amount: true,
        },
      }),
      this.prisma.burnInitiatedEvent.findMany({
        where: whereClause,
        select: {
          amount: true,
        },
      }),
    ]);

    // Calculate totals manually
    const totalLocked = lockedEvents.reduce(
      (sum, event) => sum + BigInt(event.amount),
      BigInt(0),
    );
    const totalBurned = burnEvents.reduce(
      (sum, event) => sum + BigInt(event.amount),
      BigInt(0),
    );
    const netLocked = totalLocked - totalBurned;

    return {
      totalLocked: totalLocked.toString(),
      totalBurned: totalBurned.toString(),
      totalLockedCount: lockedEvents.length,
      totalBurnedCount: burnEvents.length,
      netLocked: netLocked.toString(),
    };
  }
}
