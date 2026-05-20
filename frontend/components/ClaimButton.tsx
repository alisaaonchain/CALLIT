"use client";

import {
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { CALLIT_MARKET_ADDRESS, CALLIT_MARKET_ABI } from "@/lib/contracts";

interface ClaimButtonProps {
  tokenId: number;
  disabled?: boolean;
}

export function ClaimButton({ tokenId, disabled }: ClaimButtonProps) {
  const { data: hash, writeContract, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const handleClaim = () => {
    writeContract({
      address: CALLIT_MARKET_ADDRESS,
      abi: CALLIT_MARKET_ABI,
      functionName: "claim",
      args: [BigInt(tokenId)],
    });
  };

  if (isSuccess) {
    return (
      <span className="text-pitch font-mono text-sm font-bold">CLAIMED</span>
    );
  }

  return (
    <button
      onClick={handleClaim}
      disabled={disabled || isPending || isConfirming}
      className={`px-4 py-2 rounded-lg text-sm font-bold font-condensed tracking-wide transition-all ${
        disabled || isPending || isConfirming
          ? "bg-white/5 text-white/20 cursor-not-allowed"
          : "bg-pitch text-black hover:bg-pitch-dark glow-pitch"
      }`}
    >
      {isPending
        ? "CONFIRM..."
        : isConfirming
          ? "CLAIMING..."
          : "CLAIM WINNINGS"}
    </button>
  );
}
