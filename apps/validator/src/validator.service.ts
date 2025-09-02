/* eslint-disable @typescript-eslint/no-redundant-type-constituents */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ethers } from 'ethers';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BRIDGE_ABI, DecodedActionStruct } from './bridge.abi';

interface BridgeContract {
  threshold(): Promise<bigint>;
  approveAction(actionId: string): Promise<ethers.TransactionResponse>;
  executeAction(
    actionId: string,
    originalId: string,
  ): Promise<ethers.TransactionResponse>;
  actions(actionId: string): Promise<
    [
      bigint, // amount
      string, // token
      string, // to
      bigint, // sourceChainId
      bigint, // targetChainId
      bigint, // createdAt
      bigint, // approvals
      number, // actionType
      boolean, // executed
      boolean, // canceled
    ]
  >;
  interface: ethers.Interface;
  runner: ethers.Provider;
  target: string | ethers.AddressLike;
  on(event: string, listener: (...args: any[]) => void): void;
}

interface BridgeConfig {
  address: string;
  rpcUrl: string;
  privateKey: string; // signer key (demo)
  chainId?: number;
  lastBlock?: number; // incremental scan state
}

@Injectable()
export class ValidatorService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ValidatorService.name);
  private bridges: BridgeConfig[] = [];
  private providers: Record<string, ethers.JsonRpcProvider> = {};
  private contracts: Record<string, BridgeContract> = {};
  private wallets: Record<string, ethers.Wallet> = {};
  private loopHandle?: NodeJS.Timeout;
  private stop = false;
  private statePath = join(process.cwd(), 'validator-state.json');
  private originCache = new Map<string, string>(); // actionId -> originId
  private originCacheTTLms = Number(
    process.env.VAL_ORIGIN_CACHE_TTL_MS || 5 * 60_000,
  );
  private originCacheTime = new Map<string, number>();
  private oracleBase =
    process.env.ORACLE_BASE_URL || 'http://localhost:3000/oracle';
  private whitelistTokens: Set<string> = new Set(
    (process.env.VAL_WHITELIST_TOKENS || '')
      .split(',')
      .filter(Boolean)
      .map((x) => x.toLowerCase()),
  );

  async onModuleInit() {
    this.loadConfig();
    this.loadState();
    await this.initBridges();
    const intervalMs = Number(process.env.VALIDATOR_LOOP_MS || 5000);
    this.loopHandle = setInterval(() => {
      this.tick().catch((err) => this.logger.error('tick', err));
    }, intervalMs).unref();
  }

  onModuleDestroy() {
    this.stop = true;
    if (this.loopHandle) clearInterval(this.loopHandle);
  }

  private loadConfig() {
    // ENV: VAL_BRIDGE_ADDRESSES=0x..,0x.. VAL_RPC_URLS=...,.... VAL_PRIV_KEYS=key1,key2
    const addrs = (process.env.VAL_BRIDGE_ADDRESSES || '')
      .split(',')
      .filter(Boolean);
    const rpcs = (process.env.VAL_RPC_URLS || '').split(',').filter(Boolean);
    const keys = (process.env.VAL_PRIV_KEYS || '').split(',').filter(Boolean);
    for (let i = 0; i < addrs.length; i++) {
      if (!rpcs[i] || !keys[i]) continue;
      this.bridges.push({
        address: addrs[i].trim(),
        rpcUrl: rpcs[i].trim(),
        privateKey: keys[i].trim(),
      });
    }
    if (!this.bridges.length) {
      this.logger.warn(
        'No bridge configs provided. Set VAL_BRIDGE_ADDRESSES / VAL_RPC_URLS / VAL_PRIV_KEYS',
      );
    }
  }

  private loadState() {
    try {
      if (existsSync(this.statePath)) {
        const raw = readFileSync(this.statePath, 'utf8');
        const json = JSON.parse(raw) as {
          bridges?: Record<string, { lastBlock?: number }>;
        };
        if (json.bridges) {
          for (const b of this.bridges) {
            const key = b.address.toLowerCase();
            if (json.bridges[key]?.lastBlock)
              b.lastBlock = json.bridges[key].lastBlock;
          }
        }
      }
    } catch (e) {
      this.logger.warn(`state load failed: ${(e as Error).message}`);
    }
  }

  private persistState() {
    try {
      const bridges: Record<string, { lastBlock?: number }> = {};
      for (const b of this.bridges)
        bridges[b.address.toLowerCase()] = { lastBlock: b.lastBlock };
      writeFileSync(this.statePath, JSON.stringify({ bridges }, null, 2));
    } catch (e) {
      this.logger.warn(`state persist failed: ${(e as Error).message}`);
    }
  }

  private getProvider(rpc: string) {
    if (!this.providers[rpc])
      this.providers[rpc] = new ethers.JsonRpcProvider(rpc);
    return this.providers[rpc];
  }

  private async initBridges() {
    for (const cfg of this.bridges) {
      const provider = this.getProvider(cfg.rpcUrl);
      const wallet = new ethers.Wallet(cfg.privateKey, provider);
      this.wallets[cfg.address.toLowerCase()] = wallet;
      const c = new ethers.Contract(
        cfg.address,
        BRIDGE_ABI,
        wallet,
      ) as unknown as BridgeContract;
      this.contracts[cfg.address.toLowerCase()] = c;
      try {
        const net = await provider.getNetwork();
        cfg.chainId = Number(net.chainId);
      } catch {
        cfg.chainId = undefined;
      }
      // Optional: live log for proposed actions
      c.on(
        'ActionProposed',
        (
          actionId: string,
          actionType: number,
          token: string,
          to: string,
          amount: bigint,
        ) => {
          this.logger.log(
            `ActionProposed ${actionId} type=${actionType} token=${token} to=${to} amount=${amount}`,
          );
        },
      );
      c.on('ActionExecuted', (actionId: string) =>
        this.logger.log(`ActionExecuted ${actionId}`),
      );
      c.on('ActionCanceled', (actionId: string) =>
        this.logger.log(`ActionCanceled ${actionId}`),
      );
    }
  }

  private async tick() {
    if (this.stop) return;
    for (const cfg of this.bridges) {
      const addrKey = cfg.address.toLowerCase();
      const contract = this.contracts[addrKey];
      if (!contract) continue;
      try {
        await this.processRecentActions(contract);
      } catch (e) {
        this.logger.error(`processRecentActions error for ${cfg.address}`, e);
      }
    }
  }

  // Public wrapper to trigger one scan loop manually
  async scanOnce() {
    await this.tick();
    return { scanned: true };
  }

  // Public action fetch (first contract only) for demo
  async getAction(actionId: string) {
    const first = Object.values(this.contracts)[0];
    if (!first) return null;
    return this.loadAction(first, actionId);
  }

  private async processRecentActions(contract: BridgeContract) {
    // Incremental scan: continue from saved lastBlock+1 else use (latest-range)
    const provider = contract.runner;
    const latest = await provider.getBlockNumber();
    const range = Number(process.env.VAL_SCAN_RANGE_BLOCKS || 2000);
    const bridgeAddr = String(contract.target).toLowerCase();
    const cfg = this.bridges.find(
      (b) => b.address.toLowerCase() === bridgeAddr,
    );
    let fromBlock: number;
    if (cfg?.lastBlock !== undefined) {
      fromBlock = cfg.lastBlock + 1;
    } else {
      fromBlock = latest - range > 0 ? latest - range : 0;
    }
    if (fromBlock > latest) return;
    const iface = new ethers.Interface(BRIDGE_ABI);
    const topic = iface.getEvent('ActionProposed')?.topicHash;
    if (!topic) return;
    const logs = await provider.getLogs({
      address: contract.target as string,
      fromBlock,
      toBlock: latest,
      topics: [topic],
    });
    // Collect batch of actionIds to later batch-fetch origins from oracle
    const pendingIds: string[] = [];
    for (const log of logs) {
      try {
        const parsed = iface.parseLog(log);
        if (!parsed) continue;
        // Event ActionProposed(bytes32 actionId,uint8 actionType,address token,address to,uint256 amount)
        const [actionIdValue] = parsed.args as unknown as [
          string,
          number | bigint, // actionType (ignored here)
          string, // token
          string, // to
          bigint, // amount
        ];
        const actionId = String(actionIdValue);
        pendingIds.push(actionId);
      } catch (e) {
        this.logger.debug(`parse log failed: ${(e as Error).message}`);
      }
    }
    // Batch resolve origins before handling actions
    await this.batchResolveOrigins(pendingIds);
    for (const id of pendingIds) {
      await this.handleAction(contract, id, 0); // actionType not needed now
    }
    if (cfg) cfg.lastBlock = latest;
    this.persistState();
  }

  private async loadAction(
    contract: BridgeContract,
    actionId: string,
  ): Promise<DecodedActionStruct | null> {
    try {
      const data = await contract.actions(actionId);
      return {
        amount: data[0],
        token: data[1],
        to: data[2],
        sourceChainId: Number(data[3]),
        targetChainId: Number(data[4]),
        createdAt: Number(data[5]),
        approvals: Number(data[6]),
        actionType: Number(data[7]),
        executed: data[8],
        canceled: data[9],
      };
    } catch {
      return null;
    }
  }

  private async handleAction(
    contract: BridgeContract,
    actionId: string,
    actionType: number, // eslint-disable-line @typescript-eslint/no-unused-vars
  ) {
    const act = await this.loadAction(contract, actionId);
    if (!act) return;
    if (act.executed || act.canceled) return;
    if (
      this.whitelistTokens.size &&
      !this.whitelistTokens.has(act.token.toLowerCase())
    ) {
      this.logger.debug(
        `skip action ${actionId} token not whitelisted ${act.token}`,
      );
      return;
    }
    // single-signer threshold = 1 scenario: approve then execute after timelock
    // Fetch threshold (cached optional)
    let threshold = 1n;
    try {
      threshold = await contract.threshold();
    } catch (e) {
      this.logger.debug(`threshold read failed: ${(e as Error).message}`);
    }
    if (act.approvals < Number(threshold)) {
      // approve
      try {
        const tx = await contract.approveAction(actionId);
        this.logger.log(`approveAction sent ${actionId} tx=${tx.hash}`);
        await tx.wait();
      } catch (e) {
        this.logger.warn(`approveAction failed ${actionId}: ${e.message}`);
        return; // wait next loop
      }
    }
    // Timelock check
    let timelock = 0n;
    try {
      timelock = (await (contract as any).timelockSeconds?.()) as bigint;
    } catch (e) {
      // ignore
    }
    const nowSec = Math.floor(Date.now() / 1000);
    if (nowSec < act.createdAt + Number(timelock)) {
      this.logger.debug(`action ${actionId} timelock not passed`);
      return;
    }
    // Resolve originalId from cache (fetched batch earlier)
    const originalId = this.getCachedOrigin(actionId);
    if (!originalId) {
      this.logger.debug(`originalId unresolved for ${actionId}, skip execute`);
      return; // wait for oracle to link
    }
    try {
      const tx2 = await contract.executeAction(actionId, originalId);
      this.logger.log(`executeAction sent ${actionId} tx=${tx2.hash}`);
      await tx2.wait();
    } catch {
      this.logger.debug(`executeAction skip ${actionId}`);
    }
  }

  // -------- Origin Resolution & Caching --------
  private getCachedOrigin(actionId: string) {
    const id = actionId.toLowerCase();
    const ts = this.originCacheTime.get(id);
    if (ts && Date.now() - ts < this.originCacheTTLms) {
      return this.originCache.get(id) || null;
    }
    return null;
  }

  private setCachedOrigin(actionId: string, originId: string | null) {
    const id = actionId.toLowerCase();
    if (originId) {
      this.originCache.set(id, originId.toLowerCase());
      this.originCacheTime.set(id, Date.now());
    }
  }

  private async batchResolveOrigins(actionIds: string[]) {
    const unique = Array.from(new Set(actionIds.map((x) => x.toLowerCase())));
    const unresolved = unique.filter((id) => !this.getCachedOrigin(id));
    if (!unresolved.length) return;
    // Simple batch: issue parallel fetches (bounded)
    const concurrency = Number(process.env.VAL_ORIGIN_FETCH_CONCURRENCY || 5);
    const queue = [...unresolved];
    const workers: Promise<void>[] = [];
    for (let i = 0; i < concurrency; i++) {
      workers.push(
        (async () => {
          while (queue.length) {
            const id = queue.shift();
            if (!id) break;
            try {
              const resp = await fetch(`${this.oracleBase}/actions/${id}/full`);
              if (resp.ok) {
                const json: any = await resp.json();
                const origin = json?.origin;
                const originIdRaw =
                  origin?.depositId ||
                  origin?.burnId ||
                  json?.action?.originId ||
                  null;
                if (originIdRaw && typeof originIdRaw === 'string') {
                  this.setCachedOrigin(id, originIdRaw);
                }
              }
            } catch (e) {
              this.logger.debug(
                `origin fetch failed ${id}: ${(e as Error).message}`,
              );
            }
          }
        })(),
      );
    }
    await Promise.all(workers);
  }

  // Expose simple health info
  health() {
    return {
      bridges: this.bridges.map((b) => ({
        address: b.address,
        rpcUrl: b.rpcUrl,
        chainId: b.chainId,
      })),
      running: !this.stop,
    };
  }
}
