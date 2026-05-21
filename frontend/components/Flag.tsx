"use client";

// Map team names to ISO 3166-1 alpha-2 codes for circle-flags
const TEAM_CODES: Record<string, string> = {
  Mexico: "mx",
  Colombia: "co",
  USA: "us",
  Morocco: "ma",
  Argentina: "ar",
  Peru: "pe",
  Brazil: "br",
  Serbia: "rs",
  England: "gb-eng",
  Denmark: "dk",
  France: "fr",
  Australia: "au",
  Germany: "de",
  Japan: "jp",
  Spain: "es",
  Netherlands: "nl",
  Portugal: "pt",
  Canada: "ca",
  Italy: "it",
  "South Korea": "kr",
  Nigeria: "ng",
  Senegal: "sn",
  Uruguay: "uy",
  Croatia: "hr",
};

interface FlagProps {
  team: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZES = {
  sm: { px: 24, cls: "w-6 h-6" },
  md: { px: 32, cls: "w-8 h-8" },
  lg: { px: 48, cls: "w-12 h-12" },
};

export function Flag({ team, size = "md", className = "" }: FlagProps) {
  const code = TEAM_CODES[team];
  const s = SIZES[size];

  if (!code) {
    return (
      <span className={`font-bold text-white/60 ${className}`}>
        {team.substring(0, 3).toUpperCase()}
      </span>
    );
  }

  return (
    <img
      src={`https://hatscripts.github.io/circle-flags/flags/${code}.svg`}
      width={s.px}
      height={s.px}
      alt={team}
      className={`${s.cls} rounded-full ${className}`}
      loading="lazy"
    />
  );
}
