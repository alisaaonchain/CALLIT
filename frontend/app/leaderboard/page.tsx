"use client";

import { useReadContract, useReadContracts } from "wagmi";
import { formatEther } from "viem";
import { useMemo } from "react";
import { CALLIT_NFT_ADDRESS, CALLIT_NFT_ABI, CALLIT_MARKET_ADDRESS, CALLIT_MARKET_ABI } from "@/lib/contracts";
import { xlayerTestnet } from "@/lib/wagmi";
import { MATCHES } from "@/lib/matches";

interface LeaderEntry {
  address: string;
  predictions: number;
  totalStaked: bigint;
  matchIds: Set<number>;
}

function shortenAddress(addr: string) {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export default function LeaderboardPage() {
  // Get total minted
  const { data: totalMinted } = useReadContract({
    address: CALLIT_NFT_ADDRESS,
    abi: CALLIT_NFT_ABI,
    functionName: "totalMinted",
    chainId: xlayerTestnet.id,
    query: { refetchInterval: 30_000 },
  });

  const total = Number(totalMinted ?? 0);

  // Batch read conviction data for all tokens
  const contracts = useMemo(() => {
    if (total === 0) return [];
    const calls: any[] = [];
    for (let i = 0; i < total; i++) {
      calls.push({
        address: CALLIT_NFT_ADDRESS,
        abi: CALLIT_NFT_ABI,
        functionName: "getConviction",
        args: [BigInt(i)],
        chainId: xlayerTestnet.id,
      });
    }
    return calls;
  }, [total]);

  const { data: batchResults, isLoading } = useReadContracts({
    contracts,
    query: { enabled: total > 0, refetchInterval: 30_000 },
  });

  // Aggregate by address
  const leaders = useMemo(() => {
    if (!batchResults) return [];
    const map = new Map<string, LeaderEntry>();

    for (let i = 0; i < batchResults.length; i++) {
      const result = batchResults[i];
      if (result?.status !== "success") continue;

      const conviction = result.result as any;
      const minter = (conviction.minter ?? conviction[3]) as string;
      const stakeAmount = (conviction.stakeAmount ?? conviction[2]) as bigint;
      const matchId = Number(conviction.matchId ?? conviction[0]);

      const existing = map.get(minter.toLowerCase()) ?? {
        address: minter,
        predictions: 0,
        totalStaked: 0n,
        matchIds: new Set<number>(),
      };

      existing.predictions += 1;
      existing.totalStaked += stakeAmount;
      existing.matchIds.add(matchId);
      map.set(minter.toLowerCase(), existing);
    }

    return Array.from(map.values())
      .sort((a, b) => {
        // Sort by predictions first, then by total staked
        if (b.predictions !== a.predictions) return b.predictions - a.predictions;
        return Number(b.totalStaked - a.totalStaked);
      });
  }, [batchResults]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-4xl font-extrabold font-condensed tracking-tight mb-2">
          LEADERBOARD
        </h1>
        <p className="text-white/40 font-mono text-sm">
          Top callers ranked by conviction NFTs minted across all matches
        </p>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="glass rounded-xl p-4 text-center">
          <div className="text-2xl font-bold font-condensed text-pitch">{total}</div>
          <div className="text-xs font-mono text-white/30 mt-1">TOTAL NFTS</div>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <div className="text-2xl font-bold font-condensed text-pitch">{leaders.length}</div>
          <div className="text-xs font-mono text-white/30 mt-1">UNIQUE CALLERS</div>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <div className="text-2xl font-bold font-condensed text-pitch">
            {leaders.reduce((sum, l) => sum + l.matchIds.size, 0)}
          </div>
          <div className="text-xs font-mono text-white/30 mt-1">MATCH BETS</div>
        </div>
      </div>

      <div className="glass rounded-xl overflow-hidden">
        {/* Desktop header */}
        <div className="hidden sm:grid grid-cols-5 gap-4 px-6 py-3 border-b border-white/5 text-xs font-mono text-white/30">
          <span>RANK</span>
          <span className="col-span-2">WALLET</span>
          <span className="text-center">CALLS</span>
          <span className="text-right">TOTAL STAKED</span>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-white/30 font-mono text-sm">
            Loading on-chain data...
          </div>
        ) : leaders.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-white/30 font-mono text-sm">No predictions yet</p>
            <p className="text-white/20 font-mono text-xs mt-1">Be the first to mint a conviction NFT</p>
          </div>
        ) : (
          leaders.map((leader, idx) => {
            const rank = idx + 1;
            return (
              <div key={leader.address}>
                {/* Desktop row */}
                <div className="hidden sm:grid grid-cols-5 gap-4 px-6 py-4 border-b border-white/5 hover:bg-white/5 transition-colors items-center">
                  <span
                    className={`font-condensed font-bold text-lg ${
                      rank === 1
                        ? "text-yellow-400"
                        : rank === 2
                          ? "text-gray-300"
                          : rank === 3
                            ? "text-amber-600"
                            : "text-white/40"
                    }`}
                  >
                    #{rank}
                  </span>
                  <span className="col-span-2 font-mono text-sm text-white/70">
                    {shortenAddress(leader.address)}
                  </span>
                  <span className="text-center font-mono text-sm text-white/50">
                    {leader.predictions}
                  </span>
                  <span className="text-right font-mono text-sm font-bold text-pitch">
                    {Number(formatEther(leader.totalStaked)).toFixed(4)} OKB
                  </span>
                </div>
                {/* Mobile row */}
                <div className="sm:hidden px-4 py-3 border-b border-white/5">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-condensed font-bold ${
                          rank === 1
                            ? "text-yellow-400"
                            : rank === 2
                              ? "text-gray-300"
                              : rank === 3
                                ? "text-amber-600"
                                : "text-white/40"
                        }`}
                      >
                        #{rank}
                      </span>
                      <span className="font-mono text-xs text-white/70">
                        {shortenAddress(leader.address)}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-bold text-pitch">
                      {Number(formatEther(leader.totalStaked)).toFixed(4)} OKB
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-mono text-white/40">
                    <span>{leader.predictions} calls</span>
                    <span>{leader.matchIds.size} matches</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="text-center mt-8 text-white/20 font-mono text-xs">
        Live on-chain data from X Layer Testnet. Updates every 30s.
      </div>
    </div>
  );
}
