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
      <div className="text-center mb-12 hero-gradient py-8 -mx-4 px-4 rounded-3xl">
        <h1 className="text-5xl sm:text-7xl font-extrabold font-condensed tracking-tight mb-3 animate-fade-in">
          CALL IT BEFORE
          <br />
          <span className="text-pitch text-glow">THE WHISTLE.</span>
        </h1>
        <p className="text-white/40 font-mono text-sm max-w-lg mx-auto animate-fade-in-delay">
          Mint conviction NFTs on World Cup 2026 outcomes. Trade sentiment live.
          Winners split the pool. All on X Layer.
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

      {/* How it Works */}
      <div className="mt-16">
        <h2 className="text-2xl font-bold font-condensed tracking-wide text-center mb-8">
          HOW IT WORKS
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[
            {
              step: "01",
              title: "PICK",
              desc: "Choose a match and predict the outcome — home win, draw, or away win",
              icon: (
                <svg className="w-8 h-8 text-pitch" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.042 21.672L13.684 16.6m0 0l-2.51 2.225.569-9.47 5.227 7.917-3.286-.672zM12 2.25V4.5m5.834.166l-1.591 1.591M20.25 10.5H18M7.757 14.743l-1.59 1.59M6 10.5H3.75m4.007-4.243l-1.59-1.59" />
                </svg>
              ),
            },
            {
              step: "02",
              title: "MINT",
              desc: "Stake OKB and mint a conviction NFT — your prediction goes on-chain forever",
              icon: (
                <svg className="w-8 h-8 text-pitch" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 013 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 013 6v3" />
                </svg>
              ),
            },
            {
              step: "03",
              title: "TRADE",
              desc: "List your NFTs on the orderbook or buy others' convictions before kickoff",
              icon: (
                <svg className="w-8 h-8 text-pitch" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
                </svg>
              ),
            },
            {
              step: "04",
              title: "WIN",
              desc: "Match resolves, correct callers split the entire prize pool proportionally",
              icon: (
                <svg className="w-8 h-8 text-pitch" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 18.75h-9m9 0a3 3 0 013 3h-15a3 3 0 013-3m9 0v-3.375c0-.621-.503-1.125-1.125-1.125h-.871M7.5 18.75v-3.375c0-.621.504-1.125 1.125-1.125h.872m5.007 0H9.497m5.007 0a7.454 7.454 0 01-.982-3.172M9.497 14.25a7.454 7.454 0 00.981-3.172M5.25 4.236c-.982.143-1.954.317-2.916.52A6.003 6.003 0 007.73 9.728M5.25 4.236V4.5c0 2.108.966 3.99 2.48 5.228M5.25 4.236V2.721C7.456 2.41 9.71 2.25 12 2.25c2.291 0 4.545.16 6.75.47v1.516M18.75 4.236c.982.143 1.954.317 2.916.52A6.003 6.003 0 0016.27 9.728M18.75 4.236V4.5c0 2.108-.966 3.99-2.48 5.228m0 0a6.003 6.003 0 01-5.45 0m5.45 0a6.012 6.012 0 01-.982 3.172M12 2.25a3.75 3.75 0 100 7.5 3.75 3.75 0 000-7.5z" />
                </svg>
              ),
            },
          ].map((item) => (
            <div
              key={item.step}
              className="glass rounded-xl p-5 text-center group hover:border-pitch/20 transition-all"
            >
              <div className="flex justify-center mb-3 opacity-60 group-hover:opacity-100 transition-opacity">
                {item.icon}
              </div>
              <div className="text-pitch font-mono text-[10px] mb-1 tracking-widest">
                STEP {item.step}
              </div>
              <div className="font-bold font-condensed tracking-wide text-lg mb-2">
                {item.title}
              </div>
              <div className="text-xs text-white/40 font-mono leading-relaxed">
                {item.desc}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-16 mb-8 border-t border-white/5 pt-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <span className="text-xl font-extrabold text-pitch font-condensed">CALLIT</span>
            <span className="text-xs text-white/20 font-mono">World Cup 2026 Conviction Protocol</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-mono">
            <a
              href="https://www.okx.com/explorer/xlayer-test/address/0x38A0D723A606962e30A6061c109a47d2A444DC7a"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/30 hover:text-pitch transition-colors"
            >
              Market Contract ↗
            </a>
            <a
              href="https://www.okx.com/explorer/xlayer-test/address/0x7fCB692a1404a72c3b80491E6ac9DbfB61C1Dd54"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/30 hover:text-pitch transition-colors"
            >
              NFT Contract ↗
            </a>
            <a
              href="https://x.com/callitxq"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/30 hover:text-pitch transition-colors flex items-center gap-1"
            >
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              @callitxq
            </a>
            <a
              href="https://github.com/alisaaonchain/CALLIT"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/30 hover:text-pitch transition-colors"
            >
              GitHub ↗
            </a>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6 mt-6 text-[10px] font-mono text-white/20">
          <span className="flex items-center gap-1.5">
            <span className="w-1 h-1 rounded-full bg-pitch/50" />
            POWERED BY X LAYER
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-1 h-1 rounded-full bg-pitch/50" />
            2.5% PROTOCOL FEE
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-1 h-1 rounded-full bg-pitch/50" />
            0.001 OKB MIN STAKE
          </span>
        </div>
      </footer>
    </div>
  );
}
