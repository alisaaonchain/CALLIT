# CALLIT — World Cup Conviction NFT Market

**OKX X Cup Hackathon Submission**

CALLIT is a World Cup 2026 prediction protocol on X Layer. Users mint Conviction NFTs predicting match outcomes, trade them peer-to-peer on a live orderbook during matches, and winning NFTs split the prize pool at full time.

## How It Works

1. **Mint** — Connect your wallet, pick a match, choose Home Win / Draw / Away Win, stake OKB
2. **Trade** — NFTs are tradeable on CALLIT's native orderbook. Prices reflect crowd sentiment
3. **Resolve** — Oracle posts the final score. Winning NFTs become redeemable
4. **Claim** — Winners call `claim()` to receive their share minus 2.5% protocol fee

## Tech Stack

- **Smart Contracts**: Solidity 0.8.27, Hardhat, OpenZeppelin
- **Frontend**: Next.js 14, TypeScript, Tailwind CSS, wagmi v2, RainbowKit
- **AI Agent**: Python, web3.py, Claude API, tweepy
- **Network**: X Layer (Chain ID: 196)

## Contract Addresses

| Contract | Address |
|---|---|
| CallItNFT | `TBD` |
| CallItMarket | `TBD` |

## Live Link

`TBD`

## Quick Start

### Contracts
```bash
cd contracts
npm install
npx hardhat compile
npx hardhat test
npx hardhat run scripts/deploy.ts --network xlayerTestnet
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env.local  # fill in contract addresses
npm run dev
```

### AI Agent
```bash
cd agent
pip install -r requirements.txt
cp .env.example .env  # fill in API keys
python agent.py
```

## Key Features

- **Composable NFTs** — predictions are tradeable, not locked
- **Live Orderbook** — buy/sell pressure as sentiment signal
- **AI Agent** — monitors on-chain data and posts crowd wisdom to X
- **Low Stakes** — X Layer's low gas enables $1-5 positions

## Team

Built for the OKX X Cup Hackathon

[@XLayerOfficial](https://twitter.com/XLayerOfficial)
