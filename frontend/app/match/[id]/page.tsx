"use client";

import { useParams } from "next/navigation";
import { useState, useEffect } from "react";
import { getMatchById } from "@/lib/matches";
import { MintModal } from "@/components/MintModal";
import { NFTGallery } from "@/components/NFTGallery";
import { Orderbook } from "@/components/Orderbook";
import { useMatchData } from "@/hooks/useMatchData";
import Link from "next/link";

function Countdown({ kickoffUTC }: { kickoffUTC: number }) {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    const update = () => {
      const now = Date.now() / 1000;
      const diff = kickoffUTC - now;
      if (diff <= 0) {
        setTimeLeft("MATCH UNDERWAY");
        return;
      }
      const d = Math.floor(diff / 86400);
      const h = Math.floor((diff % 86400) / 3600);
      const m = Math.floor((diff % 3600) / 60);
      const s = Math.floor(diff % 60);
      setTimeLeft(
        `${d > 0 ? `${d}d ` : ""}${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
      );
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [kickoffUTC]);

  return (
    <div className="text-lg sm:text-3xl font-mono font-bold text-pitch text-glow">
      {timeLeft}
    </div>
  );
}

const STATE_BADGES: Record<string, { text: string; className: string }> = {
  UPCOMING: { text: "UPCOMING", className: "bg-white/10 text-white/40" },
  OPEN: { text: "OPEN", className: "bg-pitch/20 text-pitch" },
  LIVE: { text: "LIVE", className: "bg-pitch/20 text-pitch animate-pulse" },
  RESOLVED: { text: "RESOLVED", className: "bg-white/10 text-white/30" },
};

export default function MatchPage() {
  const params = useParams();
  const matchId = Number(params.id);
  const match = getMatchById(matchId);
  const [mintOpen, setMintOpen] = useState(false);

  const contractMatchId = match?.contractMatchId ?? 0;
  const {
    raw,
    pcts,
    totalPoolFormatted,
    outcomeTotalsFormatted,
    state,
    stateLabel,
    isLoading,
  } = useMatchData(contractMatchId);

  if (!match) {
    return (
      <div className="max-w-4xl mx-auto px-4 text-center py-20">
        <h1 className="text-3xl font-bold font-condensed">Match not found</h1>
        <Link href="/" className="text-pitch font-mono text-sm mt-4 block">
          Back to matches
        </Link>
      </div>
    );
  }

  const badge = stateLabel ? STATE_BADGES[stateLabel] ?? STATE_BADGES.UPCOMING : STATE_BADGES.UPCOMING;
  const isMintable = stateLabel === "OPEN";

  const outcomeLabels = [`${match.homeTeam} Win`, "Draw", `${match.awayTeam} Win`];
  const outcomeColors = [
    "from-pitch/20 to-pitch/5 border-pitch/30 hover:border-pitch/60",
    "from-white/10 to-white/5 border-white/20 hover:border-white/40",
    "from-red-500/20 to-red-500/5 border-red-500/30 hover:border-red-500/60",
  ];
  const outcomeActiveColors = ["text-pitch", "text-white", "text-red-400"];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="text-white/30 font-mono text-xs hover:text-white transition-colors mb-6 block"
      >
        &larr; ALL MATCHES
      </Link>

      <div className="glass rounded-2xl p-6 sm:p-8 mb-6">
        <div className="flex items-center justify-between mb-6">
          <span className="text-[10px] sm:text-xs font-mono text-white/30 truncate max-w-[60%]">
            GROUP {match.group} &middot; {match.venue}
          </span>
          <span className={`px-3 py-1 rounded-full text-xs font-mono font-bold ${badge.className}`}>
            {isLoading ? "..." : badge.text}
          </span>
        </div>

        <div className="flex items-center justify-between mb-8">
          <div className="text-center flex-1">
            <div className="text-4xl sm:text-5xl mb-2">
              {match.homeTeam === "England" ? (
                <span className="text-2xl sm:text-3xl font-bold text-white/70">ENG</span>
              ) : (
                match.homeFlagEmoji
              )}
            </div>
            <div className="text-lg sm:text-2xl font-bold font-condensed tracking-wide">
              {match.homeTeam}
            </div>
          </div>
          <div className="px-3 sm:px-8 text-center">
            <div className="text-white/20 font-mono text-xs sm:text-sm mb-2">VS</div>
            {(!stateLabel || stateLabel === "UPCOMING") ? (
              <Countdown kickoffUTC={match.kickoffUTC} />
            ) : (
              <div className="text-lg sm:text-xl font-mono font-bold text-pitch text-glow">
                {stateLabel}
              </div>
            )}
          </div>
          <div className="text-center flex-1">
            <div className="text-4xl sm:text-5xl mb-2">
              {match.awayTeam === "England" ? (
                <span className="text-2xl sm:text-3xl font-bold text-white/70">ENG</span>
              ) : (
                match.awayFlagEmoji
              )}
            </div>
            <div className="text-lg sm:text-2xl font-bold font-condensed tracking-wide">
              {match.awayTeam}
            </div>
          </div>
        </div>

        <div className="text-center mb-6">
          <span className="text-xs font-mono text-white/30">TOTAL POOL</span>
          <div className="text-3xl font-bold font-condensed text-pitch text-glow">
            {isLoading ? "..." : `${totalPoolFormatted} OKB`}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-6">
          {outcomeLabels.map((label, i) => (
            <button
              key={i}
              onClick={() => isMintable && setMintOpen(true)}
              className={`relative overflow-hidden rounded-xl p-3 sm:p-4 border bg-gradient-to-b transition-all duration-300 ${
                isMintable ? "cursor-pointer" : "cursor-default opacity-70"
              } ${outcomeColors[i]}`}
            >
              <div className={`text-sm sm:text-lg font-bold font-condensed tracking-wide ${outcomeActiveColors[i]}`}>
                {label}
              </div>
              <div className="text-xl sm:text-2xl font-bold font-mono mt-1">
                {pcts[i]}%
              </div>
              <div className="text-[10px] sm:text-xs font-mono text-white/30 mt-1">
                {isLoading ? "..." : `${outcomeTotalsFormatted[i]} OKB`}
              </div>
              <div
                className="absolute bottom-0 left-0 h-1 bg-current opacity-30 transition-all duration-500"
                style={{ width: `${pcts[i]}%` }}
              />
            </button>
          ))}
        </div>

        <button
          onClick={() => setMintOpen(true)}
          disabled={!isMintable}
          className={`w-full py-4 rounded-xl text-lg font-bold font-condensed tracking-wider transition-all ${
            isMintable
              ? "bg-pitch text-black hover:bg-pitch-dark glow-pitch"
              : "bg-white/5 text-white/20 cursor-not-allowed"
          }`}
        >
          {stateLabel === "RESOLVED"
            ? "MATCH RESOLVED"
            : stateLabel === "LIVE"
              ? "MINTING CLOSED — MATCH LIVE"
              : stateLabel === "UPCOMING"
                ? "MINTING NOT YET OPEN"
                : "MINT YOUR CONVICTION"}
        </button>
      </div>

      <MintModal
        matchId={match.contractMatchId}
        homeTeam={match.homeTeam}
        awayTeam={match.awayTeam}
        homeFlagEmoji={match.homeFlagEmoji}
        awayFlagEmoji={match.awayFlagEmoji}
        matchGroup={match.group}
        isOpen={mintOpen}
        onClose={() => setMintOpen(false)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Orderbook
          contractMatchId={match.contractMatchId}
          homeTeam={match.homeTeam}
          awayTeam={match.awayTeam}
          matchState={state}
        />

        <NFTGallery
          contractMatchId={match.contractMatchId}
          matchState={state}
          winningOutcome={raw?.winningOutcome ?? 255}
          homeTeam={match.homeTeam}
          awayTeam={match.awayTeam}
          homeFlagEmoji={match.homeFlagEmoji}
          awayFlagEmoji={match.awayFlagEmoji}
          matchGroup={match.group}
        />
      </div>
    </div>
  );
}
