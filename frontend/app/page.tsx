"use client";

import { MATCHES } from "@/lib/matches";
import { MatchCard } from "@/components/MatchCard";
import { useState } from "react";

export default function Home() {
  const [filter, setFilter] = useState<string>("all");

  const groups = Array.from(new Set(MATCHES.map((m) => m.group))).sort();
  const filtered =
    filter === "all" ? MATCHES : MATCHES.filter((m) => m.group === filter);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-12">
        <h1 className="text-5xl sm:text-7xl font-extrabold font-condensed tracking-tight mb-3">
          CALL IT BEFORE
          <br />
          <span className="text-pitch text-glow">THE WHISTLE.</span>
        </h1>
        <p className="text-white/40 font-mono text-sm max-w-md mx-auto">
          Mint conviction NFTs on World Cup 2026 outcomes. Trade sentiment live.
          Winners split the pool.
        </p>
      </div>

      <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2">
        <button
          onClick={() => setFilter("all")}
          className={`px-4 py-1.5 rounded-full text-xs font-condensed font-bold tracking-wide transition-colors whitespace-nowrap ${
            filter === "all"
              ? "bg-pitch text-black"
              : "glass text-white/50 hover:text-white"
          }`}
        >
          ALL MATCHES
        </button>
        {groups.map((g) => (
          <button
            key={g}
            onClick={() => setFilter(g)}
            className={`px-4 py-1.5 rounded-full text-xs font-condensed font-bold tracking-wide transition-colors whitespace-nowrap ${
              filter === g
                ? "bg-pitch text-black"
                : "glass text-white/50 hover:text-white"
            }`}
          >
            GROUP {g}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered
          .sort((a, b) => a.kickoffUTC - b.kickoffUTC)
          .map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
      </div>

      <div className="mt-16 text-center">
        <div className="glass rounded-2xl p-8 max-w-2xl mx-auto">
          <h2 className="text-2xl font-bold font-condensed tracking-wide mb-4">
            HOW IT WORKS
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 text-center">
            {[
              { step: "01", title: "MINT", desc: "Pick a match outcome and stake OKB" },
              { step: "02", title: "TRADE", desc: "Buy and sell conviction NFTs live" },
              { step: "03", title: "RESOLVE", desc: "Oracle posts the final score" },
              { step: "04", title: "CLAIM", desc: "Winners split the prize pool" },
            ].map((item) => (
              <div key={item.step}>
                <div className="text-pitch font-mono text-xs mb-1">
                  {item.step}
                </div>
                <div className="font-bold font-condensed tracking-wide mb-1">
                  {item.title}
                </div>
                <div className="text-xs text-white/40 font-mono">
                  {item.desc}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6 mt-16 mb-8 text-xs font-mono text-white/30">
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-pitch" />
          POWERED BY X LAYER
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-pitch" />
          2.5% PROTOCOL FEE
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-pitch" />
          0.001 OKB MIN STAKE
        </span>
      </div>
    </div>
  );
}
