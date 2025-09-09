import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma/prisma.service';
import {
  BurnEventResponse,
  GetTransferHistoryDto,
  LockedEventResponse,
  TransferHistoryResponse,
} from './dto/get-transfer-history.dto';

@Injectable()
export class TransferHistoryService {
  constructor(private prisma: PrismaService) {}

  async getTransferHistory(
    dto: GetTransferHistoryDto,
  ): Promise<TransferHistoryResponse> {
    const {
      address,
      limit = 20,
      skip = 0,
      bridgeAddress,
      chainId,
      sortBy = 'timestamp',
      sortOrder = 'desc',
    } = dto;

    // Build where clause for both locked and burn events
    const whereClause = {
      OR: [{ from: address }, { to: address }],
      ...(bridgeAddress && { bridgeAddress }),
      ...(chainId && { chainId }),
    };

    const orderByClause = {
      [sortBy]: sortOrder,
    };

    // Get locked events
    const [lockedEvents, lockedCount] = await Promise.all([
      this.prisma.lockedEvent.findMany({
        where: whereClause,
        orderBy: orderByClause,
        take: limit,
        skip,
      }),
      this.prisma.lockedEvent.count({
        where: whereClause,
      }),
    ]);

    // Get burn events
    const [burnEvents, burnCount] = await Promise.all([
      this.prisma.burnInitiatedEvent.findMany({
        where: whereClause,
        orderBy: orderByClause,
        take: limit,
        skip,
      }),
      this.prisma.burnInitiatedEvent.count({
        where: whereClause,
      }),
    ]);

    // Transform to response format
    const lockedEventResponses: LockedEventResponse[] = lockedEvents.map(
      (event) => ({
        ...event,
        type: 'LOCK' as const,
      }),
    );

    const burnEventResponses: BurnEventResponse[] = burnEvents.map((event) => ({
      ...event,
      type: 'BURN' as const,
    }));

    return {
      lockedEvents: lockedEventResponses,
      burnEvents: burnEventResponses,
      total: {
        locked: lockedCount,
        burned: burnCount,
      },
      pagination: {
        limit,
        skip,
        hasMore: Math.max(lockedCount, burnCount) > skip + limit,
      },
    };
  }

  async getTransferHistoryByAddress(
    address: string,
    options?: Partial<GetTransferHistoryDto>,
  ): Promise<TransferHistoryResponse> {
    return this.getTransferHistory({
      address,
      ...options,
    });
  }

  async getCombinedTransferHistory(dto: GetTransferHistoryDto): Promise<any[]> {
    const {
      address,
      limit = 20,
      skip = 0,
      bridgeAddress,
      chainId,
      sortBy = 'timestamp',
      sortOrder = 'desc',
    } = dto;

    const whereClause = {
      OR: [{ from: address }, { to: address }],
      ...(bridgeAddress && { bridgeAddress }),
      ...(chainId && { chainId }),
    };

    const orderByClause = {
      [sortBy]: sortOrder,
    };

    // Get both types of events
    const [lockedEvents, burnEvents] = await Promise.all([
      this.prisma.lockedEvent.findMany({
        where: whereClause,
        orderBy: orderByClause,
      }),
      this.prisma.burnInitiatedEvent.findMany({
        where: whereClause,
        orderBy: orderByClause,
      }),
    ]);

    // Combine and sort by timestamp
    const combinedEvents = [
      ...lockedEvents.map((event) => ({ ...event, type: 'LOCK' })),
      ...burnEvents.map((event) => ({ ...event, type: 'BURN' })),
    ].sort((a, b) => {
      const aTime =
        sortBy === 'timestamp' ? a.timestamp.getTime() : a.blockNumber || 0;
      const bTime =
        sortBy === 'timestamp' ? b.timestamp.getTime() : b.blockNumber || 0;
      return sortOrder === 'desc' ? bTime - aTime : aTime - bTime;
    });

    // Apply pagination to combined results
    return combinedEvents.slice(skip, skip + limit);
  }
}
