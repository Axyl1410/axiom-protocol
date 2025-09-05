/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ethers, isAddress } from 'ethers';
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
  private oracleBase =
    process.env.ORACLE_BASE_URL || 'http://localhost:8081/oracle';
  // ✅ FIX: Race condition protection - track processing IDs
  private processingIds = new Set<string>();

  async onModuleInit() {
    if (!this.enabled) {
      this.logger.log('Proposer service disabled (VAL_PROPOSER_ENABLED != 1)');
      return;
    }

    this.loadConfig();

    if (!this.bridges.length || !this.wallet) {
      this.logger.warn('Proposer enabled but missing bridges or wallet.');
      this.logger.warn('Required environment variables:');
      this.logger.warn('  VAL_PROPOSER_BRIDGES=0xAddress1,0xAddress2');
      this.logger.warn('  VAL_PROPOSER_RPCS=http://rpc1,http://rpc2');
      this.logger.warn('  VAL_PROPOSER_IS_SOURCE=1,0 (1=source, 0=target)');
      this.logger.warn('  VAL_PROPOSER_PRIVATE_KEY=0x...');
      return;
    }

    await this.initContracts();

    // Log configuration for debugging
    this.logger.log('Proposer configuration loaded:');
    for (const b of this.bridges) {
      this.logger.log(
        `  Bridge: ${b.address} (chain: ${b.chainId}, isSource: ${b.isSource}, rpc: ${b.rpcUrl})`,
      );
    }
    this.logger.log(`  Wallet: ${this.wallet.address}`);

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
    // ✅ FIX: Validate private key exists
    if (!pk) {
      throw new Error('VAL_PROPOSER_PRIVATE_KEY is required when proposer is enabled');
    }
    
    if (pk && rpcs[0]) {
      this.wallet = new ethers.Wallet(pk, new ethers.JsonRpcProvider(rpcs[0]));
    } else {
      throw new Error('VAL_PROPOSER_PRIVATE_KEY and at least one RPC URL are required');
    }
    for (let i = 0; i < addrs.length; i++) {
      if (!rpcs[i]) continue;
      const raw = addrs[i].trim();
      if (!isAddress(raw)) {
        this.logger.error(
          `Proposer bridge address index ${i} invalid (expect 0x + 40 hex). Skipping.`,
        );
        continue;
      }
      this.bridges.push({
        address: raw,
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
      const signerOrProvider = this.wallet ? this.wallet.connect(p) : p;
      const contract = new ethers.Contract(
        b.address,
        BRIDGE_ABI,
        signerOrProvider,
      );
      this.contracts[b.address.toLowerCase()] = contract;

      // Verify bridge configuration matches contract deployment
      try {
        const isSourceChain = await contract.isSourceChain();
        const thisChainId = await contract.thisChainId();

        if (isSourceChain !== b.isSource) {
          this.logger.warn(
            `Configuration mismatch for bridge ${b.address}: configured as ${b.isSource ? 'source' : 'target'} but contract says ${isSourceChain ? 'source' : 'target'}`,
          );
        }

        if (Number(thisChainId) !== b.chainId) {
          this.logger.warn(
            `Chain ID mismatch for bridge ${b.address}: configured as ${b.chainId} but contract says ${thisChainId}`,
          );
          b.chainId = Number(thisChainId); // Update with actual chain ID
        }

        // ✅ FIX: Check if proposer is registered as signer and THROW error if not
        const isSigner = await contract.isSigner(this.wallet?.address || '');
        if (!isSigner) {
          const errorMsg = `Proposer wallet ${this.wallet?.address} is NOT registered as signer on bridge ${b.address}. This will cause NotSigner() errors.`;
          this.logger.error(errorMsg);
          throw new Error(errorMsg);
        }
      } catch (e) {
        this.logger.warn(
          `Failed to verify bridge configuration for ${b.address}: ${(e as Error).message}`,
        );
      }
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
            // Locked only occurs on SOURCE chain (isSource=true)
            if (!b.isSource) continue; // ignore if not source
            await this.tryProposeMint(parsed.args as any[]);
          } else if (meta.type === 'BURN') {
            // BurnInitiated only occurs on TARGET chain (isSource=false)
            if (b.isSource) continue; // ignore if source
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

    // ✅ FIX: Race condition protection
    if (this.processingIds.has(depositId)) {
      this.logger.debug(`Deposit ID ${depositId} is already being processed. Skipping.`);
      return;
    }
    this.processingIds.add(depositId);

    try {
      // Find target bridge that matches the target chain ID AND is configured as target (not source)
      const targetBridge = this.findTargetBridgeByChainId(Number(targetChainId));
      if (!targetBridge) {
        this.logger.warn(
          `No target bridge found for chain ${targetChainId}. Available bridges: ${this.bridges
            .map((b) => `${b.address}(chain:${b.chainId},isSource:${b.isSource})`)
            .join(', ')}`,
        );
        return;
      }

      const c = this.contracts[targetBridge.address.toLowerCase()];
      if (!c) {
        this.logger.warn(
          `Contract not initialized for target bridge ${targetBridge.address}`,
        );
        return;
      }

      const actionId = ethers.keccak256(
        ethers.solidityPacked(
          ['bytes32', 'uint8', 'bytes32'],
          [ethers.id('ACTION'), 0, depositId],
        ),
      );

      // ✅ FIX: Check if action already exists using correct index (createdAt = act[3])
      try {
        const act = await c.actions(actionId);
        if (act && Number(act[3]) > 0) { // act[3] is createdAt, not act[5]
          this.logger.debug(
            `Action ${actionId} already exists (createdAt=${act[3]}), skipping proposeMint`,
          );
          return;
        }
        // eslint-disable-next-line no-empty
      } catch {}

      // Verify this is indeed a target bridge before calling proposeMint
      const isSourceChain = await (c as any).isSourceChain();
      if (isSourceChain) {
        this.logger.error(
          `Bridge ${targetBridge.address} is configured as source chain but we're trying to call proposeMint (target-only function)`,
        );
        return;
      }

      this.logger.log(
        `Calling proposeMint on target bridge ${targetBridge.address} (chain ${targetBridge.chainId}) for depositId ${depositId}`,
      );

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
      this.logger.error(`proposeMint fail for ${depositId}: ${(e as Error).message}`);
      
      // Enhanced error reporting
      if ((e as any).data) {
        const errorData = (e as any).data as string;
        if (errorData === '0xa1b035c8') {
          this.logger.error(
            'Error: NotSigner() - The proposer wallet is not registered as a signer on the target bridge',
          );
        } else if (errorData === '0x65ec05a2') {
          this.logger.error(
            'Error: NotTarget() - Trying to call proposeMint on a source bridge (should be target bridge)',
          );
        }
      }
    } finally {
      // ✅ FIX: Always remove ID from processing set
      this.processingIds.delete(depositId);
    }
  }

  private async tryProposeRelease(args: any[]) {
    const [burnId, wrappedToken, , to, amount, sourceChainId, targetChainId] = args;

    // ✅ FIX: Race condition protection
    if (this.processingIds.has(burnId)) {
      this.logger.debug(`Burn ID ${burnId} is already being processed. Skipping.`);
      return;
    }
    this.processingIds.add(burnId);

    try {
      // Find source bridge that matches the source chain ID AND is configured as source
      const sourceBridge = this.findSourceBridgeByChainId(Number(sourceChainId));
      if (!sourceBridge) {
        this.logger.warn(
          `No source bridge found for chain ${sourceChainId}. Available bridges: ${this.bridges
            .map((b) => `${b.address}(chain:${b.chainId},isSource:${b.isSource})`)
            .join(', ')}`,
        );
        return;
      }

      const c = this.contracts[sourceBridge.address.toLowerCase()];
      if (!c) {
        this.logger.warn(
          `Contract not initialized for source bridge ${sourceBridge.address}`,
        );
        return;
      }
      
      // Resolve original token for wrapped on target via oracle mapping
      let originalToken = wrappedToken as string;
      try {
        const qs = new URLSearchParams({
          wrapped: String(wrappedToken),
          bridge: String(
            this.counterpartMap[sourceBridge.address.toLowerCase()] || '',
          ),
          chainId: String(sourceChainId),
        }).toString();
        const resp = await fetch(`${this.oracleBase}/token-mapping?${qs}`);
        if (resp.ok) {
          const json: any = await resp.json();
          const mapping = json?.mapping;
          if (mapping?.originalToken) originalToken = mapping.originalToken;
        }
      } catch {
        // fallback use wrappedToken as provided
      }
      
      const actionId = ethers.keccak256(
        ethers.solidityPacked(
          ['bytes32', 'uint8', 'bytes32'],
          [ethers.id('ACTION'), 1, burnId],
        ),
      );
      
      // ✅ FIX: Check if action already exists using correct index (createdAt = act[3])
      try {
        const act = await c.actions(actionId);
        if (act && Number(act[3]) > 0) { // act[3] is createdAt, not act[5]
          this.logger.debug(
            `Action ${actionId} already exists (createdAt=${act[3]}), skipping proposeRelease`,
          );
          return;
        }
        // eslint-disable-next-line no-empty
      } catch {}
      
      const tx = await (c as any).proposeRelease(
        burnId,
        originalToken,
        to,
        amount,
        Number(sourceChainId),
        Number(targetChainId),
      );
      this.logger.log(`proposeRelease ${actionId} tx=${tx.hash}`);
    } catch (e) {
      this.logger.error(`proposeRelease fail for ${burnId}: ${(e as Error).message}`);
    } finally {
      // ✅ FIX: Always remove ID from processing set
      this.processingIds.delete(burnId);
    }
  }

  private findBridgeByChainId(chainId: number) {
    return this.bridges.find((b) => b.chainId === chainId);
  }

  private findTargetBridgeByChainId(chainId: number) {
    // Find a bridge that matches the chain ID AND is configured as target (isSource: false)
    return this.bridges.find((b) => b.chainId === chainId && !b.isSource);
  }

  private findSourceBridgeByChainId(chainId: number) {
    // Find a bridge that matches the chain ID AND is configured as source (isSource: true)
    return this.bridges.find((b) => b.chainId === chainId && b.isSource);
  }
}
