import { useState } from "react";
import { PublicKey } from "@solana/web3.js";
import BN from "bn.js";
import { useProgram } from "./useProgram";

export type TraceResult = {
  batch: any | null;
  ingredients: any[];
  certificate: any | null;
};

export function useTraceBatch() {
  const program = useProgram();

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TraceResult | null>(null);

  async function traceBatch(batchId: number) {
    if (!program) return;

    setLoading(true);

    try {
      const allBatches = await (program.account as any)["feedBatch"].all();

      const batchEntry = allBatches.find((x: any) => {
        const id = (x.account.batchId ?? x.account.batch_id) as BN;
        return id?.toNumber() === batchId;
      });

      if (!batchEntry) {
        setResult(null);
        return;
      }

      const batch = batchEntry.account;

      const ingredientAccounts = await Promise.all(
        batch.ingredients.map((pk: PublicKey) =>
          (program.account as any)["ingredient"].fetch(pk)
        )
      );

      let certificate = null;

      if (batch.certificate) {
        certificate = await (program.account as any)["certificate"].fetch(
          batch.certificate
        );
      }

      setResult({
        batch,
        ingredients: ingredientAccounts,
        certificate,
      });
    } finally {
      setLoading(false);
    }
  }

  return {
    traceBatch,
    loading,
    result,
  };
}