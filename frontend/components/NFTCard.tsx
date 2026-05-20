"use client";

import { useState, useEffect } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useSwitchChain } from "wagmi";
import { formatEther, parseEther } from "viem";
import { CALLIT_NFT_ADDRESS, CALLIT_NFT_ABI, CALLIT_MARKET_ADDRESS, CALLIT_MARKET_ABI } from "@/lib/contracts";
import { xlayerTestnet } from "@/lib/wagmi";

const OUTCOME_COLORS = ["text-pitch", "text-white/60", "text-red-400"];

interface NFTCardProps {
  tokenId: number;
  outcome: number;
  stakeAmount: bigint;
  claimed: boolean;
  label: string;
  isResolved: boolean;
  isWinner: boolean;
  canTrade: boolean;
}

export function NFTCard({
  tokenId,
  outcome,
  stakeAmount,
  claimed,
  label,
  isResolved,
  isWinner,
  canTrade,
}: NFTCardProps) {
  const { chainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const [price, setPrice] = useState("0.02");
  const [step, setStep] = useState<"idle" | "approving" | "listing" | "done">("idle");

  // Approve hook
  const { data: approveHash, writeContract: writeApprove, isPending: approvePending, error: approveError } = useWriteContract();
  const { isSuccess: approveConfirmed } = useWaitForTransactionReceipt({ hash: approveHash });

  // List hook
  const { data: listHash, writeContract: writeList, isPending: listPending, error: listError } = useWriteContract();
  const { isSuccess: listConfirmed } = useWaitForTransactionReceipt({ hash: listHash });

  // Claim hook
  const { data: claimHash, writeContract: writeClaim, isPending: claimPending } = useWriteContract();
  const { isLoading: claimConfirming, isSuccess: claimConfirmed } = useWaitForTransactionReceipt({ hash: claimHash });

  const ensureChain = async () => {
    if (chainId !== xlayerTestnet.id) {
      await switchChainAsync({ chainId: xlayerTestnet.id });
    }
  };

  // Step 2: After approve confirms, send the list tx
  useEffect(() => {
    if (approveConfirmed && step === "approving") {
      setStep("listing");
      writeList({
        address: CALLIT_MARKET_ADDRESS,
        abi: CALLIT_MARKET_ABI,
        functionName: "list",
        args: [BigInt(tokenId), parseEther(price)],
      });
    }
  }, [approveConfirmed, step]);

  // Step 3: After list confirms
  useEffect(() => {
    if (listConfirmed && step === "listing") {
      setStep("done");
    }
  }, [listConfirmed, step]);

  // Reset on errors
  useEffect(() => {
    if (approveError || listError) {
      setStep("idle");
    }
  }, [approveError, listError]);

  const handleList = async () => {
    try {
      await ensureChain();
      setStep("approving");
      writeApprove({
        address: CALLIT_NFT_ADDRESS,
        abi: CALLIT_NFT_ABI,
        functionName: "approve",
        args: [CALLIT_MARKET_ADDRESS, BigInt(tokenId)],
      });
    } catch (e) {
      setStep("idle");
    }
  };

  const handleClaim = async () => {
    try {
      await ensureChain();
      writeClaim({
        address: CALLIT_MARKET_ADDRESS,
        abi: CALLIT_MARKET_ABI,
        functionName: "claim",
        args: [BigInt(tokenId)],
      });
    } catch (e) {
      console.error("Claim error:", e);
    }
  };

  const isLoser = isResolved && !isWinner;

  return (
    <div
      className={`p-3 rounded-lg border transition-all ${
        isWinner
          ? "border-pitch/40 bg-pitch/5"
          : isLoser
            ? "border-red-500/20 bg-red-500/5 opacity-60"
            : "border-white/10 bg-white/5"
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-white/40">#{tokenId}</span>
          <span className={`font-bold font-condensed text-sm ${OUTCOME_COLORS[outcome]}`}>
            {label}
          </span>
        </div>
        <span className="text-xs font-mono text-white/50">
          {Number(formatEther(stakeAmount)).toFixed(3)} OKB
        </span>
      </div>

      <div className="flex items-center gap-2">
        {/* Claim for winners */}
        {isWinner && !claimed && (
          <button
            onClick={handleClaim}
            disabled={claimPending || claimConfirming}
            className="px-3 py-1.5 bg-pitch text-black text-xs font-bold font-condensed rounded-lg hover:bg-pitch-dark glow-pitch transition-all"
          >
            {claimPending ? "CONFIRM..." : claimConfirming ? "CLAIMING..." : "CLAIM WINNINGS"}
          </button>
        )}

        {isWinner && claimed && (
          <span className="text-pitch font-mono text-xs font-bold">CLAIMED</span>
        )}

        {claimConfirmed && (
          <span className="text-pitch font-mono text-xs font-bold">CLAIMED</span>
        )}

        {isLoser && (
          <span className="text-red-400/60 font-mono text-xs">LOST</span>
        )}

        {/* List for tradeable */}
        {canTrade && step !== "done" && (
          <div className="flex items-center gap-2 ml-auto">
            <input
              type="number"
              step="0.001"
              min="0.001"
              placeholder="0.02"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-20 bg-white/5 border border-white/10 rounded px-2 py-1 text-xs font-mono text-white focus:border-pitch/50 focus:outline-none"
            />
            <button
              onClick={handleList}
              disabled={step !== "idle"}
              className="px-3 py-1.5 bg-white/10 text-white text-xs font-bold font-condensed rounded-lg hover:bg-white/20 transition-all disabled:opacity-50"
            >
              {step === "approving" || approvePending
                ? "APPROVING..."
                : step === "listing" || listPending
                  ? "LISTING..."
                  : "LIST"}
            </button>
          </div>
        )}

        {step === "done" && (
          <span className="text-pitch font-mono text-xs ml-auto">LISTED!</span>
        )}
      </div>
    </div>
  );
}
