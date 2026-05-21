"use client";

import { useAccount, useReadContract, useReadContracts, useWriteContract, useWaitForTransactionReceipt, useSwitchChain } from "wagmi";
import { formatEther } from "viem";
import { useMemo, useState } from "react";
import { CALLIT_NFT_ADDRESS, CALLIT_NFT_ABI, CALLIT_MARKET_ADDRESS, CALLIT_MARKET_ABI } from "@/lib/contracts";
import { xlayerTestnet } from "@/lib/wagmi";
import { MATCHES, getMatchByContractId } from "@/lib/matches";
import { Flag } from "@/components/Flag";
import Link from "next/link";

const OUTCOME_LABELS = ["Home Win", "Draw", "Away Win"];
const OUTCOME_COLORS = ["text-pitch", "text-white/60", "text-red-400"];

interface ListingInfo {
  tokenId: number;
  seller: string;
  price: bigint;
  matchId: number;
  outcome: number;
  stakeAmount: bigint;
}

function BuyButton({ tokenId, price }: { tokenId: number; price: bigint }) {
  const { isConnected, chainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { data: hash, writeContract, isPending } = useWriteContract();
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
      className="px-4 py-1.5 bg-pitch/20 text-pitch text-xs font-bold font-condensed rounded-lg hover:bg-pitch/30 transition-colors disabled:opacity-50"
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
      className="px-4 py-1.5 bg-red-500/20 text-red-400 text-xs font-bold font-condensed rounded-lg hover:bg-red-500/30 transition-colors disabled:opacity-50"
    >
      {isPending ? "CONFIRM..." : confirming ? "..." : "DELIST"}
    </button>
  );
}

