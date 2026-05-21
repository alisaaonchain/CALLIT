import json
import os
from apscheduler.schedulers.blocking import BlockingScheduler
from dotenv import load_dotenv
import requests

from monitor import init_db, get_stats, poll_events, RPC_URL, MARKET_ADDRESS
from twitter import post_tweet
from prompts import SYSTEM_PROMPT, USER_PROMPT
from web3 import Web3

load_dotenv()

CONFIDENCE_THRESHOLD = 3

w3 = Web3(Web3.HTTPProvider(RPC_URL))
conn = init_db(check_same_thread=False)


def poll_job():
    try:
        events = poll_events(w3, conn)
        if events:
            print(f"[poll] {len(events)} new events ingested")
        else:
            current = w3.eth.block_number
            print(f"[poll] No new events (block {current})")
    except Exception as e:
        print(f"[poll] Error: {e}")
        import traceback
        traceback.print_exc()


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
    if len(tweet) > 280:
        tweet = tweet[:277] + "..."
    return tweet


def tweet_job():
    try:
        stats = get_stats(conn, since_minutes=30)
        event_count = stats["total_mints"] + stats["total_trades"] + stats["matches_resolved"]

        if event_count < CONFIDENCE_THRESHOLD:
            print(f"[agent] Only {event_count} events in last 30min, skipping tweet")
            return

        print(f"[agent] Generating tweet from {event_count} events...")
        tweet = generate_tweet(stats)
        if tweet:
            print(f"[agent] Generated: {tweet}")
            result = post_tweet(tweet)
            print(f"[agent] Post result: {result}")
    except Exception as e:
        print(f"[agent] Error: {e}")


def main():
    print("=" * 60)
    print("CALLIT AI Agent")
    print(f"RPC: {RPC_URL}")
    print(f"Market: {MARKET_ADDRESS}")
    print("=" * 60)

    if not MARKET_ADDRESS:
        print("CALLIT_MARKET_ADDRESS not set. Exiting.")
        return

    if not w3.is_connected():
        print("Failed to connect to RPC. Exiting.")
        return

    scheduler = BlockingScheduler()
    scheduler.add_job(poll_job, "interval", minutes=1, id="poll")
    scheduler.add_job(tweet_job, "interval", minutes=30, id="tweet")

    # Run poll immediately to catch up on recent blocks
    print("[agent] Initial poll to catch up...")
    poll_job()

    # Also run tweet check right away
    print("[agent] Initial tweet check...")
    tweet_job()

    print("[agent] Starting scheduler...")
    scheduler.start()


if __name__ == "__main__":
    main()
