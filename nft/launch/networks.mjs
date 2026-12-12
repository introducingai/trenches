// Shared HyperEVM network config, big-block guard, and 50-block paged log reader.
import assert from 'node:assert/strict';
import {getAddress} from 'ethers';

export const HYPERCORE_BIG_BLOCKS_ACTION = 'evmUserModify {"usingBigBlocks": true}';
export const MAX_LOG_RANGE = 50;
export const SMALL_BLOCK_GAS_LIMIT = 3_000_000n;
export const SMALL_BLOCK_SAFE_THRESHOLD = 2_000_000n;
export const BIG_BLOCK_GAS_LIMIT = 30_000_000n;

// Studio deployment and artwork upload actions require big-block mode on HyperEVM.
export const STUDIO_BIG_BLOCK_ACTIONS = new Set(['catalogue', 'desk', 'revisions', 'next-art', 'press']);

export const NETWORKS = Object.freeze({
  'hyperevm-testnet': Object.freeze({
    key: 'hyperevm-testnet',
    name: 'HyperEVM Testnet',
    chainId: 998n,
    rpc: 'https://rpc.hyperliquid-testnet.xyz/evm',
    currency: Object.freeze({symbol: 'HYPE', decimals: 18}),
    smallBlockGasLimit: SMALL_BLOCK_GAS_LIMIT,
    smallBlockSafeThreshold: SMALL_BLOCK_SAFE_THRESHOLD,
    bigBlockGasLimit: BIG_BLOCK_GAS_LIMIT,
    bigBlocksAction: HYPERCORE_BIG_BLOCKS_ACTION,
    maxLogRange: MAX_LOG_RANGE,
  }),
  'hyperevm-mainnet': Object.freeze({
    key: 'hyperevm-mainnet',
    name: 'HyperEVM Mainnet',
    chainId: 999n,
    rpc: 'https://rpc.hyperliquid.xyz/evm',
    currency: Object.freeze({symbol: 'HYPE', decimals: 18}),
    smallBlockGasLimit: SMALL_BLOCK_GAS_LIMIT,
    smallBlockSafeThreshold: SMALL_BLOCK_SAFE_THRESHOLD,
    bigBlockGasLimit: BIG_BLOCK_GAS_LIMIT,
    bigBlocksAction: HYPERCORE_BIG_BLOCKS_ACTION,
    maxLogRange: MAX_LOG_RANGE,
  }),
});

export const DEFAULT_NETWORK = 'hyperevm-testnet';

const ALIASES = new Map([
  ['hyperevm-testnet', 'hyperevm-testnet'],
  ['testnet', 'hyperevm-testnet'],
  ['998', 'hyperevm-testnet'],
  ['hyperevm-mainnet', 'hyperevm-mainnet'],
  ['mainnet', 'hyperevm-mainnet'],
  ['999', 'hyperevm-mainnet'],
]);

export function resolveNetwork(spec = DEFAULT_NETWORK) {
  if (spec && typeof spec === 'object') {
    const byName = spec.network !== undefined ? resolveNetwork(spec.network) : undefined;
    const byId = spec.chainId !== undefined ? resolveNetwork(spec.chainId) : undefined;
    if (byName && byId) {
      assert.equal(byName.chainId, byId.chainId, `Config network "${spec.network}" does not match chainId ${spec.chainId}`);
    }
    return byName ?? byId ?? NETWORKS[DEFAULT_NETWORK];
  }
  const key = ALIASES.get(String(spec).trim().toLowerCase());
  assert(key, `Unsupported network "${spec}". Supported HyperEVM networks: hyperevm-testnet (998), hyperevm-mainnet (999)`);
  return NETWORKS[key];
}

export function needsBigBlocks(action, estimatedGas, network = NETWORKS[DEFAULT_NETWORK]) {
  if (STUDIO_BIG_BLOCK_ACTIONS.has(action)) return true;
  if (estimatedGas !== undefined && BigInt(estimatedGas) > network.smallBlockSafeThreshold) return true;
  return false;
}

