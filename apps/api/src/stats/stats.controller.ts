import { Controller, Get, Query } from '@nestjs/common';
import { ChartStatsResponse, TotalStatsResponse } from './dto/chart-stats.dto';
import { GetStatsDto, MonthlyStatsResponse } from './dto/monthly-stats.dto';
import { StatsService } from './stats.service';

@Controller('stats')
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Get('monthly')
  async getMonthlyStats(
    @Query('year') year?: string,
    @Query('bridgeAddress') bridgeAddress?: string,
    @Query('chainId') chainId?: string,
    @Query('token') token?: string,
  ): Promise<MonthlyStatsResponse> {
    const dto: GetStatsDto = {
      year: year ? parseInt(year, 10) : undefined,
      bridgeAddress,
      chainId: chainId ? parseInt(chainId, 10) : undefined,
      token,
    };

    return this.statsService.getMonthlyStats(dto);
  }

  @Get('chart')
  async getChartStats(
    @Query('year') year?: string,
    @Query('bridgeAddress') bridgeAddress?: string,
    @Query('chainId') chainId?: string,
    @Query('token') token?: string,
  ): Promise<ChartStatsResponse> {
    const dto: GetStatsDto = {
      year: year ? parseInt(year, 10) : undefined,
      bridgeAddress,
      chainId: chainId ? parseInt(chainId, 10) : undefined,
      token,
    };

    return this.statsService.getChartStats(dto);
  }

  @Get('total')
  async getTotalStats(
    @Query('bridgeAddress') bridgeAddress?: string,
    @Query('chainId') chainId?: string,
    @Query('token') token?: string,
  ): Promise<TotalStatsResponse> {
    const dto = {
      bridgeAddress,
      chainId: chainId ? parseInt(chainId, 10) : undefined,
      token,
    };

    return this.statsService.getTotalStats(dto);
  }
}
