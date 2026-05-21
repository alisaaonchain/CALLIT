"use client";

import { useReadContract, useReadContracts } from "wagmi";
import { formatEther } from "viem";
import { useMemo } from "react";
import { CALLIT_NFT_ADDRESS, CALLIT_NFT_ABI } from "@/lib/contracts";
import { xlayerTestnet } from "@/lib/wagmi";
import Link from "next/link";

interface LeaderEntry {
  address: string;
  predictions: number;
  totalStaked: bigint;
  matchIds: Set<number>;
}

function shortenAddress(addr: string) {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

const RANK_STYLES = [
  { badge: "bg-yellow-400/20 text-yellow-400 border-yellow-400/30", icon: "🥇" },
  { badge: "bg-gray-300/20 text-gray-300 border-gray-300/30", icon: "🥈" },
  { badge: "bg-amber-600/20 text-amber-600 border-amber-600/30", icon: "🥉" },
];

export default function LeaderboardPage() {
  const { data: totalMinted } = useReadContract({
    address: CALLIT_NFT_ADDRESS,
    abi: CALLIT_NFT_ABI,
    functionName: "totalMinted",
    chainId: xlayerTestnet.id,
    query: { refetchInterval: 30_000 },
  });

  const total = Number(totalMinted ?? 0);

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

  const { leaders, totalVolume, matchCount } = useMemo(() => {
    if (!batchResults) return { leaders: [], totalVolume: 0n, matchCount: 0 };
    const map = new Map<string, LeaderEntry>();
    let vol = 0n;
    const allMatches = new Set<number>();

    for (let i = 0; i < batchResults.length; i++) {
      const result = batchResults[i];
      if (result?.status !== "success") continue;

      const conviction = result.result as any;
      const minter = (conviction.minter ?? conviction[3]) as string;
      const stakeAmount = (conviction.stakeAmount ?? conviction[2]) as bigint;
      const matchId = Number(conviction.matchId ?? conviction[0]);

      vol += stakeAmount;
      allMatches.add(matchId);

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

    return {
      leaders: Array.from(map.values()).sort((a, b) => {
        if (b.predictions !== a.predictions) return b.predictions - a.predictions;
        return Number(b.totalStaked - a.totalStaked);
      }),
      totalVolume: vol,
      matchCount: allMatches.size,
    };
  }, [batchResults]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-8 animate-fade-in">
        <Link
          href="/"
          className="text-white/30 font-mono text-xs hover:text-white transition-colors mb-4 block"
        >
          &larr; ALL MATCHES
        </Link>
        <h1 className="text-4xl font-extrabold font-condensed tracking-tight mb-2">
          LEADERBOARD
        </h1>
        <p className="text-white/40 font-mono text-sm">
          Top callers ranked by conviction NFTs minted across all matches
        </p>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 animate-slide-up">
        <div className="glass rounded-xl p-4 text-center">
          <div className="text-2xl font-bold font-condensed text-pitch">{total}</div>
          <div className="text-[10px] font-mono text-white/30 mt-1 tracking-wider">TOTAL NFTS</div>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <div className="text-2xl font-bold font-condensed text-pitch">{leaders.length}</div>
          <div className="text-[10px] font-mono text-white/30 mt-1 tracking-wider">CALLERS</div>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <div className="text-2xl font-bold font-condensed text-pitch">{matchCount}</div>
          <div className="text-[10px] font-mono text-white/30 mt-1 tracking-wider">MATCHES</div>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <div className="text-2xl font-bold font-condensed text-pitch">
            {Number(formatEther(totalVolume)).toFixed(3)}
          </div>
          <div className="text-[10px] font-mono text-white/30 mt-1 tracking-wider">TOTAL OKB</div>
        </div>
      </div>

      <div className="glass rounded-xl overflow-hidden">
        {/* Desktop header */}
        <div className="hidden sm:grid grid-cols-12 gap-4 px-6 py-3 border-b border-white/5 text-[10px] font-mono text-white/30 tracking-wider">
          <span className="col-span-1">RANK</span>
          <span className="col-span-4">WALLET</span>
          <span className="col-span-2 text-center">CALLS</span>
          <span className="col-span-2 text-center">MATCHES</span>
          <span className="col-span-3 text-right">TOTAL STAKED</span>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-white/30 font-mono text-sm">
            <div className="inline-block w-5 h-5 border-2 border-pitch/30 border-t-pitch rounded-full animate-spin mb-3" />
            <div>Loading on-chain data...</div>
          </div>
        ) : leaders.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-3 opacity-30">🏆</div>
            <p className="text-white/30 font-mono text-sm">No predictions yet</p>
            <p className="text-white/20 font-mono text-xs mt-1">
              Be the first to{" "}
              <Link href="/" className="text-pitch hover:underline">
                mint a conviction NFT
              </Link>
            </p>
          </div>
        ) : (
          leaders.map((leader, idx) => {
            const rank = idx + 1;
            const rankStyle = RANK_STYLES[idx] ?? null;

            return (
              <div key={leader.address}>
                {/* Desktop row */}
                <div className={`hidden sm:grid grid-cols-12 gap-4 px-6 py-4 border-b border-white/5 hover:bg-white/[0.03] transition-colors items-center ${rank <= 3 ? "bg-white/[0.02]" : ""}`}>
                  <span className="col-span-1">
                    {rankStyle ? (
                      <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full border text-sm font-bold ${rankStyle.badge}`}>
                        {rank}
                      </span>
                    ) : (
                      <span className="text-white/30 font-mono text-sm pl-2">#{rank}</span>
                    )}
                  </span>
                  <span className="col-span-4 font-mono text-sm text-white/70">
                    {shortenAddress(leader.address)}
                  </span>
                  <span className="col-span-2 text-center font-mono text-sm text-white/50">
                    {leader.predictions}
                  </span>
                  <span className="col-span-2 text-center font-mono text-sm text-white/50">
                    {leader.matchIds.size}
                  </span>
                  <span className="col-span-3 text-right font-mono text-sm font-bold text-pitch">
                    {Number(formatEther(leader.totalStaked)).toFixed(4)} OKB
                  </span>
                </div>

                {/* Mobile row */}
                <div className={`sm:hidden px-4 py-3 border-b border-white/5 ${rank <= 3 ? "bg-white/[0.02]" : ""}`}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-3">
                      {rankStyle ? (
                        <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full border text-xs font-bold ${rankStyle.badge}`}>
                          {rank}
                        </span>
                      ) : (
                        <span className="text-white/30 font-mono text-xs w-7 text-center">#{rank}</span>
                      )}
                      <span className="font-mono text-xs text-white/70">
                        {shortenAddress(leader.address)}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-bold text-pitch">
                      {Number(formatEther(leader.totalStaked)).toFixed(4)} OKB
                    </span>
                  </div>
                  <div className="flex items-center gap-3 ml-10 text-[10px] font-mono text-white/40">
                    <span>{leader.predictions} calls</span>
                    <span className="w-1 h-1 rounded-full bg-white/20" />
                    <span>{leader.matchIds.size} matches</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="text-center mt-6 text-white/20 font-mono text-[10px] tracking-wider">
        LIVE ON-CHAIN DATA FROM X LAYER TESTNET &middot; UPDATES EVERY 30S
      </div>
    </div>
  );
}
