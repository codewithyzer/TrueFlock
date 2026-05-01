import { useState } from "react";
import { PublicKey } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";
import { useProgram } from "./useProgram";
import { useParticipant } from "./useParticipant";
import { batchFlagPda } from "./pdas";
import { timeRpc } from "./txTiming";

export function useFlagBatch() {
  const program = useProgram();
  const participant = useParticipant();
  const { publicKey } = useWallet();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = () => setError(null);

  async function flagBatch(
    batchPubkey: PublicKey,
    reason: string
  ): Promise<{ tx: string; durationMs: number } | null> {
    if (!program) {
      setError("Program not available");
      return null;
    }

    if (!publicKey) {
      setError("Wallet not connected");
      return null;
    }

    if (!participant.exists || participant.role !== "Certifier" || participant.approval !== "Approved") {
      setError("Only approved certifiers can flag batches");
      return null;
    }

    if (!participant.pda) {
      setError("Participant PDA not found");
      return null;
    }

    setLoading(true);
    setError(null);

    try {
      const flagPda = batchFlagPda(batchPubkey);
      
      const { tx, durationMs } = await timeRpc(
        program.methods
          .flagBatch(reason)
          .accounts({
            certifier: participant.pda,
            batch: batchPubkey,
            flag: flagPda,
            certifierPayer: publicKey,
            systemProgram: PublicKey.default,
          }),
        "confirmed",
        program.provider.connection
      );

      return { tx, durationMs };
    } catch (e: any) {
      console.error("Failed to flag batch:", e);
      const errorMessage = e?.message || "Failed to flag batch";
      setError(errorMessage);
      return null;
    } finally {
      setLoading(false);
    }
  }

  return {
    flagBatch,
    loading,
    error,
    clearError,
  };
}
