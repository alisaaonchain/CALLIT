import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export const runtime = "nodejs";

const MATCHES: Record<string, [string, string, string, string, string]> = {
  "0": ["Mexico", "Colombia", "\u{1F1F2}\u{1F1FD}", "\u{1F1E8}\u{1F1F4}", "A"],
  "1": ["USA", "Morocco", "\u{1F1FA}\u{1F1F8}", "\u{1F1F2}\u{1F1E6}", "B"],
  "2": ["Argentina", "Peru", "\u{1F1E6}\u{1F1F7}", "\u{1F1F5}\u{1F1EA}", "C"],
  "3": ["Brazil", "Serbia", "\u{1F1E7}\u{1F1F7}", "\u{1F1F7}\u{1F1F8}", "D"],
  "4": ["England", "Denmark", "ENG", "\u{1F1E9}\u{1F1F0}", "E"],
  "5": ["France", "Australia", "\u{1F1EB}\u{1F1F7}", "\u{1F1E6}\u{1F1FA}", "F"],
  "6": ["Germany", "Japan", "\u{1F1E9}\u{1F1EA}", "\u{1F1EF}\u{1F1F5}", "G"],
  "7": ["Spain", "Netherlands", "\u{1F1EA}\u{1F1F8}", "\u{1F1F3}\u{1F1F1}", "H"],
  "8": ["Portugal", "Canada", "\u{1F1F5}\u{1F1F9}", "\u{1F1E8}\u{1F1E6}", "A"],
  "9": ["Italy", "South Korea", "\u{1F1EE}\u{1F1F9}", "\u{1F1F0}\u{1F1F7}", "B"],
  "10": ["Nigeria", "Senegal", "\u{1F1F3}\u{1F1EC}", "\u{1F1F8}\u{1F1F3}", "C"],
  "11": ["Uruguay", "Croatia", "\u{1F1FA}\u{1F1FE}", "\u{1F1ED}\u{1F1F7}", "D"],
};

export async function GET(req: NextRequest) {
  const sp = new URL(req.url).searchParams;
  const mid = sp.get("match") ?? "0";
  const oc = parseInt(sp.get("outcome") ?? "0");
  const stake = sp.get("stake") ?? "0.01";

  const m = MATCHES[mid] ?? MATCHES["0"];
  const [home, away, hf, af, group] = m;
  const call = oc === 1 ? "DRAW" : oc === 2 ? "AWAY WIN" : "HOME WIN";

  return new ImageResponse(
    (
      <div style={{
        width: 1200, height: 630, display: "flex", flexDirection: "column",
        background: "#0a0a0a", padding: "50px 60px", fontFamily: "sans-serif",
        position: "relative",
      }}>
        {/* Top green line */}
        <div style={{
          position: "absolute", top: 0, left: 0, right: 0, height: 4,
          background: "linear-gradient(90deg, transparent, #00ff88, transparent)",
          display: "flex",
        }} />

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 38, fontWeight: 900, color: "#00ff88" }}>CALLIT</span>
            <span style={{ fontSize: 14, color: "rgba(255,255,255,0.3)", letterSpacing: 2 }}>CONVICTION RECEIPT</span>
          </div>
          <span style={{ fontSize: 14, color: "rgba(255,255,255,0.3)", letterSpacing: 2 }}>
            GROUP {group}
          </span>
        </div>

        {/* Teams */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "center",
          gap: 50, marginTop: 40,
        }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <span style={{ fontSize: 60 }}>{hf}</span>
            <span style={{ fontSize: 26, fontWeight: 800, color: "white", marginTop: 8 }}>
              {home.toUpperCase()}
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <span style={{ fontSize: 16, color: "rgba(255,255,255,0.2)", letterSpacing: 4 }}>VS</span>
            <div style={{ width: 3, height: 36, background: "#00ff88", marginTop: 6, borderRadius: 2, display: "flex" }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <span style={{ fontSize: 60 }}>{af}</span>
            <span style={{ fontSize: 26, fontWeight: 800, color: "white", marginTop: 8 }}>
              {away.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Prediction box */}
        <div style={{
          display: "flex", justifyContent: "center", marginTop: 36,
        }}>
          <div style={{
            display: "flex", alignItems: "center", gap: 16,
            background: "rgba(0,255,136,0.1)", border: "2px solid rgba(0,255,136,0.3)",
            borderRadius: 14, padding: "14px 40px",
          }}>
            <span style={{ fontSize: 14, color: "rgba(255,255,255,0.4)", letterSpacing: 2 }}>MY CALL</span>
            <div style={{ width: 2, height: 22, background: "rgba(0,255,136,0.3)", display: "flex" }} />
            <span style={{ fontSize: 24, fontWeight: 800, color: "#00ff88", letterSpacing: 2 }}>{call}</span>
          </div>
        </div>

        {/* Bottom stats */}
        <div style={{
          display: "flex", justifyContent: "center", gap: 60, marginTop: "auto",
        }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.3)", letterSpacing: 2 }}>STAKED</span>
            <span style={{ fontSize: 28, fontWeight: 800, color: "#00ff88", marginTop: 4 }}>{stake} OKB</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.3)", letterSpacing: 2 }}>STATUS</span>
            <span style={{ fontSize: 28, fontWeight: 800, color: "#00ff88", marginTop: 4 }}>ON-CHAIN</span>
          </div>
        </div>

        {/* Footer */}
        <div style={{
          display: "flex", justifyContent: "space-between", marginTop: 20,
          paddingTop: 14, borderTop: "1px solid rgba(255,255,255,0.08)",
        }}>
          <span style={{ fontSize: 13, color: "rgba(255,255,255,0.2)" }}>callitt.vercel.app</span>
          <span style={{ fontSize: 13, color: "rgba(255,255,255,0.2)" }}>Built on X Layer</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
