import { PublicKey } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";
import { useProgram } from "./useProgram";
import { participantPda } from "./pdas";
import { authorityPda } from "./pdas";

export function useVerifyIngredient() {
  const { publicKey } = useWallet();
  const program = useProgram();

  async function verify(ingredient: PublicKey, approved: boolean) {
    if (!program || !publicKey) throw new Error("Wallet not connected");

    const certifierParticipant = participantPda(publicKey);
    const authority = authorityPda();

    const tx = await program.methods
      .verifyIngredient(approved)
      .accounts({
        authority,
        certifier: certifierParticipant,
        ingredient,
        certifierPayer: publicKey,
      })
      .rpc();

    return tx;
  }

  return { verify };
}