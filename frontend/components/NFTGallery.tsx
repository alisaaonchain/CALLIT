"use client";

import { useAccount, useReadContract, useReadContracts } from "wagmi";
import { formatEther } from "viem";
import { useMemo } from "react";
import { CALLIT_NFT_ADDRESS, CALLIT_NFT_ABI, CALLIT_MARKET_ADDRESS } from "@/lib/contracts";
import { xlayerTestnet } from "@/lib/wagmi";
import { NFTCard } from "./NFTCard";

interface NFTGalleryProps {
  contractMatchId: number;
  matchState: number | null;
  winningOutcome: number;
  homeTeam: string;
  awayTeam: string;
  homeFlagEmoji: string;
  awayFlagEmoji: string;
  matchGroup: string;
}

export function NFTGallery({
  contractMatchId,
  matchState,
  winningOutcome,
  homeTeam,
  awayTeam,
  homeFlagEmoji,
  awayFlagEmoji,
  matchGroup,
}: NFTGalleryProps) {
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

  const { data: batchResults } = useReadContracts({
    contracts,
    query: { enabled: total > 0 && isConnected, refetchInterval: 15_000 },
  });

  const myNFTs = useMemo(() => {
    if (!batchResults || !address) return [];
    const nfts: { tokenId: number; outcome: number; stakeAmount: bigint; claimed: boolean }[] = [];
    for (let i = 0; i < total; i++) {
      const ownerResult = batchResults[i * 2];
      const convictionResult = batchResults[i * 2 + 1];
      if (ownerResult?.status !== "success" || convictionResult?.status !== "success") continue;
      const owner = ownerResult.result as string;
      const conviction = convictionResult.result as any;
      if (
        owner.toLowerCase() === address.toLowerCase() &&
        Number(conviction.matchId) === contractMatchId
      ) {
        nfts.push({
          tokenId: i,
          outcome: Number(conviction.outcome),
          stakeAmount: conviction.stakeAmount as bigint,
          claimed: conviction.claimed as boolean,
        });
      }
    }
    return nfts;
  }, [batchResults, address, total, contractMatchId]);

  if (!isConnected) {
    return (
      <div className="glass rounded-xl p-5">
        <h3 className="text-lg font-bold font-condensed tracking-wide mb-4">YOUR NFTS</h3>
        <p className="text-white/30 font-mono text-sm text-center py-4">
          Connect wallet to view your NFTs
        </p>
      </div>
    );
  }

  const isResolved = matchState === 3;
  const canTrade = matchState === 1 || matchState === 2;
  const labels = [homeTeam, "Draw", awayTeam];

  return (
    <div className="glass rounded-xl p-5">
      <h3 className="text-lg font-bold font-condensed tracking-wide mb-4">YOUR NFTS</h3>

      {myNFTs.length === 0 ? (
        <p className="text-white/30 font-mono text-sm text-center py-4">
          No NFTs for this match yet. Mint one above!
        </p>
      ) : (
        <div className="space-y-3">
          {myNFTs.map((nft) => (
            <NFTCard
              key={nft.tokenId}
              tokenId={nft.tokenId}
              outcome={nft.outcome}
              stakeAmount={nft.stakeAmount}
              claimed={nft.claimed}
              label={labels[nft.outcome]}
              isResolved={isResolved}
              isWinner={isResolved && nft.outcome === winningOutcome}
              canTrade={canTrade}
              homeTeam={homeTeam}
              awayTeam={awayTeam}
              homeFlagEmoji={homeFlagEmoji}
              awayFlagEmoji={awayFlagEmoji}
              matchGroup={matchGroup}
              contractMatchId={contractMatchId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
