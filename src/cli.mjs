#!/usr/bin/env node
// QMS Agent Runner CLI — read-only by default.
// Sending is guarded: requires QMS_PRIVATE_KEY in env AND --yes, and is never
// exercised by the prototype demo. Keys are never printed.
import { status, balanceWei, nonce, pendingNonce, getBlock, summarizeBlock, weiToQms, EXPLORER } from "./rpc.mjs";

const DEFAULT_WALLET = process.env.QMS_WALLET || "0x6743232899aefcfb70d937288699b8c3c25b1def";
const [cmd = "status", arg, ...rest] = process.argv.slice(2);
const json = rest.includes("--json") || arg === "--json";
const out = (obj, human) => console.log(json ? JSON.stringify(obj, null, 2) : human);

try {
  if (cmd === "status") {
    const s = await status(DEFAULT_WALLET);
    out(s, [
      `QMS Testnet 2 · chain ${s.chainId} · block ${s.blockHeight} · ${s.checkedAt}`,
      `Wallet  ${s.wallet}`,
      `Balance ${s.balanceQms} QMS`,
      `Nonce   ${s.nonce} (pending ${s.pendingNonce}${s.stuckNonce !== null ? `, STUCK at ${s.stuckNonce}` : ""})`,
      `Gas     ${s.gasPriceWei} wei · baseFee ${s.latestBlock.baseFeeWei} wei`,
      `Latest  #${s.latestBlock.number} ${s.latestBlock.hash} txs=${s.latestBlock.txCount} miner=${s.latestBlock.miner}`,
      `        ${s.latestBlock.explorer}`,
    ].join("\n"));
  } else if (cmd === "balance") {
    const addr = arg && arg.startsWith("0x") ? arg : DEFAULT_WALLET;
    const bal = await balanceWei(addr);
    out({ wallet: addr, balanceQms: weiToQms(bal), balanceWei: bal }, `${addr}\n${weiToQms(bal)} QMS`);
  } else if (cmd === "nonce") {
    const addr = arg && arg.startsWith("0x") ? arg : DEFAULT_WALLET;
    const [n, pn] = await Promise.all([nonce(addr), pendingNonce(addr)]);
    out({ wallet: addr, nonce: n, pendingNonce: pn, stuckNonce: pn > n ? n : null },
      `nonce ${n} · pending ${pn}${pn > n ? ` · stuck at ${n}: wait, speed up, or cancel that tx first` : " · queue clear"}`);
  } else if (cmd === "block") {
    const tag = arg && /^\d+$/.test(arg) ? "0x" + Number(arg).toString(16) : "latest";
    const b = summarizeBlock(await getBlock(tag));
    out(b, `#${b.number} ${b.hash}\n${b.timestamp} · txs=${b.txCount} · gas ${b.gasUsed}/${b.gasLimit} · miner ${b.miner}\n${b.explorer}`);
  } else if (cmd === "blocks") {
    const count = Math.min(Number(arg) || 5, 20);
    const latest = summarizeBlock(await getBlock("latest"));
    const rows = [];
    for (let i = 0; i < count; i++) {
      const b = i === 0 ? latest : summarizeBlock(await getBlock("0x" + (latest.number - i).toString(16)));
      rows.push(b);
    }
    out(rows, rows.map(b => `#${b.number}  ${b.timestamp}  txs=${String(b.txCount).padStart(3)}  gas=${b.gasUsed}  ${b.hash.slice(0, 18)}…`).join("\n"));
  } else if (cmd === "watch") {
    console.log("Watching QMS Testnet 2 (Ctrl+C to stop)…");
    let last = -1;
    for (;;) {
      const s = await status(DEFAULT_WALLET);
      if (s.blockHeight !== last) {
        last = s.blockHeight;
        console.log(`[${s.checkedAt}] block ${s.blockHeight} · balance ${s.balanceQms} QMS · nonce ${s.nonce}/${s.pendingNonce}`);
      }
      await new Promise(r => setTimeout(r, 10000));
    }
  } else if (cmd === "send") {
    // Guarded send path (prototype): refuses without explicit key + --yes.
    if (!process.env.QMS_PRIVATE_KEY) {
      console.error("Refusing to send: set QMS_PRIVATE_KEY in env first (never commit it). Read-only commands need no key.");
      process.exit(2);
    }
    if (!process.argv.includes("--yes")) {
      console.error("Refusing to send: re-run with --yes after checking recipient, amount, and nonce (`qms-agent nonce`).");
      process.exit(2);
    }
    console.error("Send path is stubbed in the prototype: install ethers/viem and wire signing in src/send.mjs (Milestone 1). No transaction was sent.");
    process.exit(3);
  } else {
    console.log(`Usage: qms-agent <status|balance [addr]|nonce [addr]|block [n]|blocks [count]|watch|send> [--json]
Env: QMS_RPC_URL (default https://rpc.testnet.qms.finance), QMS_WALLET, QMS_PRIVATE_KEY (send only)
Explorer: ${EXPLORER}`);
  }
} catch (e) {
  console.error("Error:", e.message);
  process.exit(1);
}
