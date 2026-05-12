import { useEffect, useMemo, useState, useCallback } from "react";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import {
    RefreshCw,
    CheckCircle2,
    XCircle,
    UserCheck,
    UserX,
    Zap,
    Info,
    Loader2,
    Clock,
    ChevronUp,
} from "lucide-react";
import { useProgram } from "../solana/useProgram";
import { useAuthority } from "../solana/useAuthority";
import { useToast } from "./Toast";
import { CopyAddress } from "./CopyAddress";
import { profilePda } from "../solana/pdas";
import { timeRpc, formatDuration } from "../solana/txTiming";
import { parseTxError } from "../solana/txErrors";

const DEFAULT_VISIBLE = 3;

type PendingParticipant = {
    pubkey: string;
    wallet: string;
    role: string;
    approval: string;
    organizationName: string | null;
};

function parseRoleName(roleObj: any): string {
    if (!roleObj) return "Unknown";
    if ("supplier" in roleObj || "Supplier" in roleObj) return "Supplier";
    if ("manufacturer" in roleObj || "Manufacturer" in roleObj) return "Manufacturer";
    if ("certifier" in roleObj || "Certifier" in roleObj) return "Certifier";
    if ("distributor" in roleObj || "Distributor" in roleObj) return "Distributor";
    return "Unknown";
}

function parseApprovalName(statusObj: any): string {
    if (!statusObj) return "Unknown";
    if ("pending" in statusObj || "Pending" in statusObj) return "Pending";
    if ("approved" in statusObj || "Approved" in statusObj) return "Approved";
    if ("rejected" in statusObj || "Rejected" in statusObj) return "Rejected";
    return "Unknown";
}

