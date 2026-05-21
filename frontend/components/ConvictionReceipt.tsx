"use client";

interface ConvictionReceiptProps {
  homeTeam: string;
  awayTeam: string;
  homeFlagEmoji: string;
  awayFlagEmoji: string;
  outcomeLabel: string;
  outcome: number;
  stakeAmount: string;
  txHash?: string;
  matchGroup: string;
  contractMatchId: number;
  walletAddress?: string;
}

function getReceiptUrl(props: ConvictionReceiptProps) {
  const params = new URLSearchParams({
    match: props.contractMatchId.toString(),
    outcome: props.outcome.toString(),
    stake: props.stakeAmount,
    ...(props.walletAddress ? { wallet: props.walletAddress } : {}),
  });
  return `https://callitt.vercel.app/receipt?${params.toString()}`;
}

function getShareText(props: ConvictionReceiptProps) {
  const { homeTeam, awayTeam, homeFlagEmoji, awayFlagEmoji, outcomeLabel, stakeAmount } = props;
  const flag = (team: string, emoji: string) =>
    team === "England" ? "ENG" : emoji;

  const prediction =
    outcomeLabel === "Draw"
      ? `${flag(homeTeam, homeFlagEmoji)} ${homeTeam} draws ${awayTeam} ${flag(awayTeam, awayFlagEmoji)}`
      : outcomeLabel.includes(homeTeam)
        ? `${flag(homeTeam, homeFlagEmoji)} ${homeTeam} beats ${awayTeam}`
        : `${flag(awayTeam, awayFlagEmoji)} ${awayTeam} beats ${homeTeam}`;

  const receiptUrl = getReceiptUrl(props);
  return `I just called it.\n\n${prediction}\n\n${stakeAmount} OKB locked on-chain via @callitxq\n\nreceipts after full time 👀\n\n${receiptUrl}`;
}

export function ConvictionReceipt(props: ConvictionReceiptProps) {
  const {
    homeTeam,
    awayTeam,
    homeFlagEmoji,
    awayFlagEmoji,
    outcomeLabel,
    outcome,
    stakeAmount,
    txHash,
    matchGroup,
  } = props;

  const shareText = getShareText(props);
  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`;

  const outcomeColors = [
    "from-pitch/30 to-pitch/5 border-pitch/40",
    "from-white/20 to-white/5 border-white/30",
    "from-red-500/30 to-red-500/5 border-red-500/40",
  ];

  const homeFlag = homeTeam === "England" ? "ENG" : homeFlagEmoji;
  const awayFlag = awayTeam === "England" ? "ENG" : awayFlagEmoji;

  return (
    <div className="space-y-4">
      {/* Receipt card */}
      <div className={`rounded-xl border bg-gradient-to-b p-5 ${outcomeColors[outcome]}`}>
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-mono text-white/30 uppercase tracking-widest">
            Conviction Receipt
          </span>
          <span className="text-[10px] font-mono text-white/30">
            GROUP {matchGroup}
          </span>
        </div>

        <div className="border-b border-white/10 mb-4 pb-4">
          <div className="flex items-center justify-center gap-3 my-3">
            <div className="text-center">
              <div className="text-2xl sm:text-3xl">
                {homeTeam === "England" ? (
                  <span className="text-lg font-bold text-white/70">ENG</span>
                ) : (
                  homeFlag
                )}
              </div>
              <div className="text-xs font-condensed font-bold tracking-wide mt-1">
                {homeTeam}
              </div>
            </div>
            <span className="text-white/20 font-mono text-xs px-2">VS</span>
            <div className="text-center">
              <div className="text-2xl sm:text-3xl">
                {awayTeam === "England" ? (
                  <span className="text-lg font-bold text-white/70">ENG</span>
                ) : (
                  awayFlag
                )}
              </div>
              <div className="text-xs font-condensed font-bold tracking-wide mt-1">
                {awayTeam}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-mono text-white/40">MY CALL</span>
            <span className="text-sm font-condensed font-bold text-white">
              {outcomeLabel}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs font-mono text-white/40">STAKED</span>
            <span className="text-sm font-mono font-bold text-pitch">
              {stakeAmount} OKB
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs font-mono text-white/40">STATUS</span>
            <span className="text-xs font-mono text-pitch font-bold">
              LOCKED ON-CHAIN
            </span>
          </div>
        </div>

        {txHash && (
          <div className="mt-3 pt-3 border-t border-white/10">
            <a
              href={`https://www.okx.com/explorer/xlayer-test/tx/${txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] font-mono text-white/30 hover:text-pitch transition-colors break-all"
            >
              tx: {txHash.slice(0, 10)}...{txHash.slice(-8)}
            </a>
          </div>
        )}
      </div>

      {/* Share button */}
      <a
        href={twitterUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full py-3 rounded-xl text-sm font-bold font-condensed tracking-wider bg-white text-black hover:bg-white/90 transition-all flex items-center justify-center gap-2 block text-center"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
        SHARE ON X
      </a>
    </div>
  );
}
