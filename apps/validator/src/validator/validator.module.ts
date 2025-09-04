import { Module } from '@nestjs/common';
import { ProposerService } from 'src/proposer.service';
import { ValidatorController } from './validator.controller';
import { ValidatorService } from './validator.service';

@Module({
  providers: [ProposerService, ValidatorService],
  controllers: [ValidatorController],
  exports: [],
})
export class ValidatorModule {}
