import { useCallback, useEffect, useMemo, useState } from "react";
import BN from "bn.js";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";
import { useProgram } from "./useProgram";
import { participantPda, authorityPda, batchPda } from "./pdas";

export type BatchRow = {
  pubkey: PublicKey;
  batchId: string;
  ingredientCount: number;
  certified: boolean;
  manufacturerWallet: string;
};

export function useBatches() {
  const { publicKey } = useWallet();
  const program = useProgram();

  const manufacturerParticipantPda = useMemo(() => {
    if (!publicKey) return null;
    return participantPda(publicKey);
  }, [publicKey]);

  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [items, setItems] = useState<BatchRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!program) return;

    setLoading(true);
    setError(null);

    try {
      const all = await (program.account as any)["feedBatch"].all();

      let rows: BatchRow[] = all.map((x: any) => {
        const acc = x.account;

        const batchIdBn: BN | undefined =
          acc.batchId ?? acc.batch_id;

        const manufacturerWalletPk: PublicKey | undefined =
          acc.manufacturerWallet ?? acc.manufacturer_wallet;

        return {
          pubkey: x.publicKey,
          batchId: batchIdBn ? batchIdBn.toString(10) : "—",
          ingredientCount: acc.ingredients?.length ?? 0,
          certified: acc.certified ?? false,
          manufacturerWallet: manufacturerWalletPk
            ? manufacturerWalletPk.toBase58()
            : "—",
        };
      });

      // show only batches created by this manufacturer
      if (publicKey) {
        rows = rows.filter(
          (row) => row.manufacturerWallet === publicKey.toBase58()
        );
      }

      setItems(rows.reverse());
    } catch (e: any) {
      console.error(e);
      setError(e?.message ?? "Failed to load batches");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [program, publicKey]);

  useEffect(() => {
    if (!publicKey) {
      setItems([]);
      setError(null);
      return;
    }
    refresh();
  }, [refresh, publicKey]);

  const createBatch = useCallback(
    async (batchIdNum: number, ingredientKeys: PublicKey[]) => {
      if (!program || !publicKey || !manufacturerParticipantPda) {
        throw new Error("Wallet/program not ready");
      }

      const batchId = new BN(batchIdNum);

      const auth = authorityPda();
      const batch = batchPda(manufacturerParticipantPda, batchId);

      setCreating(true);
      setError(null);

      try {
        const tx = await program.methods
          .createBatch(batchId, ingredientKeys)
          .accounts({
            authority: auth,
            manufacturer: manufacturerParticipantPda,
            batch,
            manufacturerPayer: publicKey,
            systemProgram: SystemProgram.programId,
          })
          .rpc();

        await refresh();

        return { tx, batchPda: batch };
      } finally {
        setCreating(false);
      }
    },
    [program, publicKey, manufacturerParticipantPda, refresh]
  );

  return {
    loading,
    creating,
    items,
    error,
    refresh,
    createBatch,
  };
}