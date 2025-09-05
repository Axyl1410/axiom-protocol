/* eslint-disable @typescript-eslint/no-base-to-string */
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
import { ethers, isAddress } from 'ethers';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BRIDGE_ABI, DecodedActionStruct } from '../bridge.abi';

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
      bigint, // sourceChainId
      bigint, // targetChainId
      bigint, // createdAt
      string, // token
      string, // to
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
  // Cache executed / canceled to suppress duplicate execute attempts across scans
  private executedCache = new Set<string>();
  private canceledCache = new Set<string>();
  // Track last execution attempt to optionally backoff
  private lastExecAttempt: Record<string, number> = {};
  private execBackoffMs = Number(process.env.VAL_EXEC_BACKOFF_MS || 1500);
  // Track pending (seen) actions so we can revisit them even if no new logs appear
  // actionId (lowercase) -> bridge address (lowercase)
  private pendingActions: Record<string, string> = {};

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
      const raw = addrs[i].trim();
      if (!rpcs[i] || !keys[i]) continue;
      if (!isAddress(raw)) {
        this.logger.error(
          `Validator bridge address index ${i} invalid (expect 0x + 40 hex). ENS / names not supported; skipping.`,
        );
        continue;
      }
      // ✅ FIX: Validate private key exists and has proper format
      const privateKey = keys[i].trim();
      if (!privateKey || privateKey.length < 64) {
        throw new Error(`Invalid private key for bridge ${raw} at index ${i}`);
      }
      this.bridges.push({
        address: raw,
        rpcUrl: rpcs[i].trim(),
        privateKey,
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
      c.on('ActionExecuted', (actionId: string) => {
        const id = actionId.toLowerCase();
        this.executedCache.add(id);
        this.logger.log(`ActionExecuted ${actionId}`);
      });
      c.on('ActionCanceled', (actionId: string) => {
        const id = actionId.toLowerCase();
        this.canceledCache.add(id);
        this.logger.log(`ActionCanceled ${actionId}`);
      });
    }
  }

  private async tick() {
    if (this.stop) return;
    // First, revisit already tracked pending actions
    const snapshot = Object.entries(this.pendingActions);
    for (const [actionId, bridgeAddr] of snapshot) {
      const contract = this.contracts[bridgeAddr];
      if (!contract) continue;
      try {
        await this.handleAction(contract, actionId, 0);
      } catch (e) {
        this.logger.debug(
          `revisit pending failed ${actionId} ${(e as Error).message}`,
        );
      }
    }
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
    // In ethers v6, contract.runner can be a Signer (Wallet) which does NOT expose getBlockNumber directly.
    // Extract underlying provider if runner is a signer; fallback to runner if already a provider.
    const runner: any = contract.runner as any;
    const provider = runner?.provider ? runner.provider : runner;
    if (!provider || typeof provider.getBlockNumber !== 'function') {
      this.logger.error(
        'processRecentActions: invalid provider (missing getBlockNumber)',
      );
      return;
    }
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
        const parsed = iface.parseLog({
          topics: log.topics as string[],
          data: log.data as string,
        });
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
        // Track action for future revisits
        this.pendingActions[actionId.toLowerCase()] = bridgeAddr;
      } catch (e) {
        this.logger.debug(`parse log failed: ${(e as Error).message}`);
      }
    }
    // Batch resolve origins before handling actions
    await this.batchResolveOrigins(pendingIds);

    // Add small delay for new actions to allow Oracle to process events first
    const processDelayMs = Number(process.env.VAL_PROCESS_DELAY_MS || 2000);
    if (pendingIds.length > 0) {
      this.logger.debug(
        `Found ${pendingIds.length} new actions, waiting ${processDelayMs}ms for Oracle sync`,
      );
      await new Promise((resolve) => setTimeout(resolve, processDelayMs));
    }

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
        sourceChainId: Number(data[1]),
        targetChainId: Number(data[2]),
        createdAt: Number(data[3]),
        token: data[4],
        to: data[5],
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
    actionType: number,
  ) {
    let act = await this.loadAction(contract, actionId);
    if (!act) {
      this.logger.debug(
        `Action ${actionId} not found on bridge ${String(contract.target)}`,
      );
      return;
    }

    // CRITICAL: Verify we're executing on the correct bridge
    // MINT actions should execute on target chain, RELEASE on source chain
    const currentChain = this.bridges.find(
      (b) => b.address.toLowerCase() === String(contract.target).toLowerCase(),
    )?.chainId;

    if (act.actionType === 0) {
      // MINT
      if (currentChain !== act.targetChainId) {
        this.logger.warn(
          `MINT action ${actionId} should execute on target chain ${act.targetChainId}, but we're on ${currentChain}. Skipping.`,
        );
        return;
      }
    } else if (act.actionType === 1) {
      // RELEASE
      if (currentChain !== act.sourceChainId) {
        this.logger.warn(
          `RELEASE action ${actionId} should execute on source chain ${act.sourceChainId}, but we're on ${currentChain}. Skipping.`,
        );
        return;
      }
    }
    const idLc = actionId.toLowerCase();
    if (act.executed) {
      this.executedCache.add(idLc);
      delete this.pendingActions[idLc];
      return;
    }
    if (act.canceled) {
      this.canceledCache.add(idLc);
      delete this.pendingActions[idLc];
      return;
    }
    if (this.executedCache.has(idLc) || this.canceledCache.has(idLc)) return;
    if (
      this.whitelistTokens.size &&
      !this.whitelistTokens.has(act.token.toLowerCase())
    ) {
      this.logger.debug(
        `skip action ${actionId} token not whitelisted ${act.token}`,
      );
      return;
    }
    // Read threshold
    let threshold = 1n;
    try {
      threshold = await contract.threshold();
    } catch (e) {
      this.logger.debug(`threshold read failed: ${(e as Error).message}`);
    }
    // Approve if needed
    if (act.approvals < Number(threshold)) {
      try {
        const tx = await contract.approveAction(actionId);
        this.logger.log(`approveAction sent ${actionId} tx=${tx.hash}`);
        await tx.wait();
      } catch (e: any) {
        this.logger.warn(
          `approveAction failed ${actionId}: ${e?.shortMessage || e?.message || e}`,
        );
        return;
      }
      // Reload action after approval (may already be auto-approved or executed by another validator)
      act = await this.loadAction(contract, actionId);
      if (!act) return;
      if (act.executed) {
        this.executedCache.add(idLc);
        delete this.pendingActions[idLc];
        return;
      }
      if (act.approvals < Number(threshold)) {
        this.logger.debug(
          `waiting approvals ${actionId} ${act.approvals}/${threshold}`,
        );
        return;
      }
    }
    // Optional: force execute immediately after threshold (dev / test) ignoring timelock
    const forceExecuteAfterApproval =
      process.env.VAL_FORCE_EXECUTE_AFTER_APPROVAL === '1';
    // Timelock fetch
    let timelock = 0n;
    try {
      timelock = (await (contract as any).timelockSeconds?.()) as bigint;
    } catch (e) {
      // ignore timelock fetch
    }
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      !forceExecuteAfterApproval &&
      nowSec < act.createdAt + Number(timelock)
    ) {
      this.logger.debug(
        `action ${actionId} timelock not passed (createdAt=${act.createdAt} timelock=${timelock} now=${nowSec} remaining=${
          act.createdAt + Number(timelock) - nowSec
        }s)`,
      );
      return;
    } else if (
      forceExecuteAfterApproval &&
      nowSec < act.createdAt + Number(timelock)
    ) {
      this.logger.debug(
        `action ${actionId} timelock overridden (force execute enabled). Proceeding early.`,
      );
    }
    // Backoff between execution attempts (avoid spamming if revert Executed race)
    const last = this.lastExecAttempt[idLc] || 0;
    if (Date.now() - last < this.execBackoffMs) return;

    // Resolve origin with improved retry and fallback
    let originalId = this.getCachedOrigin(actionId);
    if (!originalId) {
      // Enhanced fallback: try multiple approaches
      originalId = await this.resolveOriginWithRetry(actionId, 3);
    }

    if (!originalId) {
      // Final fallback: defer execution and retry later
      this.logger.debug(
        `originalId unresolved for ${actionId}, will retry next cycle`,
      );
      // Keep action in pending for retry in next cycle
      const bridgeAddr = String(contract.target);
      this.pendingActions[idLc] = bridgeAddr.toLowerCase();
      return;
    }

    // Validate and normalize actionId format (should be 32 bytes hex string)
    const normalizedActionId = actionId.startsWith('0x')
      ? actionId
      : `0x${actionId}`;
    if (!normalizedActionId.match(/^0x[a-fA-F0-9]{64}$/)) {
      this.logger.warn(
        `Invalid actionId format: ${actionId} -> ${normalizedActionId}`,
      );
      return;
    }

    // Validate and normalize origin ID format (should be 32 bytes hex string)
    const normalizedOrigin = originalId.startsWith('0x')
      ? originalId
      : `0x${originalId}`;
    if (!normalizedOrigin.match(/^0x[a-fA-F0-9]{64}$/)) {
      this.logger.warn(
        `Invalid origin ID format for ${actionId}: ${originalId} -> ${normalizedOrigin}`,
      );
      return;
    }

    // Log the parameters we're about to use
    this.logger.log(
      `Executing action: actionId=${normalizedActionId}, originalId=${normalizedOrigin}, approvals=${act.approvals}/${threshold}, timelock=${timelock}`,
    );

    // Debug: Log the encoded function data
    const encodedData = contract.interface.encodeFunctionData('executeAction', [
      normalizedActionId,
      normalizedOrigin,
    ]);
    this.logger.debug(`Encoded executeAction data: ${encodedData}`);

    // Verify the encoding by decoding it back
    try {
      const decoded = contract.interface.parseTransaction({
        data: encodedData,
      });
      this.logger.debug(
        `Decoded back - actionId: ${decoded?.args[0]}, originalId: ${decoded?.args[1]}`,
      );
    } catch (e) {
      this.logger.warn(`Failed to decode back: ${(e as Error).message}`);
    }

    // Static call preflight to detect executed / revert reasons cheaply
    try {
      await (contract.runner as any).call({
        to: contract.target,
        data: encodedData,
      });
    } catch (pre: any) {
      const reason =
        this.decodeRevert(pre, contract.interface) || 'preflight-revert';
      if (reason.includes('Executed')) {
        this.executedCache.add(idLc);
        delete this.pendingActions[idLc];
        return;
      }
      if (reason.includes('Canceled')) {
        this.canceledCache.add(idLc);
        delete this.pendingActions[idLc];
        return;
      }
      if (reason.includes('NeedApprovals')) {
        this.logger.debug(
          `executeAction preflight: need more approvals ${actionId}`,
        );
        return;
      }
      if (reason.includes('TimelockNotPassed')) {
        this.logger.debug(
          `executeAction preflight: timelock not passed ${actionId}`,
        );
        return;
      }
      if (reason.includes('NoAction')) {
        this.logger.debug(`executeAction preflight: no action ${actionId}`);
        this.lastExecAttempt[idLc] = Date.now();
        return;
      }
      // If preflight reverted for a non-gating reason (node peculiarity), continue to attempt sending tx
      this.logger.debug(
        `executeAction preflight reverted (ignored) ${actionId} reason=${reason}`,
      );
    }
    this.lastExecAttempt[idLc] = Date.now();
    try {
      const tx2 = await contract.executeAction(
        normalizedActionId,
        normalizedOrigin,
      );
      this.logger.log(`executeAction sent ${actionId} tx=${tx2.hash}`);
      await tx2.wait();
      this.executedCache.add(idLc);
      delete this.pendingActions[idLc];
    } catch (e: any) {
      const reason = this.decodeRevert(e, contract.interface) || 'unknown';
      if (reason.includes('Executed')) {
        this.executedCache.add(idLc);
        delete this.pendingActions[idLc];
      } else if (reason.includes('Canceled')) {
        this.canceledCache.add(idLc);
        delete this.pendingActions[idLc];
      }
      this.logger.debug(`executeAction skipped ${actionId} revert=${reason}`);
      if (this.executedCache.has(idLc) || this.canceledCache.has(idLc)) {
        delete this.pendingActions[idLc];
      }
    }
  }

  private decodeRevert(err: any, iface?: ethers.Interface): string | null {
    try {
      if (!err) return null;
      if (err.errorName) return String(err.errorName);
      if (err.reason) return String(err.reason);
      if (err.shortMessage) return String(err.shortMessage);

      // Handle custom errors from Bridge contract
      const data: string | undefined = err.data || err.error?.data;
      if (typeof data === 'string') {
        // Try ABI parseError first when interface available
        if (iface) {
          try {
            const parsed = iface.parseError(data as `0x${string}`);
            if (parsed?.name) return parsed.name;
          } catch {
            // ignore parseError failures
          }
        }
        // Custom error selectors (first 4 bytes)
        const customErrorSelectors: Record<string, string> = {
          '0x4e69c4b8': 'NotSigner',
          '0x4b5c4277': 'NotSource',
          '0x4b5c4278': 'NotTarget',
          '0x1f2a2005': 'AmountZero',
          '0x4b5c4279': 'UsedId',
          '0x4b5c427a': 'BurnProcessed',
          '0x4b5c427b': 'SrcMismatch',
          '0x4b5c427c': 'TgtMismatch',
          '0x4b5c427d': 'NoWrapped',
          '0x4b5c427e': 'NoAction',
          '0x4b5c427f': 'Executed',
          '0x4b5c4280': 'Canceled',
          '0x4b5c4281': 'NeedApprovals',
          '0x4b5c4282': 'TimelockNotPassed',
          '0x4b5c4283': 'Exists',
          '0x4b5c4284': 'BadThreshold',
          '0x4b5c4285': 'AlreadyApproved',
          '0x4b5c4286': 'LengthMismatch',
        };

        const selector = data.slice(0, 10);
        if (customErrorSelectors[selector]) {
          return customErrorSelectors[selector];
        }

        // Handle standard Error(string) - 0x08c379a0
        if (data.startsWith('0x08c379a0')) {
          try {
            const abi = ethers.AbiCoder.defaultAbiCoder();
            const decoded = abi.decode(
              ['string'],
              ('0x' + data.slice(10)) as `0x${string}`,
            );
            const msg = decoded?.[0];
            if (typeof msg === 'string') return msg;
          } catch {
            // ignore decode failures
          }
        }
      }
    } catch (e) {
      // ignore static call decode errors
    }
    return null;
  }

  // -------- Origin Resolution & Caching --------
  private async resolveOriginWithRetry(
    actionId: string,
    maxRetries: number,
  ): Promise<string | null> {
    const idLc = actionId.toLowerCase();

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        // Try Oracle API
        const resp = await fetch(`${this.oracleBase}/actions/${idLc}/full`);
        if (resp.ok) {
          const json: any = await resp.json();
          const originIdRaw =
            json?.origin?.depositId ||
            json?.origin?.burnId ||
            json?.action?.originId ||
            null;
          if (originIdRaw && typeof originIdRaw === 'string') {
            this.setCachedOrigin(idLc, originIdRaw);
            this.logger.debug(
              `Resolved origin for ${actionId} on attempt ${attempt}: ${originIdRaw}`,
            );
            return originIdRaw;
          }
        }

        // If API doesn't have it, try alternative endpoints
        if (attempt === maxRetries) {
          // Last attempt: try just the action endpoint
          const actionResp = await fetch(`${this.oracleBase}/actions/${idLc}`);
          if (actionResp.ok) {
            const actionJson: any = await actionResp.json();
            const originId = actionJson?.originId;
            if (originId && typeof originId === 'string') {
              this.setCachedOrigin(idLc, originId);
              this.logger.debug(
                `Resolved origin from action endpoint for ${actionId}: ${originId}`,
              );
              return originId;
            }
          }
        }
      } catch (e) {
        this.logger.debug(
          `Origin fetch attempt ${attempt}/${maxRetries} failed for ${actionId}: ${(e as Error).message}`,
        );
      }

      // Wait before retry (exponential backoff)
      if (attempt < maxRetries) {
        await new Promise((resolve) =>
          setTimeout(resolve, Math.min(1000 * Math.pow(2, attempt - 1), 5000)),
        );
      }
    }

    return null;
  }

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

  // Debug action execution parameters and state
  async debugAction(actionId: string) {
    const results: any = {};

    for (const [addr, contract] of Object.entries(this.contracts)) {
      try {
        const act = await this.loadAction(contract, actionId);
        if (act) {
          const threshold = await contract.threshold();
          const timelock = await (contract as any).timelockSeconds?.();
          const originId = this.getCachedOrigin(actionId);

          // Try to get origin from oracle
          let oracleOrigin = null;
          try {
            const resp = await fetch(
              `${this.oracleBase}/actions/${actionId.toLowerCase()}/full`,
            );
            if (resp.ok) {
              oracleOrigin = await resp.json();
            }
          } catch {
            // ignore oracle fetch failures
          }

          results[addr] = {
            action: act,
            threshold: threshold.toString(),
            timelock: timelock?.toString() || '0',
            cachedOriginId: originId,
            oracleData: oracleOrigin,
            nowSec: Math.floor(Date.now() / 1000),
            readyToExecute:
              act.approvals >= Number(threshold) &&
              Math.floor(Date.now() / 1000) >=
                act.createdAt + Number(timelock || 0),
          };
        }
      } catch (e) {
        results[addr] = { error: (e as Error).message };
      }
    }

    return {
      actionId,
      bridges: results,
      pendingActions: this.pendingActions,
      executedCache: Array.from(this.executedCache),
      canceledCache: Array.from(this.canceledCache),
    };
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
