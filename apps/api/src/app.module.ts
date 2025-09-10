import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { StatsModule } from './stats/stats.module';
import { TransferHistoryModule } from './transfer-history/transfer-history.module';

@Module({
  imports: [TransferHistoryModule, StatsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