export function AdminPanel() {
    const program = useProgram();
    const authority = useAuthority();
    const { toast } = useToast();

    const [walletStr, setWalletStr] = useState("");
    const [busy, setBusy] = useState(false);

    const [pendingList, setPendingList] = useState<PendingParticipant[]>([]);
    const [approvedList, setApprovedList] = useState<PendingParticipant[]>([]);
    const [pendingLoading, setPendingLoading] = useState(false);
    const [pendingPage, setPendingPage] = useState(1);
    const [approvedPage, setApprovedPage] = useState(1);

    function getPaginatedItems<T>(items: T[], page: number): T[] {
        const startIndex = (page - 1) * DEFAULT_VISIBLE;
        const endIndex = startIndex + DEFAULT_VISIBLE;
        return items.slice(startIndex, endIndex);
    }

    function getTotalPages<T>(items: T[]): number {
        return Math.ceil(items.length / DEFAULT_VISIBLE);
    }

    const visiblePendingList = getPaginatedItems(pendingList, pendingPage);
    const visibleApprovedList = getPaginatedItems(approvedList, approvedPage);

    const fetchPending = useCallback(async () => {
        if (!program) return;
        setPendingLoading(true);
        try {
            const all = await (program.account as any)["participant"].all();
            const mapped = all.map((x: any) => {
                const acc = x.account;
                const approval = parseApprovalName(acc.approvalStatus ?? acc.approval_status);
                const role = parseRoleName(acc.role);
                const wallet = (acc.wallet ?? acc.participantWallet ?? acc.participant_wallet)?.toBase58?.() ?? "---";
                return { pubkey: x.publicKey.toBase58(), wallet, role, approval, organizationName: null as string | null };
            });

            // Fetch profiles sequentially to avoid 429 rate limits
            for (const p of mapped) {
                try {
                    const profPda = profilePda(new PublicKey(p.pubkey));
                    const profAcc = await (program.account as any)["participantProfile"].fetchNullable(profPda);
                    if (profAcc) p.organizationName = profAcc.organizationName ?? profAcc.organization_name ?? null;
                } catch { /* no profile */ }
            }
            setPendingList(mapped.filter((r: PendingParticipant) => r.approval === "Pending"));
            setApprovedList(mapped.filter((r: PendingParticipant) => r.approval === "Approved"));
        } catch (e) {
            console.error("Failed to fetch participants", e);
        } finally {
            setPendingLoading(false);
        }
    }, [program]);

    useEffect(() => {
        fetchPending();
    }, [fetchPending]);

    const authorityNotInitialized = useMemo(() => {
        return !!authority.error && authority.error.toLowerCase().includes("account does not exist");
    }, [authority.error]);

    const parsedWallet = useMemo(() => {
        try {
            return new PublicKey(walletStr.trim());
        } catch {
            return null;
        }
    }, [walletStr]);

    const participantPda = useMemo(() => {
        if (!program || !parsedWallet) return null;
        return PublicKey.findProgramAddressSync(
            [Buffer.from("participant"), parsedWallet.toBuffer()],
            program.programId
        )[0];
    }, [program, parsedWallet]);

    async function initializeAuthority() {
        if (!program) return toast("error", "No wallet", "Connect wallet first.");

        try {
            setBusy(true);

            const { tx, durationMs } = await timeRpc(
                program.methods
                    .initializeAuthority()
                    .accounts({
                        authority: authority.pda,
                        authorityKey: (program.provider as any).wallet.publicKey,
                        systemProgram: SystemProgram.programId,
                    }),
                "confirmed",
                program.provider.connection
            );

            toast("success", "Authority initialized", `Confirmed in ${formatDuration(durationMs)} • Tx: ${tx.slice(0, 16)}...`);
            await authority.refresh();
        } catch (e: any) {
            console.error(e);
            const fe = parseTxError(e, "Initialization");
            toast(fe.kind, fe.title, fe.message);
            if (fe.alreadyProcessed || fe.timedOut) await authority.refresh();
        } finally {
            setBusy(false);
        }
    }

    async function approveParticipant(approved: boolean, directWallet?: string) {
        if (!program) return toast("error", "Not ready", "Program not ready.");
        if (authorityNotInitialized) return toast("error", "Not initialized", "Authority is not initialized yet.");
        if (!authority.isAuthority) return toast("error", "Access denied", "You are not the Authority wallet.");

        let targetWallet: PublicKey | null = null;
        let targetPda: PublicKey | null = null;

        if (directWallet) {
            try {
                targetWallet = new PublicKey(directWallet);
                targetPda = PublicKey.findProgramAddressSync(
                    [Buffer.from("participant"), targetWallet.toBuffer()],
                    program.programId
                )[0];
            } catch {
                return toast("error", "Invalid address", "Could not parse wallet address.");
            }
        } else {
            targetWallet = parsedWallet;
            targetPda = participantPda;
        }

        if (!targetWallet || !targetPda) return toast("error", "Invalid address", "Enter a valid participant wallet address.");

        try {
            setBusy(true);

            const { tx, durationMs } = await timeRpc(
                program.methods
                    .approveParticipant(approved)
                    .accounts({
                        participant: targetPda,
                        approver: (program.provider as any).wallet.publicKey,
                    }),
                "confirmed",
                program.provider.connection
            );

            toast("success", `Participant ${approved ? "approved" : "rejected"}`, `Confirmed in ${formatDuration(durationMs)} • Tx: ${tx.slice(0, 16)}...`);
            fetchPending();
        } catch (e: any) {
            console.error(e);
            const fe = parseTxError(e, "Participant update");
            toast(fe.kind, fe.title, fe.message);
            if (fe.alreadyProcessed || fe.timedOut) fetchPending();
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="grid">
            {/* Authority State Card */}
            <div className="card">
                <h1 className="page-title">Authority Admin</h1>
                <p className="section-sub">
                    Manage the on-chain Authority account. The Authority wallet is responsible for
                    approving or rejecting participant role applications across the supply chain.
                </p>

                <div className="hr" />

                <div className="kv">
                    <div>Authority PDA</div>
                    <div><CopyAddress address={authority.pda.toBase58()} /></div>

                    <div>Authority Wallet</div>
                    <div>
                        {authority.loading
                            ? "Loading..."
                            : authorityNotInitialized
                                ? "Not initialized"
                                : authority.authorityPubkey
                                    ? <CopyAddress address={authority.authorityPubkey.toBase58()} />
                                    : <span className="status-badge not-set">N/A</span>}
                    </div>

                    <div>You are Authority</div>
                    <div>
                        {authorityNotInitialized
                            ? <span className="status-badge not-set">N/A</span>
                            : authority.loading
                                ? "Loading..."
                                : authority.isAuthority
                                    ? <span className="status-badge approved"><CheckCircle2 size={11} /> Yes</span>
                                    : <span className="status-badge rejected"><XCircle size={11} /> No</span>}
                    </div>
                </div>

                {authority.error && (
                    <div className="hint-box" style={{ marginTop: 14 }}>
                        <Info size={14} />
                        <span><strong>Status:</strong> {authorityNotInitialized ? "Authority PDA has not been initialized yet." : authority.error}</span>
                    </div>
                )}

                {authorityNotInitialized && (
                    <div style={{ marginTop: 14 }}>
                        <button className="green-btn" disabled={busy || !program} onClick={initializeAuthority}>
                            <Zap size={14} />
                            Initialize Authority
                        </button>
                        <div className="hint-box">
                            <Info size={14} />
                            <span>This should be done <strong>once per program deployment</strong>. The wallet that signs this transaction becomes the permanent Authority.</span>
                        </div>
                    </div>
                )}

                <div style={{ marginTop: 14 }}>
                    <button
                        className="green-btn"
                        disabled={busy || authority.loading}
                        onClick={authority.refresh}
                    >
                        <RefreshCw size={14} />
                        Refresh Authority
                    </button>
                </div>
            </div>

            {/* Approve / Reject Card */}
            <div className="card">
                <h2 className="section-heading">Participant Approval</h2>
                <p className="section-sub">
                    Paste a participant's wallet address to approve or reject their role application.
                    The address must belong to a wallet that has already submitted a role application.
                </p>

                <div className="hr" />

                <div className="label">Wallet Address</div>
                <input
                    className="app-input"
                    value={walletStr}
                    onChange={(e) => setWalletStr(e.target.value)}
                    placeholder="Participant wallet address (Base58)"
                />

                <div className="kv" style={{ marginTop: 10 }}>
                    <div>Derived PDA</div>
                    <div>{participantPda ? <CopyAddress address={participantPda.toBase58()} /> : <span className="status-badge not-set">N/A</span>}</div>
                </div>

                <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
                    <button
                        className="green-btn"
                        disabled={
                            busy ||
                            !program ||
                            authorityNotInitialized ||
                            !authority.isAuthority ||
                            !parsedWallet ||
                            !participantPda
                        }
                        onClick={() => approveParticipant(true)}
                    >
                        <UserCheck size={14} />
                        Approve
                    </button>

                    <button
                        className="roleBtn"
                        style={{ width: "auto", textAlign: "center" }}
                        disabled={
                            busy ||
                            !program ||
                            authorityNotInitialized ||
                            !authority.isAuthority ||
                            !parsedWallet ||
                            !participantPda
                        }
                        onClick={() => approveParticipant(false)}
                    >
                        <UserX size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} />
                        Reject
                    </button>
                </div>

                {!authorityNotInitialized && !authority.isAuthority && (
                    <div className="hint-box">
                        <Info size={14} />
                        <span>Connect the wallet that initialized the Authority to approve or reject participants.</span>
                    </div>
                )}
            </div>

            {/* Pending Role Approvals */}
            <div className="card" style={{ gridColumn: "1 / -1" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                    <h2 className="section-heading">Pending Role Applications</h2>
                    <button className="green-btn" disabled={pendingLoading} onClick={fetchPending} style={{ padding: "6px 12px", fontSize: 12 }}>
                        <RefreshCw size={12} />
                        Refresh
                    </button>
                </div>
                <p className="section-sub">
                    Participants who have applied for a supply chain role and are awaiting approval.
                </p>

                <div className="hr" />

                {pendingLoading && (
                    <div className="small" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Loader2 size={13} className="spin" /> Loading pending participants...
                    </div>
                )}

                {!pendingLoading && pendingList.length === 0 && (
                    <div className="hint-box">
                        <Info size={14} />
                        <span>No pending role applications at this time.</span>
                    </div>
                )}

                {!pendingLoading && pendingList.length > 0 && (
                    <>
                        <div style={{ display: "grid", gap: 10 }}>
                            {visiblePendingList.map((p) => (
                                <div key={p.pubkey} className="item-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                                    <div style={{ flex: 1, minWidth: 200 }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                                            <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15 }}>{p.role}</span>
                                            <span className="status-badge pending"><Clock size={11} /> Pending</span>
                                        </div>
                                        {p.organizationName && (
                                            <div className="small" style={{ marginBottom: 4, fontWeight: 600 }}>{p.organizationName}</div>
                                        )}
                                        <div style={{ marginBottom: 4 }}>
                                            <CopyAddress address={p.wallet} label="Wallet" />
                                        </div>
                                        <CopyAddress address={p.pubkey} label="PDA" />
                                    </div>
                                    <div style={{ display: "flex", gap: 8 }}>
                                        <button
                                            className="green-btn"
                                            disabled={busy || !authority.isAuthority}
                                            onClick={() => approveParticipant(true, p.wallet)}
                                            style={{ padding: "6px 14px", fontSize: 12 }}
                                        >
                                            <UserCheck size={13} /> Approve
                                        </button>
                                        <button
                                            className="roleBtn"
                                            style={{ width: "auto", padding: "6px 14px", fontSize: 12 }}
                                            disabled={busy || !authority.isAuthority}
                                            onClick={() => approveParticipant(false, p.wallet)}
                                        >
                                            <UserX size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} /> Reject
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                        {pendingList.length > DEFAULT_VISIBLE && (
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
                                <div className="small" style={{ color: "var(--text-secondary)" }}>
                                    Page {pendingPage} of {getTotalPages(pendingList)} ({pendingList.length} total)
                                </div>
                                <div style={{ display: "flex", gap: 8 }}>
                                    <button
                                        className="roleBtn"
                                        style={{ width: "auto" }}
                                        disabled={pendingPage === 1}
                                        onClick={() => setPendingPage(pendingPage - 1)}
                                    >
                                        <ChevronUp size={13} style={{ transform: "rotate(-90deg)", verticalAlign: "-2px", marginRight: 4 }} />
                                        Previous
                                    </button>
                                    <button
                                        className="roleBtn"
                                        style={{ width: "auto" }}
                                        disabled={pendingPage === getTotalPages(pendingList)}
                                        onClick={() => setPendingPage(pendingPage + 1)}
                                    >
                                        Next
                                        <ChevronUp size={13} style={{ transform: "rotate(90deg)", verticalAlign: "-2px", marginLeft: 4 }} />
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Approved Participants */}
            <div className="card" style={{ gridColumn: "1 / -1" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                    <h2 className="section-heading">Approved Participants</h2>
                </div>
                <p className="section-sub">
                    Active participants whose role applications have been approved.
                </p>

                <div className="hr" />

                {pendingLoading && (
                    <div className="small" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Loader2 size={13} className="spin" /> Loading...
                    </div>
                )}

                {!pendingLoading && approvedList.length === 0 && (
                    <div className="hint-box">
                        <Info size={14} />
                        <span>No approved participants yet.</span>
                    </div>
                )}

                {!pendingLoading && approvedList.length > 0 && (
                    <>
                        <div style={{ display: "grid", gap: 10 }}>
                            {visibleApprovedList.map((p) => (
                                <div key={p.pubkey} className="item-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                                    <div style={{ flex: 1, minWidth: 200 }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                                            <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15 }}>{p.role}</span>
                                            <span className="status-badge approved"><CheckCircle2 size={11} /> Approved</span>
                                        </div>
                                        {p.organizationName && (
                                            <div className="small" style={{ marginBottom: 4, fontWeight: 600 }}>{p.organizationName}</div>
                                        )}
                                        <div style={{ marginBottom: 4 }}>
                                            <CopyAddress address={p.wallet} label="Wallet" />
                                        </div>
                                        <CopyAddress address={p.pubkey} label="PDA" />
                                    </div>
                                </div>
                            ))}
                        </div>
                        {approvedList.length > DEFAULT_VISIBLE && (
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
                                <div className="small" style={{ color: "var(--text-secondary)" }}>
                                    Page {approvedPage} of {getTotalPages(approvedList)} ({approvedList.length} total)
                                </div>
                                <div style={{ display: "flex", gap: 8 }}>
                                    <button
                                        className="roleBtn"
                                        style={{ width: "auto" }}
                                        disabled={approvedPage === 1}
                                        onClick={() => setApprovedPage(approvedPage - 1)}
                                    >
                                        <ChevronUp size={13} style={{ transform: "rotate(-90deg)", verticalAlign: "-2px", marginRight: 4 }} />
                                        Previous
                                    </button>
                                    <button
                                        className="roleBtn"
                                        style={{ width: "auto" }}
                                        disabled={approvedPage === getTotalPages(approvedList)}
                                        onClick={() => setApprovedPage(approvedPage + 1)}
                                    >
                                        Next
                                        <ChevronUp size={13} style={{ transform: "rotate(90deg)", verticalAlign: "-2px", marginLeft: 4 }} />
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}