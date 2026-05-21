"use client";

import { useAccount, useReadContract, useReadContracts, useWriteContract, useWaitForTransactionReceipt, useSwitchChain } from "wagmi";
import { formatEther } from "viem";
import { useMemo } from "react";
import { CALLIT_NFT_ADDRESS, CALLIT_NFT_ABI, CALLIT_MARKET_ADDRESS, CALLIT_MARKET_ABI } from "@/lib/contracts";
import { xlayerTestnet } from "@/lib/wagmi";

interface OrderbookProps {
  contractMatchId: number;
  homeTeam: string;
  awayTeam: string;
  matchState: number | null;
}

interface ListingInfo {
  tokenId: number;
  seller: string;
  price: bigint;
  outcome: number;
  stakeAmount: bigint;
}

function BuyButton({ tokenId, price }: { tokenId: number; price: bigint }) {
  const { isConnected, chainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { data: hash, writeContract, isPending, error } = useWriteContract();
  const { isLoading: confirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const handleBuy = async () => {
    if (!isConnected) return;
    try {
      if (chainId !== xlayerTestnet.id) {
        await switchChainAsync({ chainId: xlayerTestnet.id });
      }
      writeContract({
        address: CALLIT_MARKET_ADDRESS,
        abi: CALLIT_MARKET_ABI,
        functionName: "buy",
        args: [BigInt(tokenId)],
        value: price,
      });
    } catch (e) {
      console.error("Buy error:", e);
    }
  };

  if (isSuccess) return <span className="text-pitch font-mono text-xs font-bold">BOUGHT!</span>;

  return (
    <button
      onClick={handleBuy}
      disabled={isPending || confirming || !isConnected}
      className="px-3 py-1 bg-pitch/20 text-pitch text-xs font-bold font-condensed rounded hover:bg-pitch/30 transition-colors disabled:opacity-50"
    >
      {isPending ? "CONFIRM..." : confirming ? "BUYING..." : "BUY"}
    </button>
  );
}

function DelistButton({ tokenId }: { tokenId: number }) {
  const { chainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { data: hash, writeContract, isPending } = useWriteContract();
  const { isLoading: confirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const handleDelist = async () => {
    try {
      if (chainId !== xlayerTestnet.id) {
        await switchChainAsync({ chainId: xlayerTestnet.id });
      }
      writeContract({
        address: CALLIT_MARKET_ADDRESS,
        abi: CALLIT_MARKET_ABI,
        functionName: "delist",
        args: [BigInt(tokenId)],
      });
    } catch (e) {
      console.error("Delist error:", e);
    }
  };

  if (isSuccess) return <span className="text-white/40 font-mono text-xs">DELISTED</span>;

  return (
    <button
      onClick={handleDelist}
      disabled={isPending || confirming}
      className="px-3 py-1 bg-red-500/20 text-red-400 text-xs font-bold font-condensed rounded hover:bg-red-500/30 transition-colors disabled:opacity-50"
    >
      {isPending ? "CONFIRM..." : confirming ? "DELISTING..." : "DELIST"}
    </button>
  );
}

export function Orderbook({ contractMatchId, homeTeam, awayTeam, matchState }: OrderbookProps) {
  const { address } = useAccount();
  const labels = [homeTeam, "Draw", awayTeam];
  const outcomeColors = ["text-pitch", "text-white/60", "text-red-400"];

  // Get total minted
  const { data: totalMinted } = useReadContract({
    address: CALLIT_NFT_ADDRESS,
    abi: CALLIT_NFT_ABI,
    functionName: "totalMinted",
    chainId: xlayerTestnet.id,
    query: { refetchInterval: 15_000 },
  });

  const total = Number(totalMinted ?? 0);

  // Batch read: listing + conviction for each token
  const contracts = useMemo(() => {
    if (total === 0) return [];
    const calls: any[] = [];
    for (let i = 0; i < total; i++) {
      calls.push({
        address: CALLIT_MARKET_ADDRESS,
        abi: CALLIT_MARKET_ABI,
        functionName: "listings",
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
    query: { enabled: total > 0, refetchInterval: 15_000 },
  });

  const activeListings = useMemo(() => {
    if (!batchResults) return [];
    const listings: ListingInfo[] = [];
    for (let i = 0; i < total; i++) {
      const listingResult = batchResults[i * 2];
      const convictionResult = batchResults[i * 2 + 1];
      if (listingResult?.status !== "success" || convictionResult?.status !== "success") continue;

      const listing = listingResult.result as any;
      const conviction = convictionResult.result as any;

      // Check if listing is active and for this match
      const isActive = Array.isArray(listing) ? listing[3] : listing.active;
      const listingMatchId = Number(conviction.matchId ?? conviction[0]);

      if (isActive && listingMatchId === contractMatchId) {
        listings.push({
          tokenId: Number(Array.isArray(listing) ? listing[0] : listing.tokenId),
          seller: (Array.isArray(listing) ? listing[1] : listing.seller) as string,
          price: (Array.isArray(listing) ? listing[2] : listing.price) as bigint,
          outcome: Number(conviction.outcome ?? conviction[1]),
          stakeAmount: (conviction.stakeAmount ?? conviction[2]) as bigint,
        });
      }
    }
    return listings;
  }, [batchResults, total, contractMatchId]);

  const canTrade = matchState === 1 || matchState === 2;

  return (
    <div className="glass rounded-xl p-5">
      <h3 className="text-lg font-bold font-condensed tracking-wide mb-4 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-pitch animate-pulse" />
        ORDERBOOK
      </h3>

      {activeListings.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-white/30 font-mono text-sm">No active listings yet</p>
          <p className="text-white/20 font-mono text-xs mt-1">Mint an NFT and list it to start trading</p>
        </div>
      ) : (
        <div className="space-y-2">
          {/* Desktop header */}
          <div className="hidden sm:grid grid-cols-5 text-xs font-mono text-white/30 px-3 pb-2 border-b border-white/5">
            <span>TOKEN</span>
            <span>PREDICTION</span>
            <span>STAKE</span>
            <span>PRICE</span>
            <span className="text-right">ACTION</span>
          </div>
          {activeListings.map((l) => {
            const isMine = address && l.seller.toLowerCase() === address.toLowerCase();
            return (
              <div key={l.tokenId}>
                {/* Desktop row */}
                <div className="hidden sm:grid grid-cols-5 items-center text-sm px-3 py-2 rounded-lg hover:bg-white/5 transition-colors">
                  <span className="font-mono text-white/60">#{l.tokenId}</span>
                  <span className={`font-condensed font-bold ${outcomeColors[l.outcome]}`}>
                    {labels[l.outcome]}
                  </span>
                  <span className="font-mono text-white/50">
                    {Number(formatEther(l.stakeAmount)).toFixed(3)}
                  </span>
                  <span className="font-mono text-white">
                    {Number(formatEther(l.price)).toFixed(3)} OKB
                  </span>
                  <div className="text-right">
                    {isMine ? (
                      <DelistButton tokenId={l.tokenId} />
                    ) : canTrade ? (
                      <BuyButton tokenId={l.tokenId} price={l.price} />
                    ) : (
                      <span className="text-white/30 font-mono text-xs">CLOSED</span>
                    )}
                  </div>
                </div>
                {/* Mobile card */}
                <div className="sm:hidden bg-white/5 rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-white/60 text-xs">#{l.tokenId}</span>
                    <span className={`font-condensed font-bold text-sm ${outcomeColors[l.outcome]}`}>
                      {labels[l.outcome]}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-white/40">Stake: {Number(formatEther(l.stakeAmount)).toFixed(3)}</span>
                    <span className="text-white font-bold">{Number(formatEther(l.price)).toFixed(3)} OKB</span>
                  </div>
                  <div className="flex justify-end">
                    {isMine ? (
                      <DelistButton tokenId={l.tokenId} />
                    ) : canTrade ? (
                      <BuyButton tokenId={l.tokenId} price={l.price} />
                    ) : (
                      <span className="text-white/30 font-mono text-xs">CLOSED</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
