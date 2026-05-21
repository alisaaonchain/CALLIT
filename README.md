# CALLIT

### Mint your conviction. Trade your take. Win the pool.

**CALLIT** is a prediction market protocol where World Cup 2026 outcomes become tradeable NFTs on X Layer. Stake OKB on the result you believe in, receive an ERC-721 Conviction NFT, trade it as sentiment shifts, and claim your share of the pool when the match resolves.

Built for the [OKX X Cup Hackathon](https://web3.okx.com/xlayer/build-x-hackathon/xcup)

**[Live App](https://callitt.vercel.app)** | **[Market Contract](https://www.okx.com/explorer/xlayer-test/address/0x38A0D723A606962e30A6061c109a47d2A444DC7a)** | **[NFT Contract](https://www.okx.com/explorer/xlayer-test/address/0x7fCB692a1404a72c3b80491E6ac9DbfB61C1Dd54)** | **[@callitxq](https://x.com/callitxq)**

---

## The Problem

Sports prediction markets today are either centralized (custodial risk, opaque odds) or use fungible tokens that are boring and non-composable. There's no way to flex your conviction, trade your position as a unique asset, or build social proof around your track record.

## The Solution

CALLIT makes every prediction a unique NFT:

- **Your conviction is on-chain forever** — an ERC-721 that proves what you called, when you called it, and how much you staked
- **Trade before the whistle** — a native orderbook lets you buy and sell conviction NFTs as sentiment shifts, creating a real-time prediction market
- **Winners take the pool** — correct callers split the entire prize pool proportionally to their stake
- **AI-powered social layer** — an autonomous agent monitors on-chain activity and posts market insights to Twitter in real-time

---

## How It Works

```
PICK  ───>  MINT  ───>  TRADE  ───>  WIN
```

| Step | What Happens |
|------|-------------|
| **1. Pick** | Choose a match and predict: Home Win, Draw, or Away Win |
| **2. Mint** | Stake OKB (min 0.001) and receive a Conviction NFT |
| **3. Trade** | List on the orderbook or buy others' convictions before kickoff |
| **4. Win** | Match resolves, correct callers split the pool proportionally |

**Payout formula:**
```
payout = (yourStake / winningOutcomeTotal) * totalPool * 0.975
```

---

## Architecture

```
                    ┌──────────────────────────────┐
                    │       Frontend (Vercel)       │
                    │   Next.js 14 + wagmi + viem   │
                    │     Real-time on-chain reads   │
                    └──────────────┬───────────────┘
                                   │
                         X Layer Testnet (L2)
                                   │
          ┌────────────────────────┼────────────────────────┐
          │                        │                        │
┌─────────┴──────────┐  ┌─────────┴──────────┐  ┌─────────┴──────────┐
│  CallItMarket.sol  │  │   CallItNFT.sol    │  │  AI Agent (Python) │
│                    │  │                    │  │                    │
│  Match lifecycle   │  │  ERC-721 tokens    │  │  Event monitor     │
│  Minting engine    │  │  Conviction data   │  │  Claude API        │
│  Orderbook (list/  │  │  Claim tracking    │  │  Auto-tweets       │
│    buy/delist)     │  │                    │  │  (Railway 24/7)    │
│  Resolution +      │  │                    │  │                    │
│    claims          │  │                    │  │                    │
└────────────────────┘  └────────────────────┘  └────────────────────┘
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Smart Contracts** | Solidity 0.8.27, Hardhat, OpenZeppelin (AccessControl, ReentrancyGuard, ERC-721) |
| **Frontend** | Next.js 14, TypeScript, Tailwind CSS, wagmi v2, RainbowKit, viem |
| **AI Agent** | Python 3.12, web3.py, Claude API (via OpenRouter), tweepy, APScheduler |
| **Chain** | X Layer Testnet (Chain ID 1952, OKB native token) |
| **Hosting** | Vercel (frontend), Railway (AI agent) |

---

## Smart Contracts

### CallItMarket.sol
The core protocol. Manages the full lifecycle of prediction markets:

- **Match Management** — Admin creates matches with kickoff timestamps. State machine enforces `UPCOMING -> OPEN -> LIVE -> RESOLVED` with no backward transitions
- **Minting** — Users stake OKB and receive Conviction NFTs via the NFT contract. Minimum stake: 0.001 OKB
- **Orderbook** — Native list/buy/delist system. NFTs are escrowed in the contract during listing. 1% market fee on trades
- **Resolution** — Oracle role posts match results. Separate from admin to prevent conflicts of interest
- **Claims** — Winners call `claim()` to receive proportional payouts. 2.5% protocol fee on winnings
- **Dust Protection** — `totalCommitted` tracks unclaimed funds, ensuring `withdrawDust()` can never touch winner payouts

### CallItNFT.sol
ERC-721 token storing on-chain conviction data:

```solidity
struct Conviction {
    uint256 matchId;
    uint8 outcome;       // 0 = Home Win, 1 = Draw, 2 = Away Win
    uint256 stakeAmount;
    address minter;
    bool claimed;
}
```

Every NFT is a permanent on-chain record of what someone called, how much they staked, and whether they were right.

### Deployed Addresses (X Layer Testnet)

| Contract | Address |
|----------|---------|
| CallItMarket | [`0x38A0D723A606962e30A6061c109a47d2A444DC7a`](https://www.okx.com/explorer/xlayer-test/address/0x38A0D723A606962e30A6061c109a47d2A444DC7a) |
| CallItNFT | [`0x7fCB692a1404a72c3b80491E6ac9DbfB61C1Dd54`](https://www.okx.com/explorer/xlayer-test/address/0x7fCB692a1404a72c3b80491E6ac9DbfB61C1Dd54) |

---

## AI Agent

An autonomous Python agent that runs 24/7 on Railway, creating a live social layer for the protocol:

1. **Monitor** — Polls X Layer every 60 seconds for contract events (mints, trades, resolutions)
2. **Analyze** — Aggregates activity into per-match breakdowns with sentiment splits, volume, and unique minter counts
3. **Generate** — Feeds on-chain data to Claude API to produce football-analyst-style market commentary
4. **Post** — Auto-tweets insights to [@callitxq](https://x.com/callitxq) when activity threshold is met (3+ events in 30 min)

The agent's tweets are grounded in real on-chain data — pool sizes, outcome distributions, trading activity, and conviction momentum — never hallucinated stats.

---

## Frontend

A responsive Next.js app that reads all data directly from the X Layer contracts (no backend, no indexer):

- **Match Grid** — Browse all 12 group stage matches with live pool percentages and sentiment bars
- **Match Detail** — Full match view with countdown timer, outcome cards, pool totals, and mint button
- **Mint Modal** — Pick outcome, set stake amount, one-click mint via wallet
- **Orderbook** — List, buy, and delist conviction NFTs per match
- **NFT Gallery** — View all minted convictions for a match with claim status
- **Leaderboard** — Global rankings by prediction count and total staked, aggregated via multicall
- **OG Images** — Dynamic Twitter Card images generated at the edge for social sharing
- **Real Flag Images** — Country flags via flagcdn.com for all 24 teams

---

## Security

| Protection | Implementation |
|-----------|---------------|
| Reentrancy | `ReentrancyGuard` on all fund-moving functions (mint, list, buy, delist, claim) |
| Access Control | `DEFAULT_ADMIN_ROLE` for match management, separate `ORACLE_ROLE` for resolution |
| State Machine | Enforced transitions: UPCOMING->OPEN->LIVE->RESOLVED. No skipping, no going backwards |
| Oracle Separation | Only `ORACLE_ROLE` can call `postResult()`. Admin cannot force-resolve matches |
| Fund Safety | `totalCommitted` tracks unclaimed winner payouts. `withdrawDust()` can only sweep excess |
| Trade Escrow | Listed NFTs held by contract. Seller proceeds, fees, and refunds handled atomically |

---

## Project Structure

```
CALLIT/
├── contracts/
│   ├── contracts/
│   │   ├── CallItMarket.sol       # Market logic, orderbook, claims
│   │   └── CallItNFT.sol          # ERC-721 conviction tokens
│   ├── test/                      # Hardhat test suite
│   └── scripts/
│       ├── deploy.ts              # Contract deployment
│       └── seed-matches.ts        # Match creation + state setup
├── frontend/
│   ├── app/
│   │   ├── page.tsx               # Home — match grid + how it works
│   │   ├── match/[id]/page.tsx    # Match detail + mint
│   │   ├── leaderboard/page.tsx   # Global rankings
│   │   ├── receipt/page.tsx       # Twitter Card share page
│   │   └── api/og/route.tsx       # Dynamic OG image generation
│   ├── components/
│   │   ├── MatchCard.tsx          # Match preview card
│   │   ├── MintModal.tsx          # Minting interface
│   │   ├── Orderbook.tsx          # NFT trading interface
│   │   ├── NFTGallery.tsx         # Conviction browser
│   │   └── Flag.tsx               # Country flag images
│   ├── hooks/
│   │   └── useMatchData.ts        # On-chain data hook (wagmi)
│   └── lib/
│       ├── contracts.ts           # ABIs + addresses
│       ├── matches.ts             # Match metadata
│       └── wagmi.ts               # Chain + wallet config
└── agent/
    ├── agent.py                   # Scheduler + orchestration
    ├── monitor.py                 # On-chain event indexer
    ├── twitter.py                 # Tweet posting (tweepy)
    └── prompts.py                 # Claude API prompt templates
```

---

## Getting Started

### Prerequisites
- Node.js 18+
- Python 3.10+

### Contracts
```bash
cd contracts
npm install
npx hardhat compile
npx hardhat test
npx hardhat run scripts/deploy.ts --network xlayerTestnet
npx hardhat run scripts/seed-matches.ts --network xlayerTestnet
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Create `.env.local`:
```
NEXT_PUBLIC_CALLIT_NFT_ADDRESS=0x7fCB692a1404a72c3b80491E6ac9DbfB61C1Dd54
NEXT_PUBLIC_CALLIT_MARKET_ADDRESS=0x38A0D723A606962e30A6061c109a47d2A444DC7a
```

### AI Agent
```bash
cd agent
pip install -r requirements.txt
cp .env.example .env   # fill in API keys
python agent.py
```

---

## What Makes CALLIT Different

- **NFTs as predictions** — Not fungible tokens. Each conviction is unique, tradeable, and a permanent record of your call
- **Native orderbook** — No external DEX needed. Trade convictions directly in the protocol
- **Fully on-chain** — Frontend reads directly from contracts. No backend, no database, no indexer for the app
- **AI social layer** — Autonomous agent turns on-chain flow into real-time market intelligence on Twitter
- **Built for X Layer** — Low gas costs make micro-stakes viable. OKB as native currency

---

## License

MIT
