"use client";

import { useAccount, useReadContract, useReadContracts } from "wagmi";
import { formatEther } from "viem";
import { useMemo } from "react";
import { CALLIT_NFT_ADDRESS, CALLIT_NFT_ABI, CALLIT_MARKET_ADDRESS, CALLIT_MARKET_ABI } from "@/lib/contracts";
import { xlayerTestnet } from "@/lib/wagmi";
import { MATCHES, getMatchByContractId } from "@/lib/matches";
import { Flag } from "@/components/Flag";
import Link from "next/link";

const OUTCOME_LABELS = ["Home Win", "Draw", "Away Win"];
const OUTCOME_COLORS = ["text-pitch", "text-white/60", "text-red-400"];
const OUTCOME_BG = [
  "border-pitch/30 bg-pitch/5",
  "border-white/20 bg-white/5",
  "border-red-500/30 bg-red-500/5",
];

interface MyNFT {
  tokenId: number;
  matchId: number;
  outcome: number;
  stakeAmount: bigint;
  claimed: boolean;
  minter: string;
}

export default function PredictionsPage() {
  const { address, isConnected } = useAccount();

  const { data: totalMinted } = useReadContract({
    address: CALLIT_NFT_ADDRESS,
    abi: CALLIT_NFT_ABI,
    functionName: "totalMinted",
    chainId: xlayerTestnet.id,
    query: { refetchInterval: 15_000 },
  });

  const total = Number(totalMinted ?? 0);

  const contracts = useMemo(() => {
    if (total === 0) return [];
    const calls: any[] = [];
    for (let i = 0; i < total; i++) {
      calls.push({
        address: CALLIT_NFT_ADDRESS,
        abi: CALLIT_NFT_ABI,
        functionName: "ownerOf",
        args: [BigInt(i)],
        chainId: xlayerTestnet.id,
      });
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

  // Also get match states
  const matchContracts = useMemo(() => {
    return MATCHES.map((m) => ({
      address: CALLIT_MARKET_ADDRESS,
      abi: CALLIT_MARKET_ABI,
      functionName: "getMatch",
      args: [BigInt(m.contractMatchId)],
      chainId: xlayerTestnet.id,
    }));
  }, []);

  const { data: batchResults, isLoading } = useReadContracts({
    contracts,
    query: { enabled: total > 0 && isConnected, refetchInterval: 15_000 },
  });

  const { data: matchResults } = useReadContracts({
    contracts: matchContracts,
    query: { refetchInterval: 30_000 },
  });

  const matchStates = useMemo(() => {
    const map: Record<number, { state: number; winningOutcome: number }> = {};
    if (!matchResults) return map;
    MATCHES.forEach((m, idx) => {
      const result = matchResults[idx];
      if (result?.status === "success") {
        const data = result.result as any;
        map[m.contractMatchId] = {
          state: Number(data.state ?? data[0]),
          winningOutcome: Number(data.winningOutcome ?? data[1]),
        };
      }
    });
    return map;
  }, [matchResults]);

  const myNFTs = useMemo(() => {
    if (!batchResults || !address) return [];
    const nfts: MyNFT[] = [];
    for (let i = 0; i < total; i++) {
      const ownerResult = batchResults[i * 2];
      const convictionResult = batchResults[i * 2 + 1];
      if (ownerResult?.status !== "success" || convictionResult?.status !== "success") continue;
      const owner = ownerResult.result as string;
      const conviction = convictionResult.result as any;
      if (owner.toLowerCase() === address.toLowerCase()) {
        nfts.push({
          tokenId: i,
          matchId: Number(conviction.matchId ?? conviction[0]),
          outcome: Number(conviction.outcome ?? conviction[1]),
          stakeAmount: (conviction.stakeAmount ?? conviction[2]) as bigint,
          minter: (conviction.minter ?? conviction[3]) as string,
          claimed: (conviction.claimed ?? conviction[4]) as boolean,
        });
      }
    }
    return nfts;
  }, [batchResults, address, total]);

  // Group by match
  const grouped = useMemo(() => {
    const map = new Map<number, MyNFT[]>();
    for (const nft of myNFTs) {
      const existing = map.get(nft.matchId) ?? [];
      existing.push(nft);
      map.set(nft.matchId, existing);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [myNFTs]);

  const totalStaked = myNFTs.reduce((sum, n) => sum + n.stakeAmount, 0n);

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
          MY PREDICTIONS
        </h1>
        <p className="text-white/40 font-mono text-sm">
          All your conviction NFTs across every match
        </p>
      </div>

      {!isConnected ? (
        <div className="glass rounded-xl p-12 text-center animate-fade-in">
          <div className="text-5xl mb-4 opacity-30">🔗</div>
          <p className="text-white/40 font-mono text-sm mb-2">Connect your wallet to view your predictions</p>
        </div>
      ) : isLoading ? (
        <div className="glass rounded-xl p-12 text-center">
          <div className="inline-block w-6 h-6 border-2 border-pitch/30 border-t-pitch rounded-full animate-spin mb-3" />
          <p className="text-white/30 font-mono text-sm">Loading your NFTs...</p>
        </div>
      ) : myNFTs.length === 0 ? (
        <div className="glass rounded-xl p-12 text-center animate-fade-in">
          <div className="text-5xl mb-4 opacity-30">🎯</div>
          <p className="text-white/40 font-mono text-sm mb-2">No predictions yet</p>
          <Link href="/" className="text-pitch font-mono text-sm hover:underline">
            Browse matches and mint your first conviction
          </Link>
        </div>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3 mb-6 animate-slide-up">
            <div className="glass rounded-xl p-4 text-center">
              <div className="text-2xl font-bold font-condensed text-pitch">{myNFTs.length}</div>
              <div className="text-[10px] font-mono text-white/30 mt-1 tracking-wider">NFTS HELD</div>
            </div>
            <div className="glass rounded-xl p-4 text-center">
              <div className="text-2xl font-bold font-condensed text-pitch">{grouped.length}</div>
              <div className="text-[10px] font-mono text-white/30 mt-1 tracking-wider">MATCHES</div>
            </div>
            <div className="glass rounded-xl p-4 text-center">
              <div className="text-2xl font-bold font-condensed text-pitch">
                {Number(formatEther(totalStaked)).toFixed(3)}
              </div>
              <div className="text-[10px] font-mono text-white/30 mt-1 tracking-wider">OKB STAKED</div>
            </div>
          </div>

          {/* Grouped NFTs */}
          <div className="space-y-4 animate-fade-in">
            {grouped.map(([matchId, nfts]) => {
              const match = getMatchByContractId(matchId);
              const mState = matchStates[matchId];
              const stateLabels = ["UPCOMING", "OPEN", "LIVE", "RESOLVED"];
              const stateLabel = mState ? stateLabels[mState.state] : "...";

              return (
                <div key={matchId} className="glass rounded-xl overflow-hidden">
                  {/* Match header */}
                  <Link href={match ? `/match/${match.id}` : "/"}>
                    <div className="px-5 py-4 border-b border-white/5 hover:bg-white/[0.03] transition-colors cursor-pointer">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {match && <Flag team={match.homeTeam} size="sm" />}
                          <span className="font-bold font-condensed tracking-wide">
                            {match ? `${match.homeTeam} vs ${match.awayTeam}` : `Match ${matchId}`}
                          </span>
                          {match && <Flag team={match.awayTeam} size="sm" />}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`text-xs font-mono font-bold ${
                            stateLabel === "OPEN" || stateLabel === "LIVE" ? "text-pitch" : "text-white/30"
                          }`}>
                            {stateLabel}
                          </span>
                          {match && (
                            <span className="text-xs font-mono text-white/20">
                              GROUP {match.group}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>

                  {/* NFT rows */}
                  <div className="divide-y divide-white/5">
                    {nfts.map((nft) => {
                      const isResolved = mState?.state === 3;
                      const isWinner = isResolved && nft.outcome === mState.winningOutcome;
                      const isLoser = isResolved && !isWinner;
                      const outcomeLabel = match
                        ? nft.outcome === 0
                          ? `${match.homeTeam} Win`
                          : nft.outcome === 1
                            ? "Draw"
                            : `${match.awayTeam} Win`
                        : OUTCOME_LABELS[nft.outcome];

                      return (
                        <div
                          key={nft.tokenId}
                          className={`px-5 py-3 flex items-center justify-between ${
                            isWinner ? "bg-pitch/5" : isLoser ? "bg-red-500/5 opacity-60" : ""
                          }`}
                        >
                          <div className="flex items-center gap-4">
                            <span className="text-xs font-mono text-white/30">#{nft.tokenId}</span>
                            <span className={`font-bold font-condensed text-sm ${OUTCOME_COLORS[nft.outcome]}`}>
                              {outcomeLabel}
                            </span>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="font-mono text-sm text-white/60">
                              {Number(formatEther(nft.stakeAmount)).toFixed(3)} OKB
                            </span>
                            {isWinner && !nft.claimed && (
                              <Link
                                href={match ? `/match/${match.id}` : "/"}
                                className="px-3 py-1 bg-pitch text-black text-xs font-bold font-condensed rounded hover:bg-pitch-dark transition-colors"
                              >
                                CLAIM
                              </Link>
                            )}
                            {isWinner && nft.claimed && (
                              <span className="text-pitch font-mono text-xs font-bold">CLAIMED</span>
                            )}
                            {isLoser && (
                              <span className="text-red-400/60 font-mono text-xs">LOST</span>
                            )}
                            {!isResolved && (
                              <span className={`px-2 py-0.5 rounded text-[10px] font-mono border ${OUTCOME_BG[nft.outcome]}`}>
                                ACTIVE
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
