import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  GetTransferHistoryDto,
  TransferHistoryResponse,
} from './dto/get-transfer-history.dto';
import { TransferHistoryService } from './transfer-history.service';

@Controller('transfer-history')
export class TransferHistoryController {
  constructor(
    private readonly transferHistoryService: TransferHistoryService,
  ) {}

  @Get(':address')
  async getTransferHistory(
    @Param('address') address: string,
    @Query('limit') limit?: string,
    @Query('skip') skip?: string,
    @Query('bridgeAddress') bridgeAddress?: string,
    @Query('chainId') chainId?: string,
    @Query('sortBy') sortBy?: 'timestamp' | 'blockNumber',
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
  ): Promise<TransferHistoryResponse> {
    const dto: GetTransferHistoryDto = {
      address,
      limit: limit ? parseInt(limit, 10) : 20,
      skip: skip ? parseInt(skip, 10) : 0,
      bridgeAddress,
      chainId: chainId ? parseInt(chainId, 10) : undefined,
      sortBy: sortBy || 'timestamp',
      sortOrder: sortOrder || 'desc',
    };

    return this.transferHistoryService.getTransferHistory(dto);
  }

  @Get(':address/combined')
  async getCombinedTransferHistory(
    @Param('address') address: string,
    @Query('limit') limit?: string,
    @Query('skip') skip?: string,
    @Query('bridgeAddress') bridgeAddress?: string,
    @Query('chainId') chainId?: string,
    @Query('sortBy') sortBy?: 'timestamp' | 'blockNumber',
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
  ): Promise<any[]> {
    const dto: GetTransferHistoryDto = {
      address,
      limit: limit ? parseInt(limit, 10) : 20,
      skip: skip ? parseInt(skip, 10) : 0,
      bridgeAddress,
      chainId: chainId ? parseInt(chainId, 10) : undefined,
      sortBy: sortBy || 'timestamp',
      sortOrder: sortOrder || 'desc',
    };

    return this.transferHistoryService.getCombinedTransferHistory(dto);
  }

  @Get(':address/locked')
  async getLockedEvents(
    @Param('address') address: string,
    @Query('limit') limit?: string,
    @Query('skip') skip?: string,
    @Query('bridgeAddress') bridgeAddress?: string,
    @Query('chainId') chainId?: string,
    @Query('sortBy') sortBy?: 'timestamp' | 'blockNumber',
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
  ) {
    const dto: GetTransferHistoryDto = {
      address,
      limit: limit ? parseInt(limit, 10) : 20,
      skip: skip ? parseInt(skip, 10) : 0,
      bridgeAddress,
      chainId: chainId ? parseInt(chainId, 10) : undefined,
      sortBy: sortBy || 'timestamp',
      sortOrder: sortOrder || 'desc',
    };

    const result = await this.transferHistoryService.getTransferHistory(dto);
    return {
      events: result.lockedEvents,
      total: result.total.locked,
      pagination: result.pagination,
    };
  }

  @Get(':address/burns')
  async getBurnEvents(
    @Param('address') address: string,
    @Query('limit') limit?: string,
    @Query('skip') skip?: string,
    @Query('bridgeAddress') bridgeAddress?: string,
    @Query('chainId') chainId?: string,
    @Query('sortBy') sortBy?: 'timestamp' | 'blockNumber',
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
  ) {
    const dto: GetTransferHistoryDto = {
      address,
      limit: limit ? parseInt(limit, 10) : 20,
      skip: skip ? parseInt(skip, 10) : 0,
      bridgeAddress,
      chainId: chainId ? parseInt(chainId, 10) : undefined,
      sortBy: sortBy || 'timestamp',
      sortOrder: sortOrder || 'desc',
    };

    const result = await this.transferHistoryService.getTransferHistory(dto);
    return {
      events: result.burnEvents,
      total: result.total.burned,
      pagination: result.pagination,
    };
  }
}
