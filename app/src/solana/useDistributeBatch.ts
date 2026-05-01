import { useCallback } from "react";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";
import { useProgram } from "./useProgram";
import { participantPda, distributionPda } from "./pdas";
import { timeRpc } from "./txTiming";

export function useDistributeBatch() {
  const { publicKey } = useWallet();
  const program = useProgram();

  const distributeBatch = useCallback(
    async (batchPubkey: PublicKey, destination: string) => {
      if (!program || !publicKey) {
        throw new Error("Wallet/program not ready");
      }

      const distributorPda = participantPda(publicKey);
      const distPda = distributionPda(batchPubkey);

      const { tx, durationMs } = await timeRpc(
        program.methods
          .distributeBatch(destination)
          .accounts({
            distributor: distributorPda,
            batch: batchPubkey,
            distribution: distPda,
            distributorPayer: publicKey,
            systemProgram: SystemProgram.programId,
          }),
        "confirmed",
        program.provider.connection
      );

      return { tx, durationMs, distributionPda: distPda };
    },
    [program, publicKey]
  );

  return { distributeBatch };
}
