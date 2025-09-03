import { Controller, Get, Param, Query } from '@nestjs/common';
import { OracleService } from './oracle.service';

@Controller('oracle')
export class OracleController {
  constructor(private readonly oracle: OracleService) {}

  @Get('pending-actions')
  pending(@Query('limit') limit?: string) {
    return this.oracle.pendingActions(limit ? Number(limit) : 50);
  }

  @Get('pending-actions/paged')
  pendingPaged(@Query('skip') skip?: string, @Query('take') take?: string) {
    return this.oracle.pendingActionsPaged(
      skip ? Number(skip) : 0,
      take ? Number(take) : 50,
    );
  }

  @Get('health')
  health() {
    return this.oracle.health();
  }

  @Get('actions/:id')
  action(@Param('id') id: string) {
    return this.oracle.getAction(id);
  }

  @Get('actions/:id/full')
  actionFull(@Param('id') id: string) {
    return this.oracle.getFullAction(id);
  }

  @Get('actions/:id/approvals')
  approvals(@Param('id') id: string) {
    return this.oracle.getApprovals(id);
  }

  @Get('deposits/:id')
  deposit(@Param('id') id: string) {
    return this.oracle.getDeposit(id);
  }

  @Get('burns/:id')
  burn(@Param('id') id: string) {
    return this.oracle.getBurn(id);
  }

  @Get('stats')
  stats() {
    return this.oracle.stats();
  }

  @Get('signers/latest')
  async latestSigners() {
    return await this.oracle
      .stats()
      .then((s: { currentSigners: string[]; threshold: number }) => ({
        signers: s.currentSigners,
        threshold: s.threshold,
      }));
  }

  // Resolve wrapped <-> original token mapping from persisted events
  // Usage:
  // - GET /oracle/token-mapping?wrapped=0x..&bridge=0x..&chainId=...
  // - GET /oracle/token-mapping?original=0x..&bridge=0x..&chainId=...
  @Get('token-mapping')
  async tokenMapping(
    @Query('bridge') bridge?: string,
    @Query('chainId') chainId?: string,
    @Query('wrapped') wrapped?: string,
    @Query('original') original?: string,
  ) {
    return this.oracle.resolveTokenMapping({
      bridgeAddress: bridge,
      chainId: chainId ? Number(chainId) : undefined,
      wrapped,
      original,
    });
  }

  @Get('debug/action-id/:type/:originId')
  async debugActionId(
    @Param('type') type: string,
    @Param('originId') originId: string,
  ) {
    return this.oracle.debugComputeActionId(Number(type), originId);
  }
}
