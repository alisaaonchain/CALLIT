"use client";

import { useAccount, useReadContract, useReadContracts, useWriteContract, useWaitForTransactionReceipt, useSwitchChain } from "wagmi";
import { formatEther, parseEther } from "viem";
import { useState, useMemo } from "react";
import { CALLIT_NFT_ADDRESS, CALLIT_NFT_ABI, CALLIT_MARKET_ADDRESS, CALLIT_MARKET_ABI } from "@/lib/contracts";
import { xlayerTestnet } from "@/lib/wagmi";

const OUTCOME_LABELS = ["Home Win", "Draw", "Away Win"];
const OUTCOME_COLORS = ["text-pitch", "text-white/60", "text-red-400"];

interface NFTGalleryProps {
  contractMatchId: number;
  matchState: number | null;
  winningOutcome: number;
  homeTeam: string;
  awayTeam: string;
}

export function NFTGallery({
  contractMatchId,
  matchState,
  winningOutcome,
  homeTeam,
  awayTeam,
}: NFTGalleryProps) {
  const { address, isConnected, chainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const [listPrice, setListPrice] = useState<Record<number, string>>({});
  const [listingTokenId, setListingTokenId] = useState<number | null>(null);

  const labels = [`${homeTeam}`, "Draw", `${awayTeam}`];

  // Get total minted to know how many tokens to check
  const { data: totalMinted } = useReadContract({
    address: CALLIT_NFT_ADDRESS,
    abi: CALLIT_NFT_ABI,
    functionName: "totalMinted",
    chainId: xlayerTestnet.id,
    query: { refetchInterval: 15_000 },
  });

  const total = Number(totalMinted ?? 0);

  // Build batch calls: ownerOf + getConviction for each token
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

  // Filter to user's NFTs for this match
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

  // Approve + List
  const { data: approveHash, writeContract: writeApprove, isPending: approvePending } = useWriteContract();
  const { isLoading: approveConfirming, isSuccess: approveSuccess } = useWaitForTransactionReceipt({ hash: approveHash });

  const { data: listHash, writeContract: writeList, isPending: listPending } = useWriteContract();
  const { isLoading: listConfirming, isSuccess: listSuccess } = useWaitForTransactionReceipt({ hash: listHash });

  // Claim
  const { data: claimHash, writeContract: writeClaim, isPending: claimPending } = useWriteContract();
  const { isLoading: claimConfirming, isSuccess: claimSuccess } = useWaitForTransactionReceipt({ hash: claimHash });

  const ensureChain = async () => {
    if (chainId !== xlayerTestnet.id) {
      await switchChainAsync({ chainId: xlayerTestnet.id });
    }
  };

  const handleList = async (tokenId: number) => {
    const price = listPrice[tokenId] || "0.02";
    try {
      await ensureChain();
      // First approve
      writeApprove({
        address: CALLIT_NFT_ADDRESS,
        abi: CALLIT_NFT_ABI,
        functionName: "approve",
        args: [CALLIT_MARKET_ADDRESS, BigInt(tokenId)],
      });
      setListingTokenId(tokenId);
    } catch (e) {
      console.error("Approve error:", e);
    }
  };

  // After approval, send list tx
  if (approveSuccess && listingTokenId !== null && !listHash) {
    const price = listPrice[listingTokenId] || "0.02";
    writeList({
      address: CALLIT_MARKET_ADDRESS,
      abi: CALLIT_MARKET_ABI,
      functionName: "list",
      args: [BigInt(listingTokenId), parseEther(price)],
    });
  }

  const handleClaim = async (tokenId: number) => {
    try {
      await ensureChain();
      writeClaim({
        address: CALLIT_MARKET_ADDRESS,
        abi: CALLIT_MARKET_ABI,
        functionName: "claim",
        args: [BigInt(tokenId)],
      });
    } catch (e) {
      console.error("Claim error:", e);
    }
  };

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
  const canTrade = matchState === 1 || matchState === 2; // OPEN or LIVE

  return (
    <div className="glass rounded-xl p-5">
      <h3 className="text-lg font-bold font-condensed tracking-wide mb-4">YOUR NFTS</h3>

      {myNFTs.length === 0 ? (
        <p className="text-white/30 font-mono text-sm text-center py-4">
          No NFTs for this match yet. Mint one above!
        </p>
      ) : (
        <div className="space-y-3">
          {myNFTs.map((nft) => {
            const isWinner = isResolved && nft.outcome === winningOutcome;
            const isLoser = isResolved && nft.outcome !== winningOutcome;

            return (
              <div
                key={nft.tokenId}
                className={`p-3 rounded-lg border transition-all ${
                  isWinner
                    ? "border-pitch/40 bg-pitch/5"
                    : isLoser
                      ? "border-red-500/20 bg-red-500/5 opacity-60"
                      : "border-white/10 bg-white/5"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-white/40">#{nft.tokenId}</span>
                    <span className={`font-bold font-condensed text-sm ${OUTCOME_COLORS[nft.outcome]}`}>
                      {labels[nft.outcome]}
                    </span>
                  </div>
                  <span className="text-xs font-mono text-white/50">
                    {Number(formatEther(nft.stakeAmount)).toFixed(3)} OKB
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {/* Claim button for winners */}
                  {isWinner && !nft.claimed && (
                    <button
                      onClick={() => handleClaim(nft.tokenId)}
                      disabled={claimPending || claimConfirming}
                      className="px-3 py-1.5 bg-pitch text-black text-xs font-bold font-condensed rounded-lg hover:bg-pitch-dark glow-pitch transition-all"
                    >
                      {claimPending ? "CONFIRM..." : claimConfirming ? "CLAIMING..." : "CLAIM WINNINGS"}
                    </button>
                  )}

                  {isWinner && nft.claimed && (
                    <span className="text-pitch font-mono text-xs font-bold">CLAIMED</span>
                  )}

                  {isLoser && (
                    <span className="text-red-400/60 font-mono text-xs">LOST</span>
                  )}

                  {/* List button for tradeable matches */}
                  {canTrade && (
                    <div className="flex items-center gap-2 ml-auto">
                      <input
                        type="number"
                        step="0.001"
                        min="0.001"
                        placeholder="0.02"
                        value={listPrice[nft.tokenId] || ""}
                        onChange={(e) => setListPrice({ ...listPrice, [nft.tokenId]: e.target.value })}
                        className="w-20 bg-white/5 border border-white/10 rounded px-2 py-1 text-xs font-mono text-white focus:border-pitch/50 focus:outline-none"
                      />
                      <button
                        onClick={() => handleList(nft.tokenId)}
                        disabled={approvePending || approveConfirming || listPending || listConfirming}
                        className="px-3 py-1.5 bg-white/10 text-white text-xs font-bold font-condensed rounded-lg hover:bg-white/20 transition-all"
                      >
                        {approvePending || approveConfirming
                          ? "APPROVING..."
                          : listPending || listConfirming
                            ? "LISTING..."
                            : "LIST"}
                      </button>
                    </div>
                  )}
                </div>

                {listSuccess && listingTokenId === nft.tokenId && (
                  <div className="text-pitch text-xs font-mono mt-2">Listed successfully!</div>
                )}
                {claimSuccess && (
                  <div className="text-pitch text-xs font-mono mt-2">Winnings claimed!</div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
