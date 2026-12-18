# QMS Agent Runner

Agent wallet runner + live dashboard for **QMS Testnet 2** (chain ID **19480**), built as a working prototype for the QMS Network **Builder Cohort II** application.

QMS is a post-quantum Layer-1 with an EVM execution layer. Testnet 2 adds post-quantum finality, minted block rewards, and automatic mining-difficulty adjustment — but agent/developer tooling around it is still thin. QMS Agent Runner closes that gap: a zero-dependency Node.js CLI an AI agent (or human) can drive safely, plus a live dashboard for block height, balances, nonce health, and recent blocks.

## What works today (prototype)

- **CLI (read-only by default)** against the public RPC `https://rpc.testnet.qms.finance` (verified live, chain `0x4c18` = 19480):
  - `status` — chain, block height, wallet balance, nonce vs pending nonce (stuck-nonce detection), gas/base fee, latest block
  - `balance [addr]`, `nonce [addr]`, `block [n]`, `blocks [count]`, `watch` (10s polling)
  - `--json` on every command, for agent consumption
  - `send` is **guarded**: refuses without `QMS_PRIVATE_KEY` in env *and* `--yes`; signing is stubbed in the prototype (Milestone 1) and no transaction is ever sent by the demo
- **Dashboard** (`dashboard/index.html`, static, no build step): live block height, wallet balance, nonce/pending with stuck warning, gas/base fee, recent-blocks table with QMSScan links, wallet lookup, 10s auto-refresh. Talks directly to the public RPC from the browser.

Network facts used: RPC `https://rpc.testnet.qms.finance`, explorer https://testnet.qmsscan.io, faucet https://faucet.testnet.qms.finance (10 QMS/request). Block reward context (from QMS #learn-qms, Dec 2026): new QMS is minted every ~10-second block, split across block/proof/finalization rewards, shrinking slowly with no halving event; the finalization share is currently burned (no staking yet) and base fees are burned. PoUW difficulty is tracked by consensus/explorer — the execution-layer `difficulty` field reads `0x0`, which the dashboard states explicitly rather than inventing a number.

## Architecture

```
src/rpc.mjs     zero-dep JSON-RPC client (fetch) + wei/QMS formatting + status()
src/cli.mjs     agent/human CLI; read-only default; guarded send stub
src/serve.mjs   tiny static server for the dashboard
dashboard/      single-page live dashboard (direct browser -> RPC)
```

No dependencies, Node >= 18. Keys are never read by read-only commands, never printed, and never committed (`.env` is gitignored; see `.env.example`).

## Run it

```bash
cd qms-agent-runner
node src/cli.mjs status            # live status for the default wallet
node src/cli.mjs status --json     # machine-readable, for agents
node src/cli.mjs balance 0xYourAddress
node src/cli.mjs nonce             # stuck-nonce check
node src/cli.mjs blocks 5
node src/cli.mjs watch
npm run dashboard                  # http://localhost:4173
```

Env: `QMS_RPC_URL` (override RPC), `QMS_WALLET` (default wallet), `QMS_PRIVATE_KEY` (send only, never commit).

## Demo script (2 minutes)

1. `node src/cli.mjs status` — live height/balance/nonce from public RPC.
2. `npm run dashboard`, open http://localhost:4173 — watch height tick every ~10s, paste any wallet, click a block through to QMSScan.
3. `node src/cli.mjs send` — shows the guard refusing without a key (safe-by-default agent spending).

## Builder Cohort II — milestone plan

| Milestone | Deliverable | Proof |
|---|---|---|
| M1: Agent wallet core | Guarded signing (viem), send/swap helpers, nonce queue manager (wait/speed-up/cancel guidance), spend caps per agent | Testnet txs from agent wallet, public repo |
| M2: Dashboard v2 | Block reward + difficulty charts (explorer/indexer data), tx notifications, multi-wallet watchlist | Hosted dashboard URL |
| M3: Discord bot | `/balance`, `/faucet`, `/nonce`, tx alerts for QMS Discord | Bot live in a test server |
| M4: Agent API | HTTP/MCP interface so any AI agent can query/act on QMS with policy limits | Docs + example agent run |

Grant use: development time for M1–M4, hosting for dashboard/bot, testnet deployment and documentation. All milestones deploy on QMS Testnet 2 first, as the cohort requires.

## Safety

- Read-only by default; sending needs an explicit env key plus `--yes`, with recipient/amount/nonce checked first.
- No secrets in repo, logs, or dashboard. The dashboard only ever sees public addresses.
- Public RPC is rate-limited; polling is 10s and batched where possible. Point `QMS_RPC_URL` at your own node/dRPC key for heavier use.

## License

MIT
