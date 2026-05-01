import { useCallback, useEffect, useMemo, useState } from "react";
import BN from "bn.js";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";
import { useProgram } from "./useProgram";
import { participantPda, authorityPda, batchPda, certificatePda, batchFlagPda } from "./pdas";
import { fetchProfileForParticipant } from "./useParticipantProfile";
import { timeRpc } from "./txTiming";

export type BatchRow = {
  pubkey: PublicKey;
  batchId: string;
  ingredientCount: number;
  certified: boolean;
  flagged: boolean;
  flagReason?: string;
  flaggedAt?: number;
  manufacturerWallet: string;
  manufacturerOrgName: string | null;
  createdAt: number | null;
  certifiedAt: number | null;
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

        const createdAtVal = acc.createdAt ?? acc.created_at;
        let createdAtNum: number | null = null;
        if (createdAtVal) {
          createdAtNum = typeof createdAtVal === "number" ? createdAtVal : createdAtVal.toNumber?.() ?? null;
          // Only treat as invalid if it's exactly 0 (Unix epoch), not small positive numbers
          if (createdAtNum === 0) createdAtNum = null;
        }

        return {
          pubkey: x.publicKey,
          batchId: batchIdBn ? batchIdBn.toString(10) : "—",
          ingredientCount: acc.ingredients?.length ?? 0,
          certified: acc.certified ?? false,
          flagged: false, // filled below
          flagReason: undefined, // filled below
          flaggedAt: undefined, // filled below
          manufacturerWallet: manufacturerWalletPk
            ? manufacturerWalletPk.toBase58()
            : "—",
          manufacturerOrgName: null, // filled below
          createdAt: createdAtNum,
          certifiedAt: null, // filled below
        };
      });

      // show only batches created by this manufacturer
      if (publicKey) {
        rows = rows.filter(
          (row) => row.manufacturerWallet === publicKey.toBase58()
        );
      }

      // Fetch certificate issued_at for certified batches
      const certifiedRows = rows.filter((r) => r.certified);
      for (const row of certifiedRows) {
        try {
          const certPda = certificatePda(row.pubkey);
          const cert = await (program.account as any)["certificate"].fetchNullable(certPda);
          if (cert) {
            const ia = cert.issuedAt ?? cert.issued_at;
            row.certifiedAt = ia ? (typeof ia === "number" ? ia : ia.toNumber?.() ?? null) : null;
          }
        } catch {
          // certificate may not exist
        }
      }

      // Fetch flag information for all batches
      for (const row of rows) {
        try {
          const flagPda = batchFlagPda(row.pubkey);
          const flag = await (program.account as any)["batchFlag"].fetchNullable(flagPda);
          if (flag) {
            row.flagged = true;
            row.flagReason = flag.reason;
            const fa = flag.flaggedAt ?? flag.flagged_at;
            row.flaggedAt = fa ? (typeof fa === "number" ? fa : fa.toNumber?.() ?? null) : null;
          }
        } catch {
          // flag may not exist
          row.flagged = false;
        }
      }

      // Fetch manufacturer org names
      for (const row of rows) {
        try {
          if (row.manufacturerWallet !== "—") {
            const pda = participantPda(new PublicKey(row.manufacturerWallet));
            const name = await fetchProfileForParticipant(program, pda);
            row.manufacturerOrgName = name;
          }
        } catch {
          row.manufacturerOrgName = null;
        }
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
        const { tx, durationMs } = await timeRpc(
          program.methods
            .createBatch(batchId, ingredientKeys)
            .accounts({
              authority: auth,
              manufacturer: manufacturerParticipantPda,
              batch,
              manufacturerPayer: publicKey,
              systemProgram: SystemProgram.programId,
            }),
          "confirmed",
          program.provider.connection
        );

        await refresh();

        return { tx, durationMs, batchPda: batch };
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