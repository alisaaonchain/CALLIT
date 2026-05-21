import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export const runtime = "edge";

const MATCH_DATA: Record<string, { home: string; away: string; homeFlag: string; awayFlag: string; group: string }> = {
  "0": { home: "Mexico", away: "Colombia", homeFlag: "🇲🇽", awayFlag: "🇨🇴", group: "A" },
  "1": { home: "USA", away: "Morocco", homeFlag: "🇺🇸", awayFlag: "🇲🇦", group: "B" },
  "2": { home: "Argentina", away: "Peru", homeFlag: "🇦🇷", awayFlag: "🇵🇪", group: "C" },
  "3": { home: "Brazil", away: "Serbia", homeFlag: "🇧🇷", awayFlag: "🇷🇸", group: "D" },
  "4": { home: "England", away: "Denmark", homeFlag: "ENG", awayFlag: "🇩🇰", group: "E" },
  "5": { home: "France", away: "Australia", homeFlag: "🇫🇷", awayFlag: "🇦🇺", group: "F" },
  "6": { home: "Germany", away: "Japan", homeFlag: "🇩🇪", awayFlag: "🇯🇵", group: "G" },
  "7": { home: "Spain", away: "Netherlands", homeFlag: "🇪🇸", awayFlag: "🇳🇱", group: "H" },
  "8": { home: "Portugal", away: "Canada", homeFlag: "🇵🇹", awayFlag: "🇨🇦", group: "A" },
  "9": { home: "Italy", away: "South Korea", homeFlag: "🇮🇹", awayFlag: "🇰🇷", group: "B" },
  "10": { home: "Nigeria", away: "Senegal", homeFlag: "🇳🇬", awayFlag: "🇸🇳", group: "C" },
  "11": { home: "Uruguay", away: "Croatia", homeFlag: "🇺🇾", awayFlag: "🇭🇷", group: "D" },
};

const OUTCOME_LABELS = ["HOME WIN", "DRAW", "AWAY WIN"];

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const matchId = searchParams.get("match") ?? "0";
  const outcome = parseInt(searchParams.get("outcome") ?? "0");
  const stake = searchParams.get("stake") ?? "0.01";
  const wallet = searchParams.get("wallet") ?? "";

  const match = MATCH_DATA[matchId] ?? MATCH_DATA["0"];
  const outcomeLabel = OUTCOME_LABELS[outcome] ?? "HOME WIN";
  const shortWallet = wallet ? `${wallet.slice(0, 6)}...${wallet.slice(-4)}` : "";

  const predictionText =
    outcome === 1
      ? `${match.home} draws ${match.away}`
      : outcome === 2
        ? `${match.away} beats ${match.home}`
        : `${match.home} beats ${match.away}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          background: "#0a0a0a",
          position: "relative",
          fontFamily: "sans-serif",
        }}
      >
        {/* Background gradient */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "radial-gradient(ellipse at 50% 0%, rgba(0,255,136,0.08) 0%, transparent 60%)",
            display: "flex",
          }}
        />

        {/* Main content */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "100%",
            height: "100%",
            padding: "48px 60px",
            position: "relative",
          }}
        >
          {/* Top bar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "32px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div
                style={{
                  fontSize: "36px",
                  fontWeight: 900,
                  color: "#00ff88",
                  letterSpacing: "-1px",
                }}
              >
                CALLIT
              </div>
              <div
                style={{
                  fontSize: "14px",
                  color: "rgba(255,255,255,0.3)",
                  letterSpacing: "2px",
                }}
              >
                CONVICTION RECEIPT
              </div>
            </div>
            <div
              style={{
                fontSize: "14px",
                color: "rgba(255,255,255,0.3)",
                letterSpacing: "2px",
              }}
            >
              GROUP {match.group} · WORLD CUP 2026
            </div>
          </div>

          {/* Match section */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "48px",
              marginBottom: "36px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <div style={{ fontSize: "64px" }}>{match.homeFlag}</div>
              <div
                style={{
                  fontSize: "28px",
                  fontWeight: 800,
                  color: "white",
                  letterSpacing: "1px",
                }}
              >
                {match.home.toUpperCase()}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <div
                style={{
                  fontSize: "18px",
                  color: "rgba(255,255,255,0.2)",
                  letterSpacing: "4px",
                }}
              >
                VS
              </div>
              <div
                style={{
                  width: "4px",
                  height: "40px",
                  background: "#00ff88",
                  borderRadius: "2px",
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <div style={{ fontSize: "64px" }}>{match.awayFlag}</div>
              <div
                style={{
                  fontSize: "28px",
                  fontWeight: 800,
                  color: "white",
                  letterSpacing: "1px",
                }}
              >
                {match.away.toUpperCase()}
              </div>
            </div>
          </div>

          {/* Prediction banner */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              marginBottom: "28px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "16px",
                background: "rgba(0,255,136,0.1)",
                border: "2px solid rgba(0,255,136,0.3)",
                borderRadius: "16px",
                padding: "16px 40px",
              }}
            >
              <div
                style={{
                  fontSize: "14px",
                  color: "rgba(255,255,255,0.4)",
                  letterSpacing: "2px",
                }}
              >
                MY CALL
              </div>
              <div
                style={{
                  width: "2px",
                  height: "24px",
                  background: "rgba(0,255,136,0.3)",
                }}
              />
              <div
                style={{
                  fontSize: "24px",
                  fontWeight: 800,
                  color: "#00ff88",
                  letterSpacing: "2px",
                }}
              >
                {outcomeLabel}
              </div>
            </div>
          </div>

          {/* Bottom stats */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: "48px",
              marginTop: "auto",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <div
                style={{
                  fontSize: "12px",
                  color: "rgba(255,255,255,0.3)",
                  letterSpacing: "2px",
                }}
              >
                STAKED
              </div>
              <div
                style={{
                  fontSize: "28px",
                  fontWeight: 800,
                  color: "#00ff88",
                }}
              >
                {stake} OKB
              </div>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <div
                style={{
                  fontSize: "12px",
                  color: "rgba(255,255,255,0.3)",
                  letterSpacing: "2px",
                }}
              >
                STATUS
              </div>
              <div
                style={{
                  fontSize: "28px",
                  fontWeight: 800,
                  color: "#00ff88",
                }}
              >
                ON-CHAIN
              </div>
            </div>
            {shortWallet && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <div
                  style={{
                    fontSize: "12px",
                    color: "rgba(255,255,255,0.3)",
                    letterSpacing: "2px",
                  }}
                >
                  CALLER
                </div>
                <div
                  style={{
                    fontSize: "28px",
                    fontWeight: 800,
                    color: "rgba(255,255,255,0.6)",
                  }}
                >
                  {shortWallet}
                </div>
              </div>
            )}
          </div>

          {/* Bottom bar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: "24px",
              paddingTop: "16px",
              borderTop: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <div
              style={{
                fontSize: "13px",
                color: "rgba(255,255,255,0.2)",
              }}
            >
              callitt.vercel.app
            </div>
            <div
              style={{
                fontSize: "13px",
                color: "rgba(255,255,255,0.2)",
              }}
            >
              Built on X Layer
            </div>
          </div>
        </div>

        {/* Green accent line at top */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "4px",
            background: "linear-gradient(90deg, transparent, #00ff88, transparent)",
            display: "flex",
          }}
        />
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
