"use client";

import Link from "next/link";
import { Match, OUTCOME_LABELS } from "@/lib/matches";
import { useEffect, useState } from "react";
import { useMatchData } from "@/hooks/useMatchData";

function Countdown({ kickoffUTC }: { kickoffUTC: number }) {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    const update = () => {
      const now = Date.now() / 1000;
      const diff = kickoffUTC - now;
      if (diff <= 0) {
        setTimeLeft("LIVE");
        return;
      }
      const d = Math.floor(diff / 86400);
      const h = Math.floor((diff % 86400) / 3600);
      const m = Math.floor((diff % 3600) / 60);
      const s = Math.floor(diff % 60);
      if (d > 0) setTimeLeft(`${d}d ${h}h ${m}m`);
      else setTimeLeft(`${h}h ${m}m ${s}s`);
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [kickoffUTC]);

  return (
    <span
      className={`font-mono text-xs ${timeLeft === "LIVE" ? "text-pitch text-glow" : "text-white/50"}`}
    >
      {timeLeft}
    </span>
  );
}

const STATE_STYLES: Record<string, { text: string; className: string }> = {
  UPCOMING: { text: "UPCOMING", className: "text-white/40" },
  OPEN: { text: "OPEN", className: "text-pitch" },
  LIVE: { text: "LIVE", className: "text-pitch animate-pulse" },
  RESOLVED: { text: "RESOLVED", className: "text-white/30" },
};

function TeamFlag({ team, emoji }: { team: string; emoji: string }) {
  // England subdivision flag doesn't render on many platforms — use text fallback
  if (team === "England") {
    return <span className="text-xl font-bold text-white/70" title="England">ENG</span>;
  }
  return <span className="text-3xl">{emoji}</span>;
}

export function MatchCard({ match }: { match: Match }) {
  const { pcts, totalPoolFormatted, stateLabel, isLoading } = useMatchData(match.contractMatchId);

  const stateStyle = stateLabel ? STATE_STYLES[stateLabel] ?? STATE_STYLES.UPCOMING : STATE_STYLES.UPCOMING;

  // Show only ONE badge: contract state takes priority, countdown only when no state or UPCOMING
  const showCountdown = !stateLabel || stateLabel === "UPCOMING";

  return (
    <Link href={`/match/${match.id}`}>
      <div className="glass rounded-xl p-5 hover:border-pitch/20 transition-all duration-300 group cursor-pointer">
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs font-mono text-white/30">
            GROUP {match.group}
          </span>
          <div className="flex items-center gap-2">
            {isLoading ? (
              <span className="text-xs font-mono text-white/40">...</span>
            ) : showCountdown ? (
              <Countdown kickoffUTC={match.kickoffUTC} />
            ) : (
              <span className={`text-xs font-mono font-bold ${stateStyle.className}`}>
                {stateStyle.text}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <TeamFlag team={match.homeTeam} emoji={match.homeFlagEmoji} />
            <span className="text-lg font-bold font-condensed tracking-wide">
              {match.homeTeam}
            </span>
          </div>
          <span className="text-white/20 text-sm font-mono">VS</span>
          <div className="flex items-center gap-3">
            <span className="text-lg font-bold font-condensed tracking-wide">
              {match.awayTeam}
            </span>
            <TeamFlag team={match.awayTeam} emoji={match.awayFlagEmoji} />
          </div>
        </div>

        <div className="mb-3">
          <div className="flex rounded-full overflow-hidden h-2 bg-white/5">
            <div
              className="bg-pitch/80 transition-all duration-500"
              style={{ width: `${pcts[0]}%` }}
            />
            <div
              className="bg-white/30 transition-all duration-500"
              style={{ width: `${pcts[1]}%` }}
            />
            <div
              className="bg-red-500/80 transition-all duration-500"
              style={{ width: `${pcts[2]}%` }}
            />
          </div>
          <div className="flex justify-between mt-1.5 text-xs font-mono text-white/40">
            {OUTCOME_LABELS.map((label, i) => (
              <span key={label}>
                {label} {pcts[i]}%
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-white/30 truncate max-w-[60%]">{match.venue}</span>
          <span className="text-sm font-mono text-pitch">
            {isLoading ? "..." : `${totalPoolFormatted} OKB`}
          </span>
        </div>
      </div>
    </Link>
  );
}
