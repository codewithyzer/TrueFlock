import { useCallback, useEffect, useState } from "react";
import { PublicKey } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";
import { useProgram } from "./useProgram";

export type BatchRow = {
  pubkey: PublicKey;
  batchId: string;
  certified: boolean;
  manufacturerWallet: string;
  createdAt: number | null;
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

        return {
          pubkey: x.publicKey,
          batchId: acc.batchId?.toString() ?? "—",
          certified: acc.certified,
          manufacturerWallet:
            acc.manufacturerWallet?.toBase58() ??
            acc.manufacturer_wallet?.toBase58() ??
            "—",
          createdAt: createdAtNum,
        };
      });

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