function shortenAddress(addr: string) {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export default function MarketplacePage() {
  const { address } = useAccount();
  const [filterMatch, setFilterMatch] = useState<number | "all">("all");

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

  const { data: batchResults, isLoading } = useReadContracts({
    contracts,
    query: { enabled: total > 0, refetchInterval: 15_000 },
  });

  const allListings = useMemo(() => {
    if (!batchResults) return [];
    const listings: ListingInfo[] = [];
    for (let i = 0; i < total; i++) {
      const listingResult = batchResults[i * 2];
      const convictionResult = batchResults[i * 2 + 1];
      if (listingResult?.status !== "success" || convictionResult?.status !== "success") continue;

      const listing = listingResult.result as any;
      const conviction = convictionResult.result as any;

      const isActive = Array.isArray(listing) ? listing[3] : listing.active;
      if (!isActive) continue;

      listings.push({
        tokenId: Number(Array.isArray(listing) ? listing[0] : listing.tokenId),
        seller: (Array.isArray(listing) ? listing[1] : listing.seller) as string,
        price: (Array.isArray(listing) ? listing[2] : listing.price) as bigint,
        matchId: Number(conviction.matchId ?? conviction[0]),
        outcome: Number(conviction.outcome ?? conviction[1]),
        stakeAmount: (conviction.stakeAmount ?? conviction[2]) as bigint,
      });
    }
    return listings.sort((a, b) => Number(a.price - b.price));
  }, [batchResults, total]);

  const filtered = filterMatch === "all"
    ? allListings
    : allListings.filter((l) => l.matchId === filterMatch);

  // Get unique match IDs from listings
  const listedMatchIds = useMemo(() => {
    return Array.from(new Set(allListings.map((l) => l.matchId))).sort((a, b) => a - b);
  }, [allListings]);

  const totalVolume = allListings.reduce((sum, l) => sum + l.price, 0n);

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
          MARKETPLACE
        </h1>
        <p className="text-white/40 font-mono text-sm">
          Browse and buy conviction NFTs listed by other callers
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6 animate-slide-up">
        <div className="glass rounded-xl p-4 text-center">
          <div className="text-2xl font-bold font-condensed text-pitch">{allListings.length}</div>
          <div className="text-[10px] font-mono text-white/30 mt-1 tracking-wider">LISTED</div>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <div className="text-2xl font-bold font-condensed text-pitch">{listedMatchIds.length}</div>
          <div className="text-[10px] font-mono text-white/30 mt-1 tracking-wider">MATCHES</div>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <div className="text-2xl font-bold font-condensed text-pitch">
            {Number(formatEther(totalVolume)).toFixed(3)}
          </div>
          <div className="text-[10px] font-mono text-white/30 mt-1 tracking-wider">TOTAL ASK</div>
        </div>
      </div>

      {/* Filter */}
      {listedMatchIds.length > 0 && (
        <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2">
          <button
            onClick={() => setFilterMatch("all")}
            className={`px-4 py-1.5 rounded-full text-xs font-condensed font-bold tracking-wide transition-colors whitespace-nowrap ${
              filterMatch === "all"
                ? "bg-pitch text-black"
                : "glass text-white/50 hover:text-white"
            }`}
          >
            ALL
          </button>
          {listedMatchIds.map((mid) => {
            const match = getMatchByContractId(mid);
            return (
              <button
                key={mid}
                onClick={() => setFilterMatch(mid)}
                className={`px-4 py-1.5 rounded-full text-xs font-condensed font-bold tracking-wide transition-colors whitespace-nowrap ${
                  filterMatch === mid
                    ? "bg-pitch text-black"
                    : "glass text-white/50 hover:text-white"
                }`}
              >
                {match ? `${match.homeTeam} vs ${match.awayTeam}` : `Match ${mid}`}
              </button>
            );
          })}
        </div>
      )}

      {/* Listings */}
      <div className="glass rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block w-6 h-6 border-2 border-pitch/30 border-t-pitch rounded-full animate-spin mb-3" />
            <p className="text-white/30 font-mono text-sm">Loading marketplace...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-5xl mb-4 opacity-30">🏪</div>
            <p className="text-white/40 font-mono text-sm mb-2">No listings yet</p>
            <p className="text-white/20 font-mono text-xs">
              Mint a conviction NFT and{" "}
              <Link href="/" className="text-pitch hover:underline">list it for sale</Link>
            </p>
          </div>
        ) : (
          <>
            {/* Desktop header */}
            <div className="hidden sm:grid grid-cols-12 gap-3 px-5 py-3 border-b border-white/5 text-[10px] font-mono text-white/30 tracking-wider">
              <span className="col-span-1">ID</span>
              <span className="col-span-3">MATCH</span>
              <span className="col-span-2">PREDICTION</span>
              <span className="col-span-2">STAKE</span>
              <span className="col-span-2">PRICE</span>
              <span className="col-span-2 text-right">ACTION</span>
            </div>

            {filtered.map((listing) => {
              const match = getMatchByContractId(listing.matchId);
              const isMine = address && listing.seller.toLowerCase() === address.toLowerCase();
              const outcomeLabel = match
                ? listing.outcome === 0
                  ? `${match.homeTeam} Win`
                  : listing.outcome === 1
                    ? "Draw"
                    : `${match.awayTeam} Win`
                : OUTCOME_LABELS[listing.outcome];

              return (
                <div key={listing.tokenId}>
                  {/* Desktop row */}
                  <div className="hidden sm:grid grid-cols-12 gap-3 px-5 py-4 border-b border-white/5 hover:bg-white/[0.03] transition-colors items-center">
                    <span className="col-span-1 font-mono text-xs text-white/40">
                      #{listing.tokenId}
                    </span>
                    <div className="col-span-3 flex items-center gap-2">
                      {match && <Flag team={match.homeTeam} size="sm" />}
                      <span className="font-condensed font-bold text-sm truncate">
                        {match ? `${match.homeTeam} vs ${match.awayTeam}` : `Match ${listing.matchId}`}
                      </span>
                      {match && <Flag team={match.awayTeam} size="sm" />}
                    </div>
                    <span className={`col-span-2 font-condensed font-bold text-sm ${OUTCOME_COLORS[listing.outcome]}`}>
                      {outcomeLabel}
                    </span>
                    <span className="col-span-2 font-mono text-sm text-white/50">
                      {Number(formatEther(listing.stakeAmount)).toFixed(3)} OKB
                    </span>
                    <span className="col-span-2 font-mono text-sm font-bold text-white">
                      {Number(formatEther(listing.price)).toFixed(3)} OKB
                    </span>
                    <div className="col-span-2 text-right">
                      {isMine ? (
                        <DelistButton tokenId={listing.tokenId} />
                      ) : (
                        <BuyButton tokenId={listing.tokenId} price={listing.price} />
                      )}
                    </div>
                  </div>

                  {/* Mobile card */}
                  <div className="sm:hidden px-4 py-3 border-b border-white/5 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {match && <Flag team={match.homeTeam} size="sm" />}
                        <span className="font-condensed font-bold text-sm">
                          {match ? `${match.homeTeam} vs ${match.awayTeam}` : `Match ${listing.matchId}`}
                        </span>
                      </div>
                      <span className="font-mono text-xs text-white/30">#{listing.tokenId}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className={`font-condensed font-bold text-sm ${OUTCOME_COLORS[listing.outcome]}`}>
                        {outcomeLabel}
                      </span>
                      <span className="font-mono text-sm font-bold text-white">
                        {Number(formatEther(listing.price)).toFixed(3)} OKB
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-white/40">
                        Stake: {Number(formatEther(listing.stakeAmount)).toFixed(3)} OKB
                        {" · "}
                        Seller: {shortenAddress(listing.seller)}
                      </span>
                      {isMine ? (
                        <DelistButton tokenId={listing.tokenId} />
                      ) : (
                        <BuyButton tokenId={listing.tokenId} price={listing.price} />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>

      <div className="text-center mt-6 text-white/20 font-mono text-[10px] tracking-wider">
        LIVE ON-CHAIN DATA &middot; UPDATES EVERY 15S
      </div>
    </div>
  );
}
