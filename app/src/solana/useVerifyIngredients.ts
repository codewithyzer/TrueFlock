import { PublicKey } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";
import { useProgram } from "./useProgram";
import { participantPda } from "./pdas";
import { authorityPda } from "./pdas";
import { timeRpc } from "./txTiming";

export function useVerifyIngredient() {
  const { publicKey } = useWallet();
  const program = useProgram();

  async function verify(ingredient: PublicKey, approved: boolean) {
    if (!program || !publicKey) throw new Error("Wallet not connected");

    const certifierParticipant = participantPda(publicKey);
    const authority = authorityPda();

    const { tx, durationMs } = await timeRpc(
      program.methods
        .verifyIngredient(approved)
        .accounts({
          authority,
          certifier: certifierParticipant,
          ingredient,
          certifierPayer: publicKey,
        }),
      "confirmed",
      program.provider.connection
    );

    return { tx, durationMs };
  }

  return { verify };
}