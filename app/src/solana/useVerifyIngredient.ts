import { useState } from "react";
import { PublicKey } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";
import { useProgram } from "./useProgram";
import { authorityPda, participantPda } from "./pdas";

export function useVerifyIngredient() {
  const { publicKey } = useWallet();
  const program = useProgram();

  const [loading, setLoading] = useState(false);

  async function verifyIngredient(
    ingredient: PublicKey,
    approved: boolean
  ) {
    if (!program || !publicKey) {
      throw new Error("Wallet/program not ready");
    }

    const certifierParticipant = participantPda(publicKey);
    const authority = authorityPda();

    setLoading(true);

    try {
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
    } finally {
      setLoading(false);
    }
  }

  return {
    verifyIngredient,
    loading,
  };
}