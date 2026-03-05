import { useState } from "react";
import { PublicKey } from "@solana/web3.js";
import BN from "bn.js";
import { useProgram } from "./useProgram";
import { participantPda } from "./pdas";

export type TraceParticipant = {
  wallet: string;
  role: string;
  approval: string;
} | null;

export type TraceResult = {
  batchPubkey: string;
  batch: any | null;
  ingredients: any[];
  certificate: any | null;
  manufacturerInfo: TraceParticipant;
  supplierInfos: TraceParticipant[];
  certifierInfo: TraceParticipant;
};

function parseRoleName(roleObj: any): string {
  if (!roleObj) return "Unknown";
  if ("supplier" in roleObj || "Supplier" in roleObj) return "Supplier";
  if ("manufacturer" in roleObj || "Manufacturer" in roleObj) return "Manufacturer";
  if ("certifier" in roleObj || "Certifier" in roleObj) return "Certifier";
  return "Unknown";
}

function parseApprovalName(statusObj: any): string {
  if (!statusObj) return "Unknown";
  if ("pending" in statusObj || "Pending" in statusObj) return "Pending";
  if ("approved" in statusObj || "Approved" in statusObj) return "Approved";
  if ("rejected" in statusObj || "Rejected" in statusObj) return "Rejected";
  return "Unknown";
}

async function fetchParticipantInfo(program: any, wallet: PublicKey): Promise<TraceParticipant> {
  try {
    const pda = participantPda(wallet);
    const acc = await (program.account as any)["participant"].fetchNullable(pda);
    if (!acc) return null;
    return {
      wallet: wallet.toBase58(),
      role: parseRoleName(acc.role),
      approval: parseApprovalName(acc.approvalStatus ?? acc.approval_status),
    };
  } catch {
    return null;
  }
}

export function useTraceBatch() {
  const program = useProgram();

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TraceResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function traceBatch(batchId: number) {
    if (!program) return;

    setLoading(true);
    setError(null);

    try {
      const allBatches = await (program.account as any)["feedBatch"].all();

      const batchEntry = allBatches.find((x: any) => {
        const id = (x.account.batchId ?? x.account.batch_id) as BN;
        return id?.toNumber() === batchId;
      });

      if (!batchEntry) {
        setResult(null);
        setError(`Batch #${batchId} not found on-chain.`);
        return;
      }

      const batch = batchEntry.account;
      const batchPubkey = batchEntry.publicKey.toBase58();

      const ingredientAccounts = await Promise.all(
        batch.ingredients.map((pk: PublicKey) =>
          (program.account as any)["ingredient"].fetch(pk)
        )
      );

      let certificate = null;
      if (batch.certificate) {
        try {
          certificate = await (program.account as any)["certificate"].fetch(
            batch.certificate
          );
        } catch {
          // certificate account may not exist yet
        }
      }

      // Fetch participant info for manufacturer
      const mfgWallet: PublicKey | undefined = batch.manufacturerWallet ?? batch.manufacturer_wallet;
      const manufacturerInfo = mfgWallet ? await fetchParticipantInfo(program, mfgWallet) : null;

      // Fetch participant info for each ingredient's supplier
      const supplierInfos = await Promise.all(
        ingredientAccounts.map(async (ing: any) => {
          const sw: PublicKey | undefined = ing.supplierWallet ?? ing.supplier_wallet;
          return sw ? await fetchParticipantInfo(program, sw) : null;
        })
      );

      // Fetch certifier info
      let certifierInfo: TraceParticipant = null;
      if (certificate) {
        const cw: PublicKey | undefined = certificate.certifierWallet ?? certificate.certifier_wallet;
        if (cw) certifierInfo = await fetchParticipantInfo(program, cw);
      }

      setResult({
        batchPubkey,
        batch,
        ingredients: ingredientAccounts,
        certificate,
        manufacturerInfo,
        supplierInfos,
        certifierInfo,
      });
    } catch (e: any) {
      console.error(e);
      setError(e?.message ?? "Failed to trace batch");
    } finally {
      setLoading(false);
    }
  }

  return {
    traceBatch,
    loading,
    result,
    error,
  };
}