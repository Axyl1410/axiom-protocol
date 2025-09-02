import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ProposerService } from './proposer.service';
import { ValidatorController } from './validator.controller';
import { ValidatorService } from './validator.service';

@Module({
  imports: [],
  controllers: [AppController, ValidatorController],
  providers: [AppService, ValidatorService, ProposerService],
})
export class AppModule {}
