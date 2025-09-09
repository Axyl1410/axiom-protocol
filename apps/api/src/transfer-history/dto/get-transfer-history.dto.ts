export class GetTransferHistoryDto {
  address: string;
  limit?: number = 20;
  skip?: number = 0;
  bridgeAddress?: string;
  chainId?: number;
  sortBy?: 'timestamp' | 'blockNumber' = 'timestamp';
  sortOrder?: 'asc' | 'desc' = 'desc';
}

export interface TransferHistoryResponse {
  lockedEvents: LockedEventResponse[];
  burnEvents: BurnEventResponse[];
  total: {
    locked: number;
    burned: number;
  };
  pagination: {
    limit: number;
    skip: number;
    hasMore: boolean;
  };
}

export interface LockedEventResponse {
  id: string;
  depositId: string;
  bridgeAddress: string;
  chainId: number;
  token: string;
  from: string;
  to: string;
  amount: string;
  sourceChainId: number;
  targetChainId: number;
  expectedActionId?: string | null;
  blockNumber?: number | null;
  txHash?: string | null;
  logIndex?: number | null;
  timestamp: Date;
  type: 'LOCK';
}

export interface BurnEventResponse {
  id: string;
  burnId: string;
  bridgeAddress: string;
  chainId: number;
  wrappedToken: string;
  from: string;
  to: string;
  amount: string;
  sourceChainId: number;
  targetChainId: number;
  expectedActionId?: string | null;
  blockNumber?: number | null;
  txHash?: string | null;
  logIndex?: number | null;
  timestamp: Date;
  type: 'BURN';
}
