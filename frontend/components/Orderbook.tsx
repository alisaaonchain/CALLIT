"use client";

import { formatEther } from "viem";
import { useState } from "react";

interface OrderbookProps {
  contractMatchId: number;
  homeTeam: string;
  awayTeam: string;
}

interface ListingData {
  tokenId: number;
  seller: string;
  price: bigint;
  outcome: number;
  stakeAmount: bigint;
}

export function Orderbook({ contractMatchId, homeTeam, awayTeam }: OrderbookProps) {
  const [listings] = useState<ListingData[]>([]);

  const outcomeLabels = [homeTeam, "Draw", awayTeam];

  return (
    <div className="glass rounded-xl p-5">
      <h3 className="text-lg font-bold font-condensed tracking-wide mb-4 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-pitch animate-pulse" />
        ORDERBOOK
      </h3>

      {listings.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-white/30 font-mono text-sm">
            No active listings yet
          </p>
          <p className="text-white/20 font-mono text-xs mt-1">
            Mint an NFT and list it to start trading
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="grid grid-cols-5 text-xs font-mono text-white/30 px-3 pb-2 border-b border-white/5">
            <span>TOKEN</span>
            <span>PREDICTION</span>
            <span>STAKE</span>
            <span>PRICE</span>
            <span className="text-right">ACTION</span>
          </div>
          {listings.map((l) => (
            <div
              key={l.tokenId}
              className="grid grid-cols-5 items-center text-sm px-3 py-2 rounded-lg hover:bg-white/5 transition-colors"
            >
              <span className="font-mono text-white/60">#{l.tokenId}</span>
              <span
                className={`font-condensed font-bold ${
                  l.outcome === 0
                    ? "text-pitch"
                    : l.outcome === 1
                      ? "text-white/60"
                      : "text-red-400"
                }`}
              >
                {outcomeLabels[l.outcome]}
              </span>
              <span className="font-mono text-white/50">
                {Number(formatEther(l.stakeAmount)).toFixed(3)}
              </span>
              <span className="font-mono text-white">
                {Number(formatEther(l.price)).toFixed(3)} OKB
              </span>
              <div className="text-right">
                <button className="px-3 py-1 bg-pitch/20 text-pitch text-xs font-bold font-condensed rounded hover:bg-pitch/30 transition-colors">
                  BUY
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
