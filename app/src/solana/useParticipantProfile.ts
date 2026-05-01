import { useEffect, useState, useCallback } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import { useProgram } from "./useProgram";
import { participantPda, profilePda } from "./pdas";
import { timeRpc } from "./txTiming";

export function useParticipantProfile() {
  const { publicKey } = useWallet();
  const program = useProgram();

  const [organizationName, setOrganizationName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const pda = publicKey ? participantPda(publicKey) : null;
  const profPda = pda ? profilePda(pda) : null;

  const refresh = useCallback(async () => {
    if (!program || !profPda) return;
    setLoading(true);
    try {
      const acc = await (program.account as any)["participantProfile"].fetchNullable(profPda);
      setOrganizationName(acc ? acc.organizationName ?? acc.organization_name : null);
    } catch {
      setOrganizationName(null);
    } finally {
      setLoading(false);
    }
  }, [program, profPda?.toBase58()]);

  useEffect(() => {
    if (!publicKey) {
      setOrganizationName(null);
      return;
    }
    refresh();
  }, [publicKey?.toBase58(), refresh]);

  async function setProfile(name: string) {
    if (!program || !publicKey || !pda || !profPda) {
      throw new Error("Wallet not connected");
    }
    setSaving(true);
    try {
      const { tx, durationMs } = await timeRpc(
        program.methods
          .setParticipantProfile(name)
          .accounts({
            participant: pda,
            profile: profPda,
            signer: publicKey,
            systemProgram: SystemProgram.programId,
          }),
        "confirmed",
        program.provider.connection
      );
      setOrganizationName(name);
      return { tx, durationMs };
    } finally {
      setSaving(false);
    }
  }

  return {
    organizationName,
    loading,
    saving,
    profilePda: profPda,
    setProfile,
    refresh,
  };
}

/**
 * Fetch a profile for any participant PDA (not just the current wallet).
 * Useful for displaying org names in trace/admin panels.
 */
export async function fetchProfileForParticipant(
  program: any,
  participantKey: PublicKey
): Promise<string | null> {
  try {
    const pda = profilePda(participantKey);
    const acc = await (program.account as any)["participantProfile"].fetchNullable(pda);
    return acc ? (acc.organizationName ?? acc.organization_name ?? null) : null;
  } catch {
    return null;
  }
}
