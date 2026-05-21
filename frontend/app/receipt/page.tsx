import { Metadata } from "next";
import { redirect } from "next/navigation";

const MATCH_DATA: Record<string, { home: string; away: string }> = {
  "0": { home: "Mexico", away: "Colombia" },
  "1": { home: "USA", away: "Morocco" },
  "2": { home: "Argentina", away: "Peru" },
  "3": { home: "Brazil", away: "Serbia" },
  "4": { home: "England", away: "Denmark" },
  "5": { home: "France", away: "Australia" },
  "6": { home: "Germany", away: "Japan" },
  "7": { home: "Spain", away: "Netherlands" },
  "8": { home: "Portugal", away: "Canada" },
  "9": { home: "Italy", away: "South Korea" },
  "10": { home: "Nigeria", away: "Senegal" },
  "11": { home: "Uruguay", away: "Croatia" },
};

const OUTCOME_LABELS = ["Home Win", "Draw", "Away Win"];

interface Props {
  searchParams: Promise<{ match?: string; outcome?: string; stake?: string; wallet?: string }>;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  const matchId = params.match ?? "0";
  const outcome = parseInt(params.outcome ?? "0");
  const stake = params.stake ?? "0.01";
  const wallet = params.wallet ?? "";

  const match = MATCH_DATA[matchId] ?? MATCH_DATA["0"];
  const outcomeLabel = OUTCOME_LABELS[outcome] ?? "Home Win";

  const prediction =
    outcome === 1
      ? `${match.home} draws ${match.away}`
      : outcome === 2
        ? `${match.away} beats ${match.home}`
        : `${match.home} beats ${match.away}`;

  const title = `CALLIT - ${prediction}`;
  const description = `${stake} OKB staked on ${outcomeLabel}. Locked on-chain via CALLIT on X Layer.`;

  const ogParams = new URLSearchParams({
    match: matchId,
    outcome: outcome.toString(),
    stake,
    ...(wallet ? { wallet } : {}),
  });

  const ogImageUrl = `https://callitt.vercel.app/api/og?${ogParams.toString()}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: ogImageUrl, width: 1200, height: 630 }],
      type: "website",
      siteName: "CALLIT",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function ReceiptPage({ searchParams }: Props) {
  const params = await searchParams;
  const matchId = params.match ?? "0";
  // Find the match ID in our list (1-indexed for the route)
  const pageId = parseInt(matchId) + 1;
  redirect(`/match/${pageId}`);
}
