import { useCallback, useEffect, useMemo, useState } from "react";
import BN from "bn.js";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";
import { useProgram } from "./useProgram";
import { participantPda, authorityPda, ingredientPda } from "./pdas";

type HalalName = "Pending" | "Approved" | "Rejected" | "Unknown";

function parseHalal(statusObj: any): HalalName {
  if (!statusObj) return "Unknown";
  if ("pending" in statusObj || "Pending" in statusObj) return "Pending";
  if ("approved" in statusObj || "Approved" in statusObj) return "Approved";
  if ("rejected" in statusObj || "Rejected" in statusObj) return "Rejected";
  return "Unknown";
}

export type IngredientRow = {
  pubkey: PublicKey;
  ingredientId: string;
  name: string;
  description: string;
  halalStatus: HalalName;
  supplierWallet: string;
};

export function useIngredients(options?: {
  onlyMine?: boolean;
  onlyPending?: boolean;
}) {
  const { publicKey } = useWallet();
  const program = useProgram();

  const supplierParticipantPda = useMemo(() => {
    if (!publicKey) return null;
    return participantPda(publicKey);
  }, [publicKey]);

  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [items, setItems] = useState<IngredientRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!program) return;

    setLoading(true);
    setError(null);

    try {
      const all = await (program.account as any)["ingredient"].all();

      let rows: IngredientRow[] = all.map((x: any) => {
        const acc = x.account;

        const supplierWalletPk: PublicKey | undefined =
          acc.supplierWallet ?? acc.supplier_wallet ?? acc.supplier;

        const ingredientIdBn: BN | undefined =
          acc.ingredientId ?? acc.ingredient_id;

        return {
          pubkey: x.publicKey as PublicKey,
          ingredientId: ingredientIdBn ? ingredientIdBn.toString(10) : "—",
          name: acc.name ?? "",
          description: acc.description ?? "",
          halalStatus: parseHalal(acc.halalStatus ?? acc.halal_status),
          supplierWallet: supplierWalletPk ? supplierWalletPk.toBase58() : "—",
        };
      });

      // show only my ingredients (SupplierPanel)
      if (options?.onlyMine && publicKey) {
        rows = rows.filter((row) => row.supplierWallet === publicKey.toBase58());
      }

      // show only pending (CertifierPanel)
      if (options?.onlyPending) {
        rows = rows.filter((row) => row.halalStatus === "Pending");
      }

      setItems(rows.reverse());
    } catch (e: any) {
      console.error(e);
      setError(e?.message ?? "Failed to load ingredients");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [program, publicKey, options]);

  useEffect(() => {
    if (!publicKey) {
      setItems([]);
      setError(null);
      return;
    }
    refresh();
  }, [refresh, publicKey]);

  const createIngredient = useCallback(
    async (ingredientIdNum: number, name: string, description: string) => {
      if (!program || !publicKey || !supplierParticipantPda) {
        throw new Error("Wallet/program not ready");
      }

      const ingredientId = new BN(ingredientIdNum);

      const authPda = authorityPda();
      const ingPda = ingredientPda(supplierParticipantPda, ingredientId);

      setCreating(true);
      setError(null);

      try {
        const tx = await program.methods
          .createIngredient(ingredientId, name, description)
          .accounts({
            authority: authPda,
            supplier: supplierParticipantPda,
            ingredient: ingPda,
            supplierPayer: publicKey,
            systemProgram: SystemProgram.programId,
          })
          .rpc();

        await refresh();

        return { tx, ingredientPda: ingPda };
      } finally {
        setCreating(false);
      }
    },
    [program, publicKey, supplierParticipantPda, refresh]
  );

  return {
    loading,
    creating,
    items,
    error,
    refresh,
    createIngredient,
    supplierParticipantPda,
  };
}