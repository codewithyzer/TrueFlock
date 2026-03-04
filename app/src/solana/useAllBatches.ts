import { useCallback, useEffect, useState } from "react";
import { PublicKey } from "@solana/web3.js";
import { useProgram } from "./useProgram";

export type BatchRow = {
  pubkey: PublicKey;
  batchId: string;
  certified: boolean;
  manufacturerWallet: string;
};

export function useAllBatches() {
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

        return {
          pubkey: x.publicKey,
          batchId: acc.batchId?.toString() ?? "—",
          certified: acc.certified,
          manufacturerWallet:
            acc.manufacturerWallet?.toBase58() ??
            acc.manufacturer_wallet?.toBase58() ??
            "—",
        };
      });

      setItems(rows);
    } finally {
      setLoading(false);
    }
  }, [program]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    items,
    loading,
    refresh,
  };
}