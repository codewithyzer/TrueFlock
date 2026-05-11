import { useCallback, useEffect, useMemo, useState } from "react";
import BN from "bn.js";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";
import { useProgram } from "./useProgram";
import { participantPda, authorityPda, ingredientPda } from "./pdas";
import { fetchProfileForParticipant } from "./useParticipantProfile";
import { timeRpc } from "./txTiming";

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
  supplierOrgName: string | null;
  createdAt: number | null;
  verifiedAt: number | null;
};

export function useIngredients(options?: {
  onlyMine?: boolean;
  onlyPending?: boolean;
  programOverride?: any;
}) {
  const { publicKey } = useWallet();
  const ownProgram = useProgram();
  const program = options?.programOverride ?? ownProgram;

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
          createdAt: (() => {
            const v = acc.createdAt ?? acc.created_at;
            if (!v) return null;
            const n = typeof v === "number" ? v : v.toNumber?.() ?? null;
            return n !== 0 ? n : null;
          })(),
          verifiedAt: (() => {
            const v = acc.verifiedAt ?? acc.verified_at;
            if (!v) return null;
            const n = typeof v === "number" ? v : v.toNumber?.() ?? null;
            return n && n > 0 ? n : null;
          })(),
          supplierOrgName: null,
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

      // Fetch supplier org names (deduplicated)
      const uniqueWallets = [...new Set(rows.map((r) => r.supplierWallet).filter((w) => w !== "\u2014"))];
      const orgNameMap = new Map<string, string | null>();
      await Promise.all(
        uniqueWallets.map(async (wallet) => {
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
        row.supplierOrgName = orgNameMap.get(row.supplierWallet) ?? null;
      }

      setItems(rows.reverse());
    } catch (e: any) {
      console.error(e);
      setError(e?.message ?? "Failed to load ingredients");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [program, publicKey, options?.onlyMine, options?.onlyPending]);

  useEffect(() => {
    if (options?.programOverride) {
      refresh();
      return;
    }
    if (!publicKey) {
      setItems([]);
      setError(null);
      return;
    }
    refresh();
  }, [refresh, publicKey, options?.programOverride]);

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
        const { tx, durationMs } = await timeRpc(
          program.methods
            .createIngredient(ingredientId, name, description)
            .accounts({
              authority: authPda,
              supplier: supplierParticipantPda,
              ingredient: ingPda,
              supplierPayer: publicKey,
              systemProgram: SystemProgram.programId,
            }),
          "confirmed",
          program.provider.connection
        );

        await refresh();

        return { tx, durationMs, ingredientPda: ingPda };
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