import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export const runtime = "edge";

const MATCHES: Record<string, [string, string, string, string, string]> = {
  "0": ["Mexico", "Colombia", "MEX", "COL", "A"],
  "1": ["USA", "Morocco", "USA", "MAR", "B"],
  "2": ["Argentina", "Peru", "ARG", "PER", "C"],
  "3": ["Brazil", "Serbia", "BRA", "SRB", "D"],
  "4": ["England", "Denmark", "ENG", "DEN", "E"],
  "5": ["France", "Australia", "FRA", "AUS", "F"],
  "6": ["Germany", "Japan", "GER", "JPN", "G"],
  "7": ["Spain", "Netherlands", "ESP", "NED", "H"],
  "8": ["Portugal", "Canada", "POR", "CAN", "A"],
  "9": ["Italy", "South Korea", "ITA", "KOR", "B"],
  "10": ["Nigeria", "Senegal", "NGA", "SEN", "C"],
  "11": ["Uruguay", "Croatia", "URU", "CRO", "D"],
};

export async function GET(req: NextRequest) {
  const sp = new URL(req.url).searchParams;
  const mid = sp.get("match") || "0";
  const oc = parseInt(sp.get("outcome") || "0");
  const stake = sp.get("stake") || "0.01";

  const m = MATCHES[mid] || MATCHES["0"];
  const [home, away, hc, ac, group] = m;
  const call = oc === 1 ? "DRAW" : oc === 2 ? "AWAY WIN" : "HOME WIN";

  try {
    const fontData = await fetch(
      "https://fonts.gstatic.com/s/inter/v18/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuLyfAZ9hiJ-Ek-_EeA.woff"
    ).then((res) => res.arrayBuffer());

    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            backgroundColor: "#0a0a0a",
            padding: "50px 60px",
            fontFamily: "Inter",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <span style={{ fontSize: 38, fontWeight: 700, color: "#00ff88" }}>CALLIT</span>
              <span style={{ fontSize: 14, color: "#666666", letterSpacing: 2 }}>CONVICTION RECEIPT</span>
            </div>
            <span style={{ fontSize: 14, color: "#666666", letterSpacing: 2 }}>GROUP {group}</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 60, marginTop: 50 }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <span style={{ fontSize: 64, fontWeight: 700, color: "#333333" }}>{hc}</span>
              <span style={{ fontSize: 28, fontWeight: 700, color: "#ffffff", marginTop: 8 }}>{home.toUpperCase()}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 16, color: "#444444", letterSpacing: 4 }}>VS</span>
              <div style={{ width: 3, height: 40, backgroundColor: "#00ff88", borderRadius: 2 }} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <span style={{ fontSize: 64, fontWeight: 700, color: "#333333" }}>{ac}</span>
              <span style={{ fontSize: 28, fontWeight: 700, color: "#ffffff", marginTop: 8 }}>{away.toUpperCase()}</span>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "center", marginTop: 40 }}>
            <div style={{
              display: "flex", alignItems: "center", gap: 16,
              backgroundColor: "#0d2e1a",
              border: "2px solid #1a5c34",
              borderRadius: 14, padding: "14px 40px",
            }}>
              <span style={{ fontSize: 14, color: "#888888", letterSpacing: 2 }}>MY CALL</span>
              <div style={{ width: 2, height: 24, backgroundColor: "#1a5c34" }} />
              <span style={{ fontSize: 26, fontWeight: 700, color: "#00ff88", letterSpacing: 2 }}>{call}</span>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "center", gap: 80, marginTop: "auto" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <span style={{ fontSize: 12, color: "#666666", letterSpacing: 2 }}>STAKED</span>
              <span style={{ fontSize: 30, fontWeight: 700, color: "#00ff88", marginTop: 4 }}>{stake} OKB</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <span style={{ fontSize: 12, color: "#666666", letterSpacing: 2 }}>STATUS</span>
              <span style={{ fontSize: 30, fontWeight: 700, color: "#00ff88", marginTop: 4 }}>ON-CHAIN</span>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 20, paddingTop: 14, borderTop: "1px solid #1a1a1a" }}>
            <span style={{ fontSize: 13, color: "#444444" }}>callitt.vercel.app</span>
            <span style={{ fontSize: 13, color: "#444444" }}>Built on X Layer</span>
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
        fonts: [
          {
            name: "Inter",
            data: fontData,
            style: "normal",
            weight: 700,
          },
        ],
      },
    );
  } catch (e: any) {
    return new Response(`Error: ${e?.message || "unknown"}`, { status: 500 });
  }
}
