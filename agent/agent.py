import json
import os
from apscheduler.schedulers.blocking import BlockingScheduler
from dotenv import load_dotenv
import anthropic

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
    except Exception as e:
        print(f"[poll] Error: {e}")


def generate_tweet(stats: dict) -> str | None:
    api_key = os.getenv("ANTHROPIC_API_KEY")
    if not api_key:
        print("[agent] No ANTHROPIC_API_KEY set")
        return None

    client = anthropic.Anthropic(api_key=api_key)
    stats_json = json.dumps(stats, indent=2)

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=300,
        system=SYSTEM_PROMPT.format(stats_json=stats_json),
        messages=[{"role": "user", "content": USER_PROMPT.format(stats_json=stats_json)}],
    )

    tweet = response.content[0].text.strip()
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

    poll_job()
    print("[agent] Starting scheduler...")
    scheduler.start()


if __name__ == "__main__":
    main()
