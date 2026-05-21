"use client";

import { useRef, useCallback } from "react";
import { toPng } from "html-to-image";
import { formatEther } from "viem";
import { Flag } from "./Flag";

interface PredictionCardProps {
  tokenId: number;
  outcome: number;
  stakeAmount: bigint;
  homeTeam: string;
  awayTeam: string;
  matchGroup: string;
  contractMatchId: number;
}

const OUTCOME_LABELS = ["HOME WIN", "DRAW", "AWAY WIN"];
const OUTCOME_ACCENTS = ["#00ff87", "#ffffff", "#ef4444"];

export function PredictionCard({
  tokenId,
  outcome,
  stakeAmount,
  homeTeam,
  awayTeam,
  matchGroup,
  contractMatchId,
}: PredictionCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const handleDownload = useCallback(async () => {
    if (!cardRef.current) return;
    try {
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2,
        cacheBust: true,
      });
      const link = document.createElement("a");
      link.download = `callit-${homeTeam.toLowerCase()}-vs-${awayTeam.toLowerCase()}-${tokenId}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Download failed:", err);
    }
  }, [homeTeam, awayTeam, tokenId]);

  const stakeOkb = Number(formatEther(stakeAmount)).toFixed(3);
  const accent = OUTCOME_ACCENTS[outcome];
  const predictionText =
    outcome === 0
      ? `${homeTeam} to win`
      : outcome === 1
        ? `${homeTeam} draws ${awayTeam}`
        : `${awayTeam} to win`;

  return (
    <>
      {/* Download button */}
      <button
        onClick={handleDownload}
        className="px-2.5 py-1.5 bg-white/10 text-white/60 text-xs font-bold font-condensed rounded-lg hover:bg-white/20 hover:text-white transition-all flex items-center gap-1"
        title="Download card"
      >
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
        </svg>
        CARD
      </button>

      {/* Hidden card for rendering */}
      <div style={{ position: "absolute", left: "-9999px", top: "-9999px" }}>
        <div
          ref={cardRef}
          style={{
            width: 600,
            height: 340,
            background: "linear-gradient(135deg, #0a0a0a 0%, #111111 50%, #0a0a0a 100%)",
            fontFamily: "'Barlow Condensed', 'Arial Narrow', sans-serif",
            color: "#ffffff",
            position: "relative",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Grid pattern overlay */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
              backgroundSize: "40px 40px",
              opacity: 0.5,
            }}
          />

          {/* Accent glow */}
          <div
            style={{
              position: "absolute",
              top: -60,
              left: "50%",
              transform: "translateX(-50%)",
              width: 400,
              height: 200,
              background: `radial-gradient(ellipse at center, ${accent}15 0%, transparent 70%)`,
            }}
          />

          {/* Bottom accent line */}
          <div
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: 3,
              background: accent,
              opacity: 0.8,
            }}
          />

          {/* Content */}
          <div style={{ position: "relative", zIndex: 1, padding: 32, flex: 1, display: "flex", flexDirection: "column" }}>
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 22, fontWeight: 800, color: accent, letterSpacing: 1 }}>
                  CALLIT
                </span>
                <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", fontFamily: "'DM Mono', monospace" }}>
                  X LAYER
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", fontFamily: "'DM Mono', monospace" }}>
                  GROUP {matchGroup}
                </span>
                <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", fontFamily: "'DM Mono', monospace" }}>
                  #{tokenId}
                </span>
              </div>
            </div>

            {/* Teams */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 32, marginBottom: 20 }}>
              <div style={{ textAlign: "center" }}>
                <img
                  src={`https://hatscripts.github.io/circle-flags/flags/${getFlagCode(homeTeam)}.svg`}
                  width={48}
                  height={48}
                  style={{ marginBottom: 8, borderRadius: "50%" }}
                  crossOrigin="anonymous"
                />
                <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: 1 }}>
                  {homeTeam.toUpperCase()}
                </div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 14, color: "rgba(255,255,255,0.2)", fontFamily: "'DM Mono', monospace", marginBottom: 4 }}>
                  VS
                </div>
              </div>
              <div style={{ textAlign: "center" }}>
                <img
                  src={`https://hatscripts.github.io/circle-flags/flags/${getFlagCode(awayTeam)}.svg`}
                  width={48}
                  height={48}
                  style={{ marginBottom: 8, borderRadius: "50%" }}
                  crossOrigin="anonymous"
                />
                <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: 1 }}>
                  {awayTeam.toUpperCase()}
                </div>
              </div>
            </div>

            {/* Prediction + Stake */}
            <div style={{ display: "flex", justifyContent: "center", gap: 24, marginTop: "auto" }}>
              <div
                style={{
                  background: `${accent}15`,
                  border: `1px solid ${accent}40`,
                  borderRadius: 8,
                  padding: "8px 20px",
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", fontFamily: "'DM Mono', monospace", letterSpacing: 2, marginBottom: 2 }}>
                  MY CALL
                </div>
                <div style={{ fontSize: 18, fontWeight: 700, color: accent, letterSpacing: 1 }}>
                  {OUTCOME_LABELS[outcome]}
                </div>
              </div>
              <div
                style={{
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 8,
                  padding: "8px 20px",
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", fontFamily: "'DM Mono', monospace", letterSpacing: 2, marginBottom: 2 }}>
                  STAKED
                </div>
                <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: 1 }}>
                  {stakeOkb} OKB
                </div>
              </div>
            </div>

            {/* Footer */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 16 }}>
              <span style={{ fontSize: 10, color: "rgba(255,255,255,0.2)", fontFamily: "'DM Mono', monospace", letterSpacing: 1 }}>
                ON-CHAIN CONVICTION NFT
              </span>
              <span style={{ fontSize: 10, color: "rgba(255,255,255,0.2)", fontFamily: "'DM Mono', monospace", letterSpacing: 1 }}>
                callitt.vercel.app
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// Flag code mapping (duplicated from Flag.tsx to keep it self-contained)
const TEAM_CODES: Record<string, string> = {
  Mexico: "mx", Colombia: "co", USA: "us", Morocco: "ma",
  Argentina: "ar", Peru: "pe", Brazil: "br", Serbia: "rs",
  England: "gb-eng", Denmark: "dk", France: "fr", Australia: "au",
  Germany: "de", Japan: "jp", Spain: "es", Netherlands: "nl",
  Portugal: "pt", Canada: "ca", Italy: "it", "South Korea": "kr",
  Nigeria: "ng", Senegal: "sn", Uruguay: "uy", Croatia: "hr",
};

function getFlagCode(team: string): string {
  return TEAM_CODES[team] ?? "xx";
}
