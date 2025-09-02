// Minimal ABI fragment needed by validator (events + functions used)
export const BRIDGE_ABI = [
  // events
  'event Locked(bytes32 depositId,address token,address from,address to,uint256 amount,uint256 sourceChainId,uint256 targetChainId)',
  'event BurnInitiated(bytes32 burnId,address wrappedToken,address from,address to,uint256 amount,uint256 sourceChainId,uint256 targetChainId)',
  'event ActionProposed(bytes32 actionId,uint8 actionType,address token,address to,uint256 amount)',
  'event ActionApproved(bytes32 actionId,address signer,uint256 approvals,uint256 threshold)',
  'event ActionExecuted(bytes32 actionId)',
  'event ActionCanceled(bytes32 actionId,address caller)',
  // read helpers
  'function threshold() view returns (uint256)',
  'function timelockSeconds() view returns (uint256)',
  'function approvedBy(bytes32 actionId,address signer) view returns (bool)',
  'function actions(bytes32 actionId) view returns (uint256 amount,address token,address to,uint64 sourceChainId,uint64 targetChainId,uint64 createdAt,uint32 approvals,uint8 actionType,bool executed,bool canceled)',
  // write
  'function approveAction(bytes32 actionId) external',
  'function executeAction(bytes32 actionId, bytes32 originalId) external',
];

export enum LocalActionType {
  MINT = 0,
  RELEASE = 1,
}

export interface DecodedActionStruct {
  amount: bigint;
  token: string;
  to: string;
  sourceChainId: number;
  targetChainId: number;
  createdAt: number;
  approvals: number;
  actionType: number; // 0/1
  executed: boolean;
  canceled: boolean;
}
