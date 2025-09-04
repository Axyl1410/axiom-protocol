import { Controller, Get, Param, Post } from '@nestjs/common';
import { ProposerService } from '../proposer.service';
import { ValidatorService } from './validator.service';

@Controller('validator')
export class ValidatorController {
  constructor(
    private readonly validator: ValidatorService,
    private readonly proposer: ProposerService,
  ) {}

  @Get('health')
  health() {
    return this.validator.health();
  }

  @Post('scan')
  async scan() {
    return this.validator.scanOnce();
  }

  @Post('proposer/scan')
  async proposerScan() {
    await this.proposer.tick();
    return { proposer: 'tick-done' };
  }

  @Get('actions/:id')
  async action(@Param('id') id: string) {
    const act = await this.validator.getAction(id);
    if (!act) return { error: 'not-found' };
    return act;
  }

  @Get('debug/:actionId')
  async debug(@Param('actionId') actionId: string) {
    return this.validator.debugAction(actionId);
  }
}
