"use client";

import { useReadContract } from "wagmi";
import { formatEther } from "viem";
import { CALLIT_MARKET_ADDRESS, CALLIT_MARKET_ABI } from "@/lib/contracts";
import { xlayerTestnet } from "@/lib/wagmi";

export interface OnChainMatchData {
  state: number;
  winningOutcome: number;
  totalPool: bigint;
  outcomeTotals: readonly [bigint, bigint, bigint];
  kickoffTime: bigint;
  exists: boolean;
}

export function useMatchData(contractMatchId: number) {
  const { data, isLoading, error, refetch } = useReadContract({
    address: CALLIT_MARKET_ADDRESS,
    abi: CALLIT_MARKET_ABI,
    functionName: "getMatch",
    args: [BigInt(contractMatchId)],
    chainId: xlayerTestnet.id,
    query: {
      refetchInterval: 15_000, // poll every 15s for live data
    },
  });

  const matchData = data as OnChainMatchData | undefined;

  const totalPool = matchData?.totalPool ?? 0n;
  const outcomeTotals = matchData?.outcomeTotals ?? [0n, 0n, 0n] as const;
  const totalPoolNum = Number(formatEther(totalPool));

  const pcts = totalPool > 0n
    ? outcomeTotals.map((t) => Math.round((Number(formatEther(t)) / totalPoolNum) * 100))
    : [0, 0, 0];

  const stateLabel = matchData
    ? ["UPCOMING", "OPEN", "LIVE", "RESOLVED"][matchData.state] ?? "UNKNOWN"
    : null;

  return {
    raw: matchData,
    totalPool,
    totalPoolFormatted: totalPoolNum.toFixed(3),
    outcomeTotals,
    outcomeTotalsFormatted: outcomeTotals.map((t) => Number(formatEther(t)).toFixed(3)),
    pcts,
    state: matchData?.state ?? null,
    stateLabel,
    exists: matchData?.exists ?? false,
    isLoading,
    error,
    refetch,
  };
}
