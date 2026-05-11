import { useCallback, useEffect, useState } from "react";
import { PublicKey } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";
import { useProgram } from "./useProgram";
import { participantPda, batchFlagPda, certificatePda } from "./pdas";
import { fetchProfileForParticipant } from "./useParticipantProfile";

export type BatchRow = {
  pubkey: PublicKey;
  batchId: string;
  certified: boolean;
  certifiedAt: number | null;
  manufacturerWallet: string;
  manufacturerOrgName: string | null;
  createdAt: number | null;
  ingredientCount: number;
  flagged: boolean;
  flagCategory: string | null;
  flagReason: string | null;
  flaggedAt: number | null;
};

export function useAllBatches(options?: { programOverride?: any }) {
  const { publicKey } = useWallet();
  const ownProgram = useProgram();
  const program = options?.programOverride ?? ownProgram;

  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<BatchRow[]>([]);

  const refresh = useCallback(async () => {
    if (!program) return;

    setLoading(true);

    try {
      const all = await (program.account as any)["feedBatch"].all();

      const rows = all.map((x: any) => {
        const acc = x.account;

        const createdAtVal = acc.createdAt ?? acc.created_at;
        let createdAtNum: number | null = null;
        if (createdAtVal) {
          createdAtNum = typeof createdAtVal === "number" ? createdAtVal : createdAtVal.toNumber?.() ?? null;
          if (createdAtNum && createdAtNum <= 0) createdAtNum = null;
        }

        const ingredients = acc.ingredients ?? [];
        return {
          pubkey: x.publicKey,
          batchId: acc.batchId?.toString() ?? "—",
          certified: acc.certified,
          certifiedAt: null, // filled below
          manufacturerWallet:
            acc.manufacturerWallet?.toBase58() ??
            acc.manufacturer_wallet?.toBase58() ??
            "—",
          manufacturerOrgName: null,
          createdAt: createdAtNum,
          ingredientCount: Array.isArray(ingredients) ? ingredients.length : 0,
          flagged: false,
          flagCategory: null,
          flagReason: null,
          flaggedAt: null,
        };
      });

      // Fetch manufacturer org names (deduplicated)
      const uniqueWallets: string[] = [...new Set(rows.map((r: BatchRow) => r.manufacturerWallet).filter((w: string) => w !== "—" && typeof w === "string") as string[])];
      const orgNameMap = new Map<string, string | null>();
      await Promise.all(
        uniqueWallets.map(async (wallet: string) => {
          try {
            const pda = participantPda(new PublicKey(wallet));
            const name = await fetchProfileForParticipant(program, pda);
            orgNameMap.set(wallet, name);
          } catch {
            orgNameMap.set(wallet, null);
          }
        })
      );
      for (const row of rows) {
        row.manufacturerOrgName = orgNameMap.get(row.manufacturerWallet) ?? null;
      }

      // Fetch batch flags
      await Promise.all(
        rows.map(async (row: BatchRow) => {
          try {
            const flagPda = batchFlagPda(row.pubkey);
            const flagAccount = await (program!.account as any).batchFlag.fetch(flagPda);
            
            row.flagged = true;
            row.flagCategory = flagAccount.category as string;
            row.flagReason = flagAccount.reason as string;
            row.flaggedAt = flagAccount.flaggedAt as number;
          } catch {
            // No flag exists for this batch
            row.flagged = false;
            row.flagCategory = null;
            row.flagReason = null;
            row.flaggedAt = null;
          }
        })
      );

      // Fetch certificates for certified batches
      await Promise.all(
        rows.filter((row: BatchRow) => row.certified).map(async (row: BatchRow) => {
          try {
            const certPda = certificatePda(row.pubkey);
            const cert = await (program!.account as any).certificate.fetch(certPda);
            const ia = cert.issuedAt ?? cert.issued_at;
            row.certifiedAt = ia ? (typeof ia === "number" ? ia : ia.toNumber?.() ?? null) : null;
          } catch {
            // certificate may not exist
            row.certifiedAt = null;
          }
        })
      );

      setItems(rows);
    } finally {
      setLoading(false);
    }
  }, [program]);

  useEffect(() => {
    if (options?.programOverride) {
      refresh();
      return;
    }
    if (!publicKey) {
      setItems([]);
      return;
    }
    refresh();
  }, [refresh, publicKey, options?.programOverride]);

  return {
    items,
    loading,
    refresh,
  };
}