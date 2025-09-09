import { Module } from '@nestjs/common';
import { PrismaService } from '../database/prisma/prisma.service';
import { TransferHistoryController } from './transfer-history.controller';
import { TransferHistoryService } from './transfer-history.service';

@Module({
  controllers: [TransferHistoryController],
  providers: [TransferHistoryService, PrismaService],
  exports: [TransferHistoryService],
})
export class TransferHistoryModule {}
