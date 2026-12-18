// QMS Testnet 2 JSON-RPC client — zero dependencies, Node >= 18 (global fetch).
export const RPC_URL = process.env.QMS_RPC_URL || "https://rpc.testnet.qms.finance";
export const CHAIN_ID = 19480;
export const EXPLORER = "https://testnet.qmsscan.io";
export const FAUCET = "https://faucet.testnet.qms.finance";

let id = 0;
export async function rpc(method, params = []) {
  const res = await fetch(RPC_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }),
  });
  if (!res.ok) throw new Error(`RPC HTTP ${res.status} for ${method}`);
  const json = await res.json();
  if (json.error) throw new Error(`RPC error ${method}: ${JSON.stringify(json.error)}`);
  return json.result;
}

export const hexToBig = (h) => BigInt(h);
export const hexToNum = (h) => Number(BigInt(h));
export const weiToQms = (wei) => {
  const w = BigInt(wei);
  const whole = w / 10n ** 18n;
  const frac = (w % 10n ** 18n).toString().padStart(18, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : `${whole}`;
};

export async function chainId() { return hexToNum(await rpc("eth_chainId")); }
export async function blockNumber() { return hexToNum(await rpc("eth_blockNumber")); }
export async function balanceWei(addr) { return rpc("eth_getBalance", [addr, "latest"]); }
export async function nonce(addr) { return hexToNum(await rpc("eth_getTransactionCount", [addr, "latest"])); }
export async function pendingNonce(addr) { return hexToNum(await rpc("eth_getTransactionCount", [addr, "pending"])); }
export async function gasPriceWei() { return rpc("eth_gasPrice"); }
export async function getBlock(tag = "latest") { return rpc("eth_getBlockByNumber", [tag, false]); }

export function summarizeBlock(b) {
  return {
    number: hexToNum(b.number),
    hash: b.hash,
    miner: b.miner,
    timestamp: new Date(hexToNum(b.timestamp) * 1000).toISOString(),
    txCount: b.transactions.length,
    gasUsed: hexToNum(b.gasUsed),
    gasLimit: hexToNum(b.gasLimit),
    baseFeeWei: b.baseFeePerGas ? hexToNum(b.baseFeePerGas) : null,
    difficulty: b.difficulty, // EL reports 0x0; PoUW difficulty lives in consensus/explorer
    explorer: `${EXPLORER}/block/${hexToNum(b.number)}`,
  };
}

export async function status(addr) {
  const [cid, height, bal, n, pn, gp, latest] = await Promise.all([
    chainId(), blockNumber(), balanceWei(addr), nonce(addr), pendingNonce(addr),
    gasPriceWei(), getBlock("latest"),
  ]);
  return {
    network: "QMS Testnet 2", chainId: cid, rpc: RPC_URL, explorer: EXPLORER, faucet: FAUCET,
    blockHeight: height,
    wallet: addr, balanceQms: weiToQms(bal), balanceWei: bal.toString(),
    nonce: n, pendingNonce: pn, stuckNonce: pn > n ? n : null,
    gasPriceWei: hexToNum(gp),
    latestBlock: summarizeBlock(latest),
    checkedAt: new Date().toISOString(),
  };
}
