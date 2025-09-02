/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ethers } from 'ethers';
import { BRIDGE_ABI } from './bridge.abi';

interface BridgeSideConfig {
  address: string;
  rpcUrl: string;
  chainId?: number;
  isSource: boolean; // this deployment represents source side for original token
}

@Injectable()
export class ProposerService implements OnModuleInit {
  private readonly logger = new Logger(ProposerService.name);
  private enabled = process.env.VAL_PROPOSER_ENABLED === '1';
  private bridges: BridgeSideConfig[] = [];
  private providers: Record<string, ethers.JsonRpcProvider> = {};
  private contracts: Record<string, ethers.Contract> = {};
  private wallet?: ethers.Wallet;
  private lastBlocks: Record<string, number> = {};
  private scanInterval?: NodeJS.Timeout;
  private counterpartMap: Record<string, string> = {}; // source->target (lowercased)

  async onModuleInit() {
    if (!this.enabled) return;
    this.loadConfig();
    if (!this.bridges.length || !this.wallet) {
      this.logger.warn('Proposer enabled but missing bridges or wallet.');
      return;
    }
    await this.initContracts();
    const every = Number(process.env.VAL_PROPOSER_LOOP_MS || 7000);
    this.scanInterval = setInterval(() => {
      this.tick().catch((e) => this.logger.error('proposer tick', e));
    }, every).unref();
  }

  private loadConfig() {
    const addrs = (process.env.VAL_PROPOSER_BRIDGES || '')
      .split(',')
      .filter(Boolean);
    const rpcs = (process.env.VAL_PROPOSER_RPCS || '')
      .split(',')
      .filter(Boolean);
    const flags = (process.env.VAL_PROPOSER_IS_SOURCE || '')
      .split(',')
      .map((v) => v === '1');
    const pk = process.env.VAL_PROPOSER_PRIVATE_KEY;
    const mapRaw = process.env.VAL_PROPOSER_TARGET_MAP || '';
    for (const pair of mapRaw.split(';').filter(Boolean)) {
      const [a, b] = pair.split(':');
      if (a && b) this.counterpartMap[a.toLowerCase()] = b.toLowerCase();
    }
    if (pk && rpcs[0]) {
      this.wallet = new ethers.Wallet(pk, new ethers.JsonRpcProvider(rpcs[0]));
    }
    for (let i = 0; i < addrs.length; i++) {
      if (!rpcs[i]) continue;
      this.bridges.push({
        address: addrs[i].trim(),
        rpcUrl: rpcs[i].trim(),
        isSource: flags[i] || false,
      });
    }
  }

  private provider(rpc: string) {
    if (!this.providers[rpc])
      this.providers[rpc] = new ethers.JsonRpcProvider(rpc);
    return this.providers[rpc];
  }

  private async initContracts() {
    for (const b of this.bridges) {
      const p = this.provider(b.rpcUrl);
      if (!b.chainId) {
        try {
          const net = await p.getNetwork();
          b.chainId = Number(net.chainId);
          // eslint-disable-next-line no-empty
        } catch {}
      }
      this.contracts[b.address.toLowerCase()] = new ethers.Contract(
        b.address,
        BRIDGE_ABI,
        this.wallet ?? p,
      );
    }
  }

  async tick() {
    if (!this.enabled) return;
    const range = Number(process.env.VAL_PROPOSER_SCAN_RANGE || 2000);
    for (const b of this.bridges) {
      await this.scanBridge(b, range).catch((e) =>
        this.logger.error(`scanBridge ${b.address}`, e),
      );
    }
  }

  private async scanBridge(b: BridgeSideConfig, range: number) {
    const provider = this.provider(b.rpcUrl);
    const latest = await provider.getBlockNumber();
    let fromBlock = this.lastBlocks[b.address.toLowerCase()];
    if (fromBlock === undefined) {
      fromBlock = latest - range > 0 ? latest - range : 0;
    } else {
      fromBlock = fromBlock + 1;
    }
    if (fromBlock > latest) return;
    const iface = new ethers.Interface(BRIDGE_ABI);
    const events: Array<{ ev: string; type: 'LOCKED' | 'BURN' }> = [
      { ev: 'Locked', type: 'LOCKED' },
      { ev: 'BurnInitiated', type: 'BURN' },
    ];
    for (const meta of events) {
      const frag = iface.getEvent(meta.ev);
      if (!frag) continue;
      const topic = frag.topicHash;
      const logs = await provider.getLogs({
        address: b.address,
        fromBlock,
        toBlock: latest,
        topics: [topic],
      });
      for (const log of logs) {
        try {
          const parsed = iface.parseLog(log);
          if (!parsed) continue;
          if (meta.type === 'LOCKED') {
            // proposeMint must run on target chain (isSource=false). Skip if this deployment marks itself source.
            if (b.isSource) continue;
            await this.tryProposeMint(parsed.args as any[]);
          } else if (meta.type === 'BURN') {
            // proposeRelease runs on source chain (isSource=true). Skip if this is target
            if (!b.isSource) continue;
            await this.tryProposeRelease(parsed.args as any[]);
          }
        } catch (e) {
          this.logger.debug(`proposer parse fail ${(e as Error).message}`);
        }
      }
    }
    this.lastBlocks[b.address.toLowerCase()] = latest;
  }

  private async tryProposeMint(args: any[]) {
    const [depositId, token, , to, amount, sourceChainId, targetChainId] = args;
    const targetBridge = this.findBridgeByChainId(Number(targetChainId));
    if (!targetBridge) return;
    const c = this.contracts[targetBridge.address.toLowerCase()];
    if (!c) return;
    const actionId = ethers.keccak256(
      ethers.solidityPacked(
        ['bytes32', 'uint8', 'bytes32'],
        [ethers.id('ACTION'), 0, depositId],
      ),
    );
    try {
      const act = await c.actions(actionId);
      if (act && Number(act[5]) !== 0) return;
      // eslint-disable-next-line no-empty
    } catch {}
    try {
      const tx = await (c as any).proposeMint(
        depositId,
        token,
        to,
        amount,
        Number(sourceChainId),
        Number(targetChainId),
      );
      this.logger.log(`proposeMint ${actionId} tx=${tx.hash}`);
    } catch (e) {
      this.logger.debug(`proposeMint fail ${(e as Error).message}`);
    }
  }

  private async tryProposeRelease(args: any[]) {
    const [burnId, wrappedToken, , to, amount, sourceChainId, targetChainId] =
      args;
    const sourceBridge = this.findBridgeByChainId(Number(sourceChainId));
    if (!sourceBridge) return;
    const c = this.contracts[sourceBridge.address.toLowerCase()];
    if (!c) return;
    const actionId = ethers.keccak256(
      ethers.solidityPacked(
        ['bytes32', 'uint8', 'bytes32'],
        [ethers.id('ACTION'), 1, burnId],
      ),
    );
    try {
      const act = await c.actions(actionId);
      if (act && Number(act[5]) !== 0) return;
      // eslint-disable-next-line no-empty
    } catch {}
    try {
      const tx = await (c as any).proposeRelease(
        burnId,
        wrappedToken,
        to,
        amount,
        Number(sourceChainId),
        Number(targetChainId),
      );
      this.logger.log(`proposeRelease ${actionId} tx=${tx.hash}`);
    } catch (e) {
      this.logger.debug(`proposeRelease fail ${(e as Error).message}`);
    }
  }

  private findBridgeByChainId(chainId: number) {
    return this.bridges.find((b) => b.chainId === chainId);
  }
}
