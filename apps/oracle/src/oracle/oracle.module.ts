import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { OracleController } from './oracle.controller';
import { OracleService } from './oracle.service';

@Module({
  providers: [PrismaService, OracleService],
  controllers: [OracleController],
  exports: [OracleService],
})
export class OracleModule {}
