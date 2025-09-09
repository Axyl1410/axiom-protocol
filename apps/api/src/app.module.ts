import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TransferHistoryModule } from './transfer-history/transfer-history.module';

@Module({
  imports: [TransferHistoryModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
