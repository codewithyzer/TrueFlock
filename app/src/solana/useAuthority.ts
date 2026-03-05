import { useEffect, useMemo, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { useProgram } from "./useProgram";
import { authorityPda } from "./pdas";

export function useAuthority() {
  const { publicKey } = useWallet();
  const program = useProgram();

  const pda = useMemo(() => authorityPda(), []);
  const [authorityPubkey, setAuthorityPubkey] = useState<PublicKey | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAuthority = useMemo(() => {
    if (!publicKey || !authorityPubkey) return false;
    return publicKey.equals(authorityPubkey);
  }, [publicKey, authorityPubkey]);

  async function refresh() {
    if (!program) return;
    setLoading(true);
    setError(null);

    try {
      const acc = await (program.account as any)["authority"].fetch(pda);
      setAuthorityPubkey((acc as any).authority as PublicKey);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load authority");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!publicKey) {
      setError(null);
      return;
    }
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [program, publicKey?.toBase58()]);

  return { pda, authorityPubkey, isAuthority, loading, error, refresh };
}