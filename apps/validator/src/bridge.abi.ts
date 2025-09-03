// Minimal ABI fragment needed by validator (events + functions used)
export const BRIDGE_ABI = [
  // events
  'event Locked(bytes32 indexed depositId,address indexed token,address indexed from,address to,uint256 amount,uint256 sourceChainId,uint256 targetChainId)',
  'event BurnInitiated(bytes32 indexed burnId,address indexed wrappedToken,address indexed from,address to,uint256 amount,uint256 sourceChainId,uint256 targetChainId)',
  'event ActionProposed(bytes32 indexed actionId,uint8 actionType,address token,address to,uint256 amount)',
  'event ActionApproved(bytes32 indexed actionId,address indexed signer,uint256 approvals,uint256 threshold)',
  'event ActionExecuted(bytes32 indexed actionId)',
  'event ActionCanceled(bytes32 indexed actionId,address indexed caller)',
  // custom errors (to decode revert reasons)
  'error NotSigner()',
  'error NotSource()',
  'error NotTarget()',
  'error AmountZero()',
  'error UsedId()',
  'error BurnProcessed()',
  'error SrcMismatch()',
  'error TgtMismatch()',
  'error NoWrapped()',
  'error NoAction()',
  'error Executed()',
  'error Canceled()',
  'error NeedApprovals()',
  'error TimelockNotPassed()',
  'error Exists()',
  'error BadThreshold()',
  'error AlreadyApproved()',
  'error LengthMismatch()',
  // read helpers
  'function threshold() view returns (uint256)',
  'function timelockSeconds() view returns (uint256)',
  'function approvedBy(bytes32 actionId,address signer) view returns (bool)',
  'function actions(bytes32 actionId) view returns (uint256 amount,address token,address to,uint64 sourceChainId,uint64 targetChainId,uint64 createdAt,uint32 approvals,uint8 actionType,bool executed,bool canceled)',
  'function getSigners() view returns (address[])',
  'function isSigner(address) view returns (bool)',
  'function isSourceChain() view returns (bool)',
  'function thisChainId() view returns (uint256)',
  // write
  'function proposeMint(bytes32 depositId,address originalToken,address to,uint256 amount,uint256 sourceChainId,uint256 targetChainId) external',
  'function proposeRelease(bytes32 burnId,address originalToken,address to,uint256 amount,uint256 sourceChainId,uint256 targetChainId) external',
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
