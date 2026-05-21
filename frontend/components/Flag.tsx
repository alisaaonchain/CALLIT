"use client";

// Map team names to ISO 3166-1 alpha-2 codes for flagcdn.com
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
  sm: { w: 24, h: 18, cls: "w-6 h-[18px]" },
  md: { w: 40, h: 30, cls: "w-10 h-[30px]" },
  lg: { w: 64, h: 48, cls: "w-16 h-12" },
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
      src={`https://flagcdn.com/w${s.w}/${code}.png`}
      srcSet={`https://flagcdn.com/w${s.w * 2}/${code}.png 2x`}
      width={s.w}
      height={s.h}
      alt={team}
      className={`${s.cls} rounded-sm object-cover ${className}`}
      loading="lazy"
    />
  );
}
