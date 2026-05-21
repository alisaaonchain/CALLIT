import json
import sqlite3
import time
import os
from web3 import Web3
from dotenv import load_dotenv

load_dotenv()

RPC_URL = os.getenv("XLAYER_RPC_URL", "https://testrpc.xlayer.tech/terigon")
MARKET_ADDRESS = os.getenv("CALLIT_MARKET_ADDRESS", "")
POLL_INTERVAL = int(os.getenv("POLL_INTERVAL_SECONDS", "60"))

MARKET_EVENTS = {
    "ConvictionMinted": "0x" + Web3.keccak(text="ConvictionMinted(uint256,uint8,uint256,address,uint256)").hex(),
    "NFTListed": "0x" + Web3.keccak(text="NFTListed(uint256,uint256,address)").hex(),
    "NFTPurchased": "0x" + Web3.keccak(text="NFTPurchased(uint256,uint256,address,address)").hex(),
    "MatchResolved": "0x" + Web3.keccak(text="MatchResolved(uint256,uint8)").hex(),
}

DB_PATH = os.path.join(os.path.dirname(__file__), "events.db")


def init_db(check_same_thread=True):
    conn = sqlite3.connect(DB_PATH, check_same_thread=check_same_thread)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            block_number INTEGER,
            tx_hash TEXT,
            event_type TEXT,
            data TEXT,
            timestamp INTEGER
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS state (
            key TEXT PRIMARY KEY,
            value TEXT
        )
    """)
    conn.commit()
    return conn


def get_last_block(conn):
    row = conn.execute("SELECT value FROM state WHERE key='last_block'").fetchone()
    return int(row[0]) if row else None


def set_last_block(conn, block):
    conn.execute(
        "INSERT OR REPLACE INTO state (key, value) VALUES ('last_block', ?)",
        (str(block),)
    )
    conn.commit()


def decode_conviction_minted(log):
    match_id = int(log["topics"][1], 16)
    minter = "0x" + log["topics"][2][26:]
    data = log["data"][2:]
    outcome = int(data[0:64], 16)
    stake = int(data[64:128], 16)
    token_id = int(data[128:192], 16)
    return {
        "matchId": match_id,
        "outcome": outcome,
        "stakeAmount": str(stake),
        "minter": minter,
        "tokenId": token_id,
    }


def decode_nft_listed(log):
    token_id = int(log["topics"][1], 16)
    seller = "0x" + log["topics"][2][26:]
    data = log["data"][2:]
    price = int(data[0:64], 16)
    return {"tokenId": token_id, "price": str(price), "seller": seller}


def decode_nft_purchased(log):
    token_id = int(log["topics"][1], 16)
    buyer = "0x" + log["topics"][2][26:]
    seller = "0x" + log["topics"][3][26:]
    data = log["data"][2:]
    price = int(data[0:64], 16)
    return {"tokenId": token_id, "price": str(price), "buyer": buyer, "seller": seller}


def decode_match_resolved(log):
    match_id = int(log["topics"][1], 16)
    data = log["data"][2:]
    outcome = int(data[0:64], 16)
    return {"matchId": match_id, "winningOutcome": outcome}


DECODERS = {
    MARKET_EVENTS["ConvictionMinted"]: ("ConvictionMinted", decode_conviction_minted),
    MARKET_EVENTS["NFTListed"]: ("NFTListed", decode_nft_listed),
    MARKET_EVENTS["NFTPurchased"]: ("NFTPurchased", decode_nft_purchased),
    MARKET_EVENTS["MatchResolved"]: ("MatchResolved", decode_match_resolved),
}


BATCH_SIZE = 100  # X Layer testnet RPC limit is ~100-200 blocks


def poll_events(w3, conn):
    if not MARKET_ADDRESS:
        return []

    last_block = get_last_block(conn)
    current_block = w3.eth.block_number

    if last_block is None:
        # Look back ~2 hours of blocks (~1 block/sec on X Layer)
        last_block = max(current_block - 7200, 0)
        print(f"[poll] First run — scanning from block {last_block} to {current_block} ({current_block - last_block} blocks)")

    if current_block <= last_block:
        return []

    all_events = []
    scan_from = last_block + 1

    # Chunk through blocks in safe batch sizes
    while scan_from <= current_block:
        to_block = min(scan_from + BATCH_SIZE, current_block)

        try:
            logs = w3.eth.get_logs({
                "fromBlock": scan_from,
                "toBlock": to_block,
                "address": Web3.to_checksum_address(MARKET_ADDRESS),
            })
        except Exception as e:
            print(f"[poll] get_logs error for blocks {scan_from}-{to_block}: {e}")
            break

        block_ts_cache = {}
        for log in logs:
            topic0 = log["topics"][0].hex() if isinstance(log["topics"][0], bytes) else log["topics"][0]
            if topic0 in DECODERS:
                event_name, decoder = DECODERS[topic0]
                raw_log = {
                    "topics": [t.hex() if isinstance(t, bytes) else t for t in log["topics"]],
                    "data": log["data"].hex() if isinstance(log["data"], bytes) else log["data"],
                }
                decoded = decoder(raw_log)
                blk_num = log["blockNumber"]
                if blk_num not in block_ts_cache:
                    block_ts_cache[blk_num] = w3.eth.get_block(blk_num)["timestamp"]
                timestamp = block_ts_cache[blk_num]

                conn.execute(
                    "INSERT INTO events (block_number, tx_hash, event_type, data, timestamp) VALUES (?, ?, ?, ?, ?)",
                    (log["blockNumber"], log["transactionHash"].hex(), event_name, json.dumps(decoded), timestamp)
                )
                all_events.append({"type": event_name, "data": decoded, "timestamp": timestamp})

        set_last_block(conn, to_block)
        conn.commit()
        scan_from = to_block + 1

    return all_events


MATCH_NAMES = {
    0: "Mexico vs Colombia",
    1: "USA vs Morocco",
    2: "Argentina vs Peru",
    3: "Brazil vs Serbia",
    4: "England vs Denmark",
    5: "France vs Australia",
    6: "Germany vs Japan",
    7: "Spain vs Netherlands",
    8: "Portugal vs Canada",
    9: "Italy vs South Korea",
    10: "Nigeria vs Senegal",
    11: "Uruguay vs Croatia",
}

OUTCOME_LABELS = ["Home Win", "Draw", "Away Win"]


def get_stats(conn, since_minutes=30):
    cutoff = int(time.time()) - since_minutes * 60
    rows = conn.execute(
        "SELECT event_type, data, timestamp FROM events WHERE timestamp > ? ORDER BY timestamp DESC",
        (cutoff,)
    ).fetchall()

    stats = {
        "total_mints": 0,
        "total_trades": 0,
        "total_volume_wei": 0,
        "matches_resolved": 0,
        "recent_events": [],
        "match_breakdown": {},
        "unique_minters": set(),
    }

    for event_type, data_str, ts in rows:
        data = json.loads(data_str)
        if event_type == "ConvictionMinted":
            stats["total_mints"] += 1
            stats["total_volume_wei"] += int(data.get("stakeAmount", 0))
            stats["unique_minters"].add(data.get("minter", ""))

            # Per-match breakdown
            match_id = data.get("matchId", -1)
            match_name = MATCH_NAMES.get(match_id, f"Match {match_id}")
            if match_name not in stats["match_breakdown"]:
                stats["match_breakdown"][match_name] = {"mints": 0, "outcomes": [0, 0, 0], "volume_wei": 0}
            mb = stats["match_breakdown"][match_name]
            mb["mints"] += 1
            mb["volume_wei"] += int(data.get("stakeAmount", 0))
            outcome = data.get("outcome", 0)
            if 0 <= outcome <= 2:
                mb["outcomes"][outcome] += 1

        elif event_type == "NFTPurchased":
            stats["total_trades"] += 1
            stats["total_volume_wei"] += int(data.get("price", 0))
        elif event_type == "MatchResolved":
            stats["matches_resolved"] += 1
        stats["recent_events"].append({"type": event_type, "data": data, "timestamp": ts})

    stats["total_volume_okb"] = round(stats["total_volume_wei"] / 1e18, 4)
    stats["unique_minter_count"] = len(stats["unique_minters"])
    stats.pop("unique_minters")  # not JSON serializable

    # Add readable outcome labels to match breakdown
    for match_name, mb in stats["match_breakdown"].items():
        mb["volume_okb"] = round(mb["volume_wei"] / 1e18, 4)
        mb["sentiment"] = {OUTCOME_LABELS[i]: mb["outcomes"][i] for i in range(3)}
        mb.pop("outcomes")
        mb.pop("volume_wei")

    return stats


def run_monitor():
    if not MARKET_ADDRESS:
        print("CALLIT_MARKET_ADDRESS not set. Exiting.")
        return

    w3 = Web3(Web3.HTTPProvider(RPC_URL))
    if not w3.is_connected():
        print(f"Failed to connect to {RPC_URL}")
        return

    print(f"Connected to X Layer. Chain ID: {w3.eth.chain_id}")
    print(f"Monitoring market at: {MARKET_ADDRESS}")

    conn = init_db()
    while True:
        try:
            events = poll_events(w3, conn)
            if events:
                print(f"Found {len(events)} new events")
                for e in events:
                    print(f"  {e['type']}: {json.dumps(e['data'], indent=2)}")
        except Exception as e:
            print(f"Error polling: {e}")
        time.sleep(POLL_INTERVAL)


if __name__ == "__main__":
    run_monitor()
