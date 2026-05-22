import json
import os
import random
from apscheduler.schedulers.blocking import BlockingScheduler
from dotenv import load_dotenv
import requests
from web3 import Web3

from twitter import post_tweet
from prompts import SYSTEM_PROMPT, USER_PROMPT

load_dotenv()

RPC_URL = os.getenv("XLAYER_RPC_URL", "https://testrpc.xlayer.tech/terigon")
MARKET_ADDRESS = os.getenv("CALLIT_MARKET_ADDRESS", "")
TWEET_INTERVAL = int(os.getenv("TWEET_INTERVAL_MINUTES", "180"))

MARKET_ABI = [
    {"inputs": [{"name": "matchId", "type": "uint256"}], "name": "getMatch",
     "outputs": [{"components": [
         {"name": "state", "type": "uint8"}, {"name": "winningOutcome", "type": "uint8"},
         {"name": "totalPool", "type": "uint256"}, {"name": "outcomeTotals", "type": "uint256[3]"},
         {"name": "kickoffTime", "type": "uint256"}, {"name": "exists", "type": "bool"},
     ], "name": "", "type": "tuple"}], "stateMutability": "view", "type": "function"},
    {"inputs": [], "name": "matchCount",
     "outputs": [{"name": "", "type": "uint256"}], "stateMutability": "view", "type": "function"},
]

NFT_ABI = [
    {"inputs": [], "name": "totalMinted",
     "outputs": [{"name": "", "type": "uint256"}], "stateMutability": "view", "type": "function"},
]

NFT_ADDRESS = os.getenv("CALLIT_NFT_ADDRESS", "0x7fCB692a1404a72c3b80491E6ac9DbfB61C1Dd54")

MATCH_NAMES = {
    0: "Mexico vs Colombia", 1: "USA vs Morocco", 2: "Argentina vs Peru",
    3: "Brazil vs Serbia", 4: "England vs Denmark", 5: "France vs Australia",
    6: "Germany vs Japan", 7: "Spain vs Netherlands", 8: "Portugal vs Canada",
    9: "Italy vs South Korea", 10: "Nigeria vs Senegal", 11: "Uruguay vs Croatia",
}
OUTCOME_LABELS = ["Home Win", "Draw", "Away Win"]
STATE_LABELS = ["UPCOMING", "OPEN", "LIVE", "RESOLVED"]

w3 = Web3(Web3.HTTPProvider(RPC_URL))


def get_live_stats() -> dict:
    """Read all match data directly from the contract."""
    market = w3.eth.contract(
        address=Web3.to_checksum_address(MARKET_ADDRESS), abi=MARKET_ABI
    )
    nft = w3.eth.contract(
        address=Web3.to_checksum_address(NFT_ADDRESS), abi=NFT_ABI
    )

    count = market.functions.matchCount().call()
    total_minted = nft.functions.totalMinted().call()

    stats = {
        "total_matches": count,
        "total_nfts_minted": total_minted,
        "total_volume_okb": 0,
        "open_matches": 0,
        "live_matches": 0,
        "resolved_matches": 0,
        "match_breakdown": {},
        "hottest_match": None,
        "most_lopsided": None,
    }

    hottest_pool = 0
    biggest_skew = 0

    for i in range(count):
        try:
            m = market.functions.getMatch(i).call()
        except Exception:
            continue

        state = m[0]
        pool = m[2]
        totals = m[3]
        name = MATCH_NAMES.get(i, f"Match {i}")
        pool_okb = pool / 1e18

        if state == 1:
            stats["open_matches"] += 1
        elif state == 2:
            stats["live_matches"] += 1
        elif state == 3:
            stats["resolved_matches"] += 1

        stats["total_volume_okb"] += pool_okb

        if pool > 0:
            sentiment = {}
            for j in range(3):
                val = totals[j] / 1e18
                pct = round((totals[j] / pool) * 100) if pool > 0 else 0
                sentiment[OUTCOME_LABELS[j]] = {"okb": round(val, 4), "pct": pct}

            stats["match_breakdown"][name] = {
                "state": STATE_LABELS[state] if state < 4 else "UNKNOWN",
                "volume_okb": round(pool_okb, 4),
                "sentiment": sentiment,
            }

            if pool_okb > hottest_pool:
                hottest_pool = pool_okb
                stats["hottest_match"] = name

            # Find most lopsided (highest single outcome %)
            max_pct = max(sentiment[l]["pct"] for l in OUTCOME_LABELS)
            if max_pct > biggest_skew and max_pct > 50:
                biggest_skew = max_pct
                dominant = [l for l in OUTCOME_LABELS if sentiment[l]["pct"] == max_pct][0]
                stats["most_lopsided"] = {"match": name, "outcome": dominant, "pct": max_pct}

    stats["total_volume_okb"] = round(stats["total_volume_okb"], 4)
    return stats


def generate_tweet(stats: dict) -> str | None:
    api_key = os.getenv("OPENROUTER_API_KEY")
    if not api_key:
        print("[agent] No OPENROUTER_API_KEY set")
        return None

    model = os.getenv("OPENROUTER_MODEL", "anthropic/claude-sonnet-4")
    stats_json = json.dumps(stats, indent=2)

    response = requests.post(
        "https://openrouter.ai/api/v1/chat/completions",
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
        json={
            "model": model,
            "max_tokens": 300,
            "temperature": 0.9,  # More variety
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT.format(stats_json=stats_json)},
                {"role": "user", "content": USER_PROMPT.format(stats_json=stats_json)},
            ],
        },
    )

    if response.status_code != 200:
        print(f"[agent] OpenRouter error {response.status_code}: {response.text[:200]}")
        return None

    data = response.json()
    tweet = data["choices"][0]["message"]["content"].strip()
    # Remove quotes if the model wrapped it
    if tweet.startswith('"') and tweet.endswith('"'):
        tweet = tweet[1:-1]
    # Trim to make room for link
    if len(tweet) > 220:
        tweet = tweet[:217] + "..."

    # Append market link
    tweet = f"{tweet}\n\nhttps://callitt.vercel.app"
    return tweet


def tweet_job():
    try:
        print(f"[agent] Reading live on-chain data...")
        stats = get_live_stats()
        print(f"[agent] {stats['total_matches']} matches | {stats['total_nfts_minted']} NFTs | {stats['total_volume_okb']} OKB volume")

        print(f"[agent] Generating tweet...")
        tweet = generate_tweet(stats)
        if tweet:
            print(f"[agent] Tweet: {tweet}")
            result = post_tweet(tweet)
            print(f"[agent] Result: {result}")
        else:
            print("[agent] Failed to generate tweet")
    except Exception as e:
        print(f"[agent] Error: {e}")
        import traceback
        traceback.print_exc()


def main():
    print("=" * 60)
    print("CALLIT AI Agent — Always-On Mode")
    print(f"RPC: {RPC_URL}")
    print(f"Market: {MARKET_ADDRESS}")
    print(f"Tweet interval: {TWEET_INTERVAL} minutes")
    print("=" * 60)

    if not MARKET_ADDRESS:
        print("CALLIT_MARKET_ADDRESS not set. Exiting.")
        return

    if not w3.is_connected():
        print("Failed to connect to RPC. Exiting.")
        return

    scheduler = BlockingScheduler()
    scheduler.add_job(tweet_job, "interval", minutes=TWEET_INTERVAL, id="tweet")

    # Post immediately on startup
    print("[agent] Posting first tweet...")
    tweet_job()

    print(f"[agent] Scheduler running — tweeting every {TWEET_INTERVAL}min")
    scheduler.start()


if __name__ == "__main__":
    main()
