import { useEffect, useMemo, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { useProgram } from "./useProgram";
import { participantPda } from "./pdas";

type RoleName = "Supplier" | "Manufacturer" | "Certifier" | "Distributor" | "Unknown";
type ApprovalName = "Pending" | "Approved" | "Rejected" | "Unknown";

function parseRole(roleObj: any): RoleName {
  if (!roleObj) return "Unknown";
  if ("supplier" in roleObj) return "Supplier";
  if ("manufacturer" in roleObj) return "Manufacturer";
  if ("certifier" in roleObj) return "Certifier";
  // sometimes Anchor serializes as { Supplier: {} } etc.
  if ("Supplier" in roleObj) return "Supplier";
  if ("Manufacturer" in roleObj) return "Manufacturer";
  if ("Certifier" in roleObj) return "Certifier";
  if ("distributor" in roleObj) return "Distributor";
  if ("Distributor" in roleObj) return "Distributor";
  return "Unknown";
}

function parseApproval(statusObj: any): ApprovalName {
  if (!statusObj) return "Unknown";
  if ("pending" in statusObj || "Pending" in statusObj) return "Pending";
  if ("approved" in statusObj || "Approved" in statusObj) return "Approved";
  if ("rejected" in statusObj || "Rejected" in statusObj) return "Rejected";
  return "Unknown";
}

export function useParticipant() {
  const { publicKey } = useWallet();
  const program = useProgram();

  const pda = useMemo(() => (publicKey ? participantPda(publicKey) : null), [publicKey]);

  const [loading, setLoading] = useState(false);
  const [exists, setExists] = useState(false);
  const [role, setRole] = useState<RoleName>("Unknown");
  const [approval, setApproval] = useState<ApprovalName>("Unknown");
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    if (!program || !pda) return;
    setLoading(true);
    setError(null);

    try {
      const acc = await (program.account as any)["participant"].fetchNullable(pda as PublicKey);
      if (!acc) {
        setExists(false);
        setRole("Unknown");
        setApproval("Unknown");
        return;
      }
      setExists(true);
      setRole(parseRole((acc as any).role));
      setApproval(parseApproval((acc as any).approval_status ?? (acc as any).approvalStatus));
    } catch (e: any) {
      setError(e?.message ?? "Failed to load participant");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!publicKey) {
      setExists(false);
      setRole("Unknown");
      setApproval("Unknown");
      setError(null);
      return;
    }
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [program, pda?.toBase58(), publicKey?.toBase58()]);

  return { pda, loading, exists, role, approval, error, refresh };
}