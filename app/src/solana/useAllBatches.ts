import { useCallback, useEffect, useState } from "react";
import { PublicKey } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";
import { useProgram } from "./useProgram";
import { participantPda } from "./pdas";
import { fetchProfileForParticipant } from "./useParticipantProfile";

export type BatchRow = {
  pubkey: PublicKey;
  batchId: string;
  certified: boolean;
  manufacturerWallet: string;
  manufacturerOrgName: string | null;
  createdAt: number | null;
  ingredientCount: number;
};

export function useAllBatches() {
  const { publicKey } = useWallet();
  const program = useProgram();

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
          manufacturerWallet:
            acc.manufacturerWallet?.toBase58() ??
            acc.manufacturer_wallet?.toBase58() ??
            "—",
          manufacturerOrgName: null,
          createdAt: createdAtNum,
          ingredientCount: Array.isArray(ingredients) ? ingredients.length : 0,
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

      setItems(rows);
    } finally {
      setLoading(false);
    }
  }, [program]);

  useEffect(() => {
    if (!publicKey) {
      setItems([]);
      return;
    }
    refresh();
  }, [refresh, publicKey]);

  return {
    items,
    loading,
    refresh,
  };
}