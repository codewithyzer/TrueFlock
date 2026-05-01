import { useState } from "react";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";
import { useProgram } from "./useProgram";
import { authorityPda, participantPda } from "./pdas";
import { timeRpc } from "./txTiming";

export function useIssueCertificate() {
  const { publicKey } = useWallet();
  const program = useProgram();

  const [loading, setLoading] = useState(false);

  async function issueCertificate(batch: PublicKey, certificateId: string) {
    if (!program || !publicKey) {
      throw new Error("Wallet/program not ready");
    }

    const authority = authorityPda();
    const certifier = participantPda(publicKey);

    const [certificatePda] = PublicKey.findProgramAddressSync(
      [Buffer.from("certificate"), batch.toBuffer()],
      program.programId
    );

    setLoading(true);

    try {
      const { tx, durationMs } = await timeRpc(
        program.methods
          .issueCertificate(certificateId)
          .accounts({
            authority,
            certifier,
            batch,
            certificate: certificatePda,
            certifierPayer: publicKey,
            systemProgram: SystemProgram.programId,
          }),
        "confirmed",
        program.provider.connection
      );

      return { tx, durationMs };
    } finally {
      setLoading(false);
    }
  }

  return {
    issueCertificate,
    loading,
  };
}