export async function queryUsingBigBlocks(provider, address) {
  const checksum = getAddress(address);
  if (typeof provider.send === 'function') {
    return Boolean(await provider.send('eth_usingBigBlocks', [checksum]));
  }
  if (typeof provider.request === 'function') {
    return Boolean(await provider.request({method: 'eth_usingBigBlocks', params: [checksum]}));
  }
  throw new Error('Provider does not support RPC send/request for eth_usingBigBlocks');
}

export async function assertBigBlocksEnabled(provider, payer, network, action, estimatedGas) {
  const checksum = getAddress(payer);
  let usingBigBlocks;
  try {
    usingBigBlocks = await queryUsingBigBlocks(provider, checksum);
  } catch (error) {
    throw new Error(
      `Action "${action}" on ${network.name} (chain ${network.chainId}) requires HyperEVM big blocks ` +
      `(30M gas; small blocks carry 2-3M gas), and eth_usingBigBlocks(${checksum}) failed: ${error.message}. ` +
      `Enable big blocks on HyperCore with ${network.bigBlocksAction} before running studio deploy steps.`
    );
  }
  if (!usingBigBlocks) {
    const gasNote = estimatedGas !== undefined ? ` (estimated gas: ${BigInt(estimatedGas)})` : '';
    throw new Error(
      `Action "${action}" on ${network.name} (chain ${network.chainId}) requires HyperEVM big blocks${gasNote}, ` +
      `but deployer ${checksum} is currently on small blocks (2-3M gas cap, eth_usingBigBlocks=false). ` +
      `Opt in first with HyperCore action: ${network.bigBlocksAction}`
    );
  }
  return true;
}

function requireExplicitFromBlock(bound) {
  assert(
    bound !== undefined && bound !== null && typeof bound !== 'string',
    `getLogsPaged requires an explicit numeric fromBlock (got ${JSON.stringify(bound)}); ` +
    'HyperEVM defaults like 0 or "earliest" would scan tens of millions of blocks in 50-block windows.'
  );
  const num = typeof bound === 'bigint' ? Number(bound) : bound;
  assert(
    typeof num === 'number' && Number.isSafeInteger(num) && num >= 0,
    `getLogsPaged requires a non-negative integer fromBlock (got ${bound})`
  );
  return num;
}

async function resolveToBlock(provider, bound) {
  if (bound === undefined || bound === null || bound === 'latest') {
    return Number(await provider.getBlockNumber());
  }
  assert(typeof bound !== 'string', `Invalid toBlock: ${JSON.stringify(bound)}`);
  const num = typeof bound === 'bigint' ? Number(bound) : bound;
  assert(typeof num === 'number' && Number.isSafeInteger(num) && num >= 0, `Invalid toBlock: ${bound}`);
  return num;
}

export async function getLogsPaged(provider, filter, options = {}) {
  const maxRange = options.maxRange ?? MAX_LOG_RANGE;
  const retries = options.retries ?? 3;
  const retryDelayMs = options.retryDelayMs ?? 150;
  assert(
    Number.isInteger(maxRange) && maxRange >= 1 && maxRange <= MAX_LOG_RANGE,
    `HyperEVM eth_getLogs window must be between 1 and ${MAX_LOG_RANGE} blocks (got ${maxRange})`
  );
  const fromBlock = requireExplicitFromBlock(filter?.fromBlock);
  const toBlock = await resolveToBlock(provider, filter?.toBlock);
  if (fromBlock > toBlock) return [];

  const logs = [];
  for (let start = fromBlock; start <= toBlock; start += maxRange) {
    const end = Math.min(start + maxRange - 1, toBlock);
    let lastError;
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const chunk = await provider.getLogs({...filter, fromBlock: start, toBlock: end});
        logs.push(...chunk);
        lastError = undefined;
        break;
      } catch (error) {
        lastError = error;
        if (attempt < retries && retryDelayMs > 0) {
          await new Promise(resolve => setTimeout(resolve, retryDelayMs * attempt));
        }
      }
    }
    if (lastError) {
      throw new Error(`eth_getLogs failed for window [${start}, ${end}] after ${retries} attempts: ${lastError.message}`);
    }
  }
  return logs;
}
