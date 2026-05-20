"use client";

interface NFTGalleryProps {
  matchState: number;
  winningOutcome: number;
  homeTeam: string;
  awayTeam: string;
}

export function NFTGallery({
  matchState,
  winningOutcome,
  homeTeam,
  awayTeam,
}: NFTGalleryProps) {
  return (
    <div className="glass rounded-xl p-5">
      <h3 className="text-lg font-bold font-condensed tracking-wide mb-4">
        YOUR NFTS
      </h3>
      <p className="text-white/30 font-mono text-sm text-center py-4">
        Connect wallet to view your NFTs
      </p>
    </div>
  );
}
