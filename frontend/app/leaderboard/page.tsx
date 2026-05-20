"use client";

const MOCK_LEADERS = [
  { rank: 1, address: "0x1a2b...3c4d", predictions: 12, wins: 9, profit: "2.340" },
  { rank: 2, address: "0x5e6f...7g8h", predictions: 8, wins: 6, profit: "1.890" },
  { rank: 3, address: "0x9i0j...1k2l", predictions: 15, wins: 10, profit: "1.450" },
  { rank: 4, address: "0x3m4n...5o6p", predictions: 6, wins: 4, profit: "0.980" },
  { rank: 5, address: "0x7q8r...9s0t", predictions: 10, wins: 5, profit: "0.650" },
];

export default function LeaderboardPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-4xl font-extrabold font-condensed tracking-tight mb-2">
          LEADERBOARD
        </h1>
        <p className="text-white/40 font-mono text-sm">
          Top callers ranked by total profit across all resolved matches
        </p>
      </div>

      <div className="glass rounded-xl overflow-hidden">
        <div className="grid grid-cols-6 gap-4 px-6 py-3 border-b border-white/5 text-xs font-mono text-white/30">
          <span>RANK</span>
          <span className="col-span-2">WALLET</span>
          <span className="text-center">CALLS</span>
          <span className="text-center">WIN RATE</span>
          <span className="text-right">PROFIT</span>
        </div>

        {MOCK_LEADERS.map((leader) => (
          <div
            key={leader.rank}
            className="grid grid-cols-6 gap-4 px-6 py-4 border-b border-white/5 hover:bg-white/5 transition-colors items-center"
          >
            <span
              className={`font-condensed font-bold text-lg ${
                leader.rank === 1
                  ? "text-yellow-400"
                  : leader.rank === 2
                    ? "text-gray-300"
                    : leader.rank === 3
                      ? "text-amber-600"
                      : "text-white/40"
              }`}
            >
              #{leader.rank}
            </span>
            <span className="col-span-2 font-mono text-sm text-white/70">
              {leader.address}
            </span>
            <span className="text-center font-mono text-sm text-white/50">
              {leader.predictions}
            </span>
            <span className="text-center font-mono text-sm text-pitch">
              {Math.round((leader.wins / leader.predictions) * 100)}%
            </span>
            <span className="text-right font-mono text-sm font-bold text-pitch">
              +{leader.profit} OKB
            </span>
          </div>
        ))}
      </div>

      <div className="text-center mt-8 text-white/20 font-mono text-xs">
        Leaderboard updates after each match resolution. Data sourced from on-chain events.
      </div>
    </div>
  );
}
