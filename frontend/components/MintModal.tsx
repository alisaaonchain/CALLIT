"use client";

import { useState } from "react";
import { useWriteContract, useWaitForTransactionReceipt, useAccount, useSwitchChain } from "wagmi";
import { parseEther } from "viem";
import { CALLIT_MARKET_ADDRESS, CALLIT_MARKET_ABI } from "@/lib/contracts";
import { xlayerTestnet } from "@/lib/wagmi";
import { ConvictionReceipt } from "./ConvictionReceipt";

interface MintModalProps {
  matchId: number;
  homeTeam: string;
  awayTeam: string;
  homeFlagEmoji: string;
  awayFlagEmoji: string;
  matchGroup: string;
  isOpen: boolean;
  onClose: () => void;
}

export function MintModal({
  matchId,
  homeTeam,
  awayTeam,
  homeFlagEmoji,
  awayFlagEmoji,
  matchGroup,
  isOpen,
  onClose,
}: MintModalProps) {
  const [outcome, setOutcome] = useState<number>(0);
  const [amount, setAmount] = useState("0.01");
  const { isConnected, chainId, address } = useAccount();
  const { switchChainAsync } = useSwitchChain();

  const { data: hash, writeContract, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const outcomeLabels = [
    `${homeTeam} Win`,
    "Draw",
    `${awayTeam} Win`,
  ];

  const handleMint = async () => {
    if (!isConnected) return;
    try {
      if (chainId !== xlayerTestnet.id) {
        await switchChainAsync({ chainId: xlayerTestnet.id });
      }
      writeContract({
        address: CALLIT_MARKET_ADDRESS,
        abi: CALLIT_MARKET_ABI,
        functionName: "mint",
        args: [BigInt(matchId), outcome],
        value: parseEther(amount),
      });
    } catch (e) {
      console.error("Mint error:", e);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative glass rounded-2xl p-6 w-full max-w-md mx-4 border border-pitch/20 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold font-condensed tracking-wide">
            {isSuccess ? "CONVICTION LOCKED" : "MINT CONVICTION"}
          </h2>
          <button
            onClick={onClose}
            className="text-white/40 hover:text-white text-2xl leading-none"
          >
            &times;
          </button>
        </div>

        {isSuccess ? (
          <ConvictionReceipt
            homeTeam={homeTeam}
            awayTeam={awayTeam}
            homeFlagEmoji={homeFlagEmoji}
            awayFlagEmoji={awayFlagEmoji}
            outcomeLabel={outcomeLabels[outcome]}
            outcome={outcome}
            stakeAmount={amount}
            txHash={hash}
            matchGroup={matchGroup}
            contractMatchId={matchId}
            walletAddress={address}
          />
        ) : (
          <div className="space-y-4">
            <div>
              <label className="text-xs font-mono text-white/40 mb-2 block">
                YOUR PREDICTION
              </label>
              <div className="grid grid-cols-3 gap-2">
                {outcomeLabels.map((label, i) => (
                  <button
                    key={i}
                    onClick={() => setOutcome(i)}
                    className={`py-3 px-2 rounded-lg text-sm font-bold font-condensed tracking-wide transition-all ${
                      outcome === i
                        ? "bg-pitch text-black glow-pitch"
                        : "glass text-white/60 hover:text-white hover:border-white/20"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-mono text-white/40 mb-2 block">
                STAKE AMOUNT (OKB)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.001"
                  min="0.001"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 font-mono text-white focus:border-pitch/50 focus:outline-none transition-colors"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex gap-1">
                  {["0.01", "0.05", "0.1"].map((val) => (
                    <button
                      key={val}
                      onClick={() => setAmount(val)}
                      className="px-2 py-1 text-xs font-mono bg-white/5 rounded hover:bg-white/10 text-white/50 hover:text-white transition-colors"
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {error && (
              <div className="text-red-400 text-xs font-mono p-3 bg-red-400/10 rounded-lg break-all">
                {error.message.includes("User rejected")
                  ? "Transaction rejected"
                  : error.message.slice(0, 300)}
              </div>
            )}

            <button
              onClick={handleMint}
              disabled={isPending || isConfirming || !isConnected}
              className={`w-full py-4 rounded-lg text-lg font-bold font-condensed tracking-wider transition-all ${
                isPending || isConfirming
                  ? "bg-white/10 text-white/30 cursor-wait"
                  : !isConnected
                    ? "bg-white/5 text-white/20 cursor-not-allowed"
                    : "bg-pitch text-black hover:bg-pitch-dark glow-pitch"
              }`}
            >
              {isPending
                ? "CONFIRM IN WALLET..."
                : isConfirming
                  ? "MINTING..."
                  : !isConnected
                    ? "CONNECT WALLET FIRST"
                    : `MINT ${outcomeLabels[outcome]} NFT`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
