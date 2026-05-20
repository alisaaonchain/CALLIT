# CALLIT

**World Cup 2026 Prediction NFT Protocol on X Layer**

Built for the [OKX X Cup Hackathon](https://web3.okx.com/xlayer/build-x-hackathon/xcup)

---

## What is CALLIT?

CALLIT turns World Cup predictions into tradeable NFTs. Pick a match, stake OKB on the outcome you believe in, and mint a Conviction NFT. Trade it on the built-in orderbook as sentiment shifts during the tournament. When the match ends, winners split the entire prize pool.

## How It Works

```
MINT ──> TRADE ──> RESOLVE ──> CLAIM
```

1. **Mint** — Connect wallet, pick a match, choose Home Win / Draw / Away Win, stake OKB. You receive an ERC-721 Conviction NFT.
2. **Trade** — List your NFT on CALLIT's native orderbook. Buy and sell as crowd sentiment shifts before and during matches. 1% market fee on trades.
3. **Resolve** — Oracle posts the final result on-chain. The match is settled.
4. **Claim** — Holders of winning Conviction NFTs call `claim()` to receive their proportional share of the total pool (minus 2.5% protocol fee).

### Payout Formula

```
payout = (yourStake / winningOutcomeTotal) * totalPool * 0.975
```

## Architecture

```
┌─────────────────────────────────────────────────┐
│                   Frontend                       │
│         Next.js 14 · wagmi · RainbowKit          │
└──────────────────────┬──────────────────────────┘
                       │
              X Layer (EVM L2)
                       │
┌──────────────────────┴──────────────────────────┐
│              CallItMarket.sol                    │
│   mint() · list() · buy() · claim()              │
│   postResult() · setMatchState()                 │
├──────────────────────────────────────────────────┤
│               CallItNFT.sol                      │
│          ERC-721 Conviction tokens                │
└──────────────────────┬──────────────────────────┘
                       │
┌──────────────────────┴──────────────────────────┐
│               AI Agent (Python)                  │
│   Event monitor · Claude API · Auto-tweets       │
└─────────────────────────────────────────────────┘
```

## Tech Stack

| Layer | Stack |
|---|---|
| Smart Contracts | Solidity 0.8.27, Hardhat, OpenZeppelin (AccessControl, ReentrancyGuard) |
| Frontend | Next.js 14, TypeScript, Tailwind CSS, wagmi v2, RainbowKit, viem |
| AI Agent | Python, web3.py, Claude API, tweepy, APScheduler |
| Network | X Layer Testnet (Chain ID: 1952) |

## Deployed Contracts

| Contract | Address | Explorer |
|---|---|---|
| CallItNFT | `0x7fCB692a1404a72c3b80491E6ac9DbfB61C1Dd54` | [View](https://www.okx.com/explorer/xlayer-test/address/0x7fCB692a1404a72c3b80491E6ac9DbfB61C1Dd54) |
| CallItMarket | `0x38A0D723A606962e30A6061c109a47d2A444DC7a` | [View](https://www.okx.com/explorer/xlayer-test/address/0x38A0D723A606962e30A6061c109a47d2A444DC7a) |

## Live Demo

**https://frontend-seven-rho-23.vercel.app**

## Getting Started

### Prerequisites

- Node.js 18+
- Python 3.10+ (for AI agent)

### Contracts

```bash
cd contracts
npm install
npx hardhat compile
npx hardhat test        # 31 tests
npx hardhat run scripts/deploy.ts --network xlayerTestnet
npx hardhat run scripts/seed-matches.ts --network xlayerTestnet
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Environment variables (set in `.env.local` or Vercel dashboard):

```
NEXT_PUBLIC_CALLIT_NFT_ADDRESS=0x...
NEXT_PUBLIC_CALLIT_MARKET_ADDRESS=0x...
```

### AI Agent

```bash
cd agent
pip install -r requirements.txt
cp .env.example .env    # fill in API keys
python agent.py
```

## Key Features

- **Tradeable Predictions** — Conviction NFTs can be listed and traded on the native orderbook, not locked until resolution
- **Real-Time On-Chain Data** — Frontend reads pool totals, percentages, and match states directly from the contract (no backend)
- **AI-Powered Social** — Python agent monitors on-chain events and auto-generates tweets via Claude API
- **Security Hardened** — ReentrancyGuard on all fund flows, `totalCommitted` protects unclaimed winnings from admin withdrawal, state machine prevents rug pulls
- **Low-Cost Participation** — X Layer's low gas fees make small-stake predictions viable

## Security

- All fund-moving functions protected by `ReentrancyGuard`
- `AccessControl` with separate `ORACLE_ROLE` for match resolution
- State machine enforces `UPCOMING -> OPEN -> LIVE -> RESOLVED` (no skipping, no backward transitions)
- `LIVE -> RESOLVED` only via `postResult()` (oracle-gated), preventing admin from force-resolving matches
- `totalCommitted` tracks funds owed to unclaimed winners — `withdrawDust()` can only sweep excess balance
- 31 tests covering minting, state transitions, trading, resolution, claims, and dust withdrawal edge cases

## Project Structure

```
CALLIT/
├── contracts/
│   ├── contracts/
│   │   ├── CallItMarket.sol    # Core market logic
│   │   └── CallItNFT.sol       # ERC-721 conviction tokens
│   ├── test/                   # 31 Hardhat tests
│   └── scripts/                # Deploy + seed scripts
├── frontend/
│   ├── app/                    # Next.js pages
│   ├── components/             # React components
│   ├── hooks/                  # useMatchData (on-chain reads)
│   └── lib/                    # Contracts ABI, match data, wagmi config
└── agent/
    ├── monitor.py              # On-chain event indexer
    ├── agent.py                # Scheduler + orchestration
    ├── twitter.py              # Tweet posting
    └── prompts.py              # Claude API prompt templates
```

## License

MIT
