import os
import time
import tweepy
from dotenv import load_dotenv

load_dotenv()


def get_client():
    return tweepy.Client(
        consumer_key=os.getenv("TWITTER_API_KEY"),
        consumer_secret=os.getenv("TWITTER_API_SECRET"),
        access_token=os.getenv("TWITTER_ACCESS_TOKEN"),
        access_token_secret=os.getenv("TWITTER_ACCESS_SECRET"),
    )


def post_tweet(text: str) -> dict:
    client = get_client()
    max_retries = 3
    for attempt in range(max_retries):
        try:
            response = client.create_tweet(text=text[:280])
            tweet_id = response.data["id"]
            print(f"Posted tweet {tweet_id}: {text[:80]}...")
            return {"success": True, "tweet_id": tweet_id}
        except tweepy.TooManyRequests:
            wait = 60 * (attempt + 1)
            print(f"Rate limited. Waiting {wait}s...")
            time.sleep(wait)
        except tweepy.TweepyException as e:
            print(f"Twitter API error: {e}")
            return {"success": False, "error": str(e)}
    return {"success": False, "error": "Max retries exceeded"}


if __name__ == "__main__":
    result = post_tweet("CALLIT agent is live. Monitoring World Cup conviction NFTs on X Layer. #CALLIT")
    print(result)
