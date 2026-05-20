export interface Match {
  id: number;
  homeTeam: string;
  awayTeam: string;
  homeFlagEmoji: string;
  awayFlagEmoji: string;
  kickoffUTC: number;
  group: string;
  venue: string;
  contractMatchId: number;
}

export const MATCHES: Match[] = [
  {
    id: 1,
    homeTeam: "Mexico",
    awayTeam: "Colombia",
    homeFlagEmoji: "\u{1F1F2}\u{1F1FD}",
    awayFlagEmoji: "\u{1F1E8}\u{1F1F4}",
    kickoffUTC: 1749682800, // 2026-06-11 21:00 UTC
    group: "A",
    venue: "Estadio Azteca, Mexico City",
    contractMatchId: 0,
  },
  {
    id: 2,
    homeTeam: "USA",
    awayTeam: "Morocco",
    homeFlagEmoji: "\u{1F1FA}\u{1F1F8}",
    awayFlagEmoji: "\u{1F1F2}\u{1F1E6}",
    kickoffUTC: 1749758400, // 2026-06-12 18:00 UTC
    group: "B",
    venue: "SoFi Stadium, Los Angeles",
    contractMatchId: 1,
  },
  {
    id: 3,
    homeTeam: "Argentina",
    awayTeam: "Peru",
    homeFlagEmoji: "\u{1F1E6}\u{1F1F7}",
    awayFlagEmoji: "\u{1F1F5}\u{1F1EA}",
    kickoffUTC: 1749855600, // 2026-06-13 21:00 UTC
    group: "C",
    venue: "Hard Rock Stadium, Miami",
    contractMatchId: 2,
  },
  {
    id: 4,
    homeTeam: "Brazil",
    awayTeam: "Serbia",
    homeFlagEmoji: "\u{1F1E7}\u{1F1F7}",
    awayFlagEmoji: "\u{1F1F7}\u{1F1F8}",
    kickoffUTC: 1749931200, // 2026-06-14 18:00 UTC
    group: "D",
    venue: "AT&T Stadium, Dallas",
    contractMatchId: 3,
  },
  {
    id: 5,
    homeTeam: "England",
    awayTeam: "Denmark",
    homeFlagEmoji: "\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}",
    awayFlagEmoji: "\u{1F1E9}\u{1F1F0}",
    kickoffUTC: 1749942000, // 2026-06-14 21:00 UTC
    group: "E",
    venue: "MetLife Stadium, New York",
    contractMatchId: 4,
  },
  {
    id: 6,
    homeTeam: "France",
    awayTeam: "Australia",
    homeFlagEmoji: "\u{1F1EB}\u{1F1F7}",
    awayFlagEmoji: "\u{1F1E6}\u{1F1FA}",
    kickoffUTC: 1750017600, // 2026-06-15 18:00 UTC
    group: "F",
    venue: "Lincoln Financial Field, Philadelphia",
    contractMatchId: 5,
  },
  {
    id: 7,
    homeTeam: "Germany",
    awayTeam: "Japan",
    homeFlagEmoji: "\u{1F1E9}\u{1F1EA}",
    awayFlagEmoji: "\u{1F1EF}\u{1F1F5}",
    kickoffUTC: 1750028400, // 2026-06-15 21:00 UTC
    group: "G",
    venue: "Lumen Field, Seattle",
    contractMatchId: 6,
  },
  {
    id: 8,
    homeTeam: "Spain",
    awayTeam: "Netherlands",
    homeFlagEmoji: "\u{1F1EA}\u{1F1F8}",
    awayFlagEmoji: "\u{1F1F3}\u{1F1F1}",
    kickoffUTC: 1750104000, // 2026-06-16 18:00 UTC
    group: "H",
    venue: "Gillette Stadium, Boston",
    contractMatchId: 7,
  },
  {
    id: 9,
    homeTeam: "Portugal",
    awayTeam: "Canada",
    homeFlagEmoji: "\u{1F1F5}\u{1F1F9}",
    awayFlagEmoji: "\u{1F1E8}\u{1F1E6}",
    kickoffUTC: 1750114800, // 2026-06-16 21:00 UTC
    group: "A",
    venue: "BMO Stadium, Toronto",
    contractMatchId: 8,
  },
  {
    id: 10,
    homeTeam: "Italy",
    awayTeam: "South Korea",
    homeFlagEmoji: "\u{1F1EE}\u{1F1F9}",
    awayFlagEmoji: "\u{1F1F0}\u{1F1F7}",
    kickoffUTC: 1750190400, // 2026-06-17 18:00 UTC
    group: "B",
    venue: "Mercedes-Benz Stadium, Atlanta",
    contractMatchId: 9,
  },
  {
    id: 11,
    homeTeam: "Nigeria",
    awayTeam: "Senegal",
    homeFlagEmoji: "\u{1F1F3}\u{1F1EC}",
    awayFlagEmoji: "\u{1F1F8}\u{1F1F3}",
    kickoffUTC: 1750201200, // 2026-06-17 21:00 UTC
    group: "C",
    venue: "NRG Stadium, Houston",
    contractMatchId: 10,
  },
  {
    id: 12,
    homeTeam: "Uruguay",
    awayTeam: "Croatia",
    homeFlagEmoji: "\u{1F1FA}\u{1F1FE}",
    awayFlagEmoji: "\u{1F1ED}\u{1F1F7}",
    kickoffUTC: 1750276800, // 2026-06-18 18:00 UTC
    group: "D",
    venue: "Arrowhead Stadium, Kansas City",
    contractMatchId: 11,
  },
];

export const OUTCOME_LABELS = ["Home Win", "Draw", "Away Win"] as const;

export function getMatchState(state: number): string {
  const states = ["UPCOMING", "OPEN", "LIVE", "RESOLVED"];
  return states[state] || "UNKNOWN";
}

export function getMatchById(id: number): Match | undefined {
  return MATCHES.find((m) => m.id === id);
}

export function getMatchByContractId(contractMatchId: number): Match | undefined {
  return MATCHES.find((m) => m.contractMatchId === contractMatchId);
}
