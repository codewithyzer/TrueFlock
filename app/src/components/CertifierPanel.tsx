import { useState, useMemo } from "react";
import { PublicKey } from "@solana/web3.js";
import {
    CheckCircle2,
    XCircle,
    Clock,
    Award,
    Loader2,
    Info,
    Calendar,
    ChevronUp,
    ChevronRight,
    ChevronDown,
    Flag,
    AlertTriangle,
    Building2,
    Hash,
    FileText,
} from "lucide-react";
import { useIngredients } from "../solana/useIngredients";
import { useVerifyIngredient } from "../solana/useVerifyIngredient";
import { useAllBatches } from "../solana/useAllBatches";
import { useIssueCertificate } from "../solana/useIssueCertificate";
import { useFlagBatch } from "../solana/useFlagBatch";
import { useParticipant } from "../solana/useParticipant";
import { useToast } from "./Toast";
import { CopyAddress } from "./CopyAddress";
import { TruncatedText } from "./TruncatedText";
import { BATCH_FLAG_CATEGORIES, FLAG_CATEGORY_LABELS } from "../types/flags";
import type { BatchFlagCategoryType } from "../types/flags";

function formatDate(unix: number | null | undefined): string {
    if (!unix) return "—";
    return new Date(unix * 1000).toLocaleString(undefined, {
        year: "numeric", month: "short", day: "numeric",
        hour: "2-digit", minute: "2-digit",
    });
}

const DEFAULT_VISIBLE = 3;

const FLAG_CATEGORY_OPTIONS = BATCH_FLAG_CATEGORIES.map(category => ({
    value: category,
    label: FLAG_CATEGORY_LABELS[category]
}));

export function CertifierPanel() {
    const participant = useParticipant();
    const { items, loading, refresh } = useIngredients({
        onlyPending: true,
    });
    const { verifyIngredient } = useVerifyIngredient();
    const { items: batches, refresh: refreshBatches } = useAllBatches();
    const { issueCertificate } = useIssueCertificate();
    const { flagBatch, loading: flagLoading } = useFlagBatch();
    const { toast } = useToast();

    const isCertifierApproved = useMemo(() => {
        return participant.exists && participant.role === "Certifier" && participant.approval === "Approved";
    }, [participant.exists, participant.role, participant.approval]);

    const [working, setWorking] = useState(false);
    const [ingredientsPage, setIngredientsPage] = useState(1);
    const [pendingBatchesPage, setPendingBatchesPage] = useState(1);
    const [certifiedBatchesPage, setCertifiedBatchesPage] = useState(1);
    const [flaggingBatch, setFlaggingBatch] = useState<string | null>(null);
    const [flagCategory, setFlagCategory] = useState<BatchFlagCategoryType>(BATCH_FLAG_CATEGORIES[0]);
    const [flagReason, setFlagReason] = useState("");
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [expanded, setExpanded] = useState<Set<string>>(new Set());

    function toggleExpanded(pk: string) {
        const copy = new Set(expanded);
        if (copy.has(pk)) copy.delete(pk);
        else copy.add(pk);
        setExpanded(copy);
    }

    function getPaginatedItems<T>(items: T[], page: number): T[] {
        const startIndex = (page - 1) * DEFAULT_VISIBLE;
        const endIndex = startIndex + DEFAULT_VISIBLE;
        return items.slice(startIndex, endIndex);
    }

    function getTotalPages<T>(items: T[]): number {
        return Math.ceil(items.length / DEFAULT_VISIBLE);
    }

    async function approve(pubkey: any) {
        setWorking(true);

        try {
            await verifyIngredient(pubkey, true);
            toast("success", "Ingredient approved", "Halal status set to Approved.");
            await refresh();
        } catch (e: any) {
            console.error(e);
            const msg = e?.message ?? "";
            if (msg.includes("Transaction was not confirmed") || msg.includes("block height exceeded")) {
                toast("info", "Transaction sent", "Confirmation timed out. Refreshing...");
                await refresh();
            } else {
                toast("error", "Verification failed", msg);
            }
        }

        setWorking(false);
    }

    async function reject(pubkey: any) {
        setWorking(true);

        try {
            await verifyIngredient(pubkey, false);
            toast("success", "Ingredient rejected", "Halal status set to Rejected.");
            await refresh();
        } catch (e: any) {
            console.error(e);
            const msg = e?.message ?? "";
            if (msg.includes("Transaction was not confirmed") || msg.includes("block height exceeded")) {
                toast("info", "Transaction sent", "Confirmation timed out. Refreshing...");
                await refresh();
            } else {
                toast("error", "Rejection failed", msg);
            }
        }

        setWorking(false);
    }

    async function certify(batchPubkey: any) {
        const certificateId = `CERT-${Date.now()}`;

        setWorking(true);

        try {
            await issueCertificate(batchPubkey, certificateId);
            toast("success", "Batch certified", `Certificate ${certificateId} issued on-chain.`);
            await refreshBatches();
        } catch (e: any) {
            console.error(e);
            const msg = e?.message ?? "";
            if (msg.includes("Transaction was not confirmed") || msg.includes("block height exceeded")) {
                toast("info", "Transaction sent", "Confirmation timed out. Refreshing...");
                await refreshBatches();
            } else {
                toast("error", "Certification failed", msg);
            }
        }

        setWorking(false);
    }

    async function handleFlagBatch(batchPubkey: string, category: string, reason: string) {
        if (category === "Other" && !reason.trim()) {
            toast("error", "Missing reason", "Please provide a specific reason when selecting 'Other' category.");
            return;
        }

        // Use category as reason for non-"Other", combine for "Other"
        const categoryLabel = FLAG_CATEGORY_LABELS[category as keyof typeof FLAG_CATEGORY_LABELS] || category;
        const finalReason = category === "Other" 
            ? `[${categoryLabel}] ${reason}`
            : categoryLabel;

        try {
            const tx = await flagBatch(new PublicKey(batchPubkey), finalReason);
            if (tx) {
                toast("success", "Batch flagged", "The batch has been flagged successfully.");
                await refreshBatches();
                setFlaggingBatch(null);
                setFlagCategory(BATCH_FLAG_CATEGORIES[0]);
                setFlagReason("");
            }
        } catch (e: any) {
            console.error(e);
            const msg = e?.message ?? "";
            if (msg.includes("Transaction was not confirmed") || msg.includes("block height exceeded")) {
                toast("info", "Transaction sent", "Confirmation timed out. Refreshing...");
                await refreshBatches();
            } else {
                toast("error", "Flag failed", msg);
            }
        }
    }

    const pendingBatches = batches.filter((b) => !b.certified);
    const certifiedBatches = batches.filter((b) => b.certified);

    return (
        <div className="grid">
            {/* Ingredient Verification */}
            <div className="card">
                <h1 className="page-title">Certifier Panel</h1>
                <p className="section-sub">
                    Review ingredient submissions and manage batch certifications.
                    Verify halal compliance and issue certificates for approved batches.
                </p>

                <div className="hr" />

                <div className="kv">
                    <div>Certifier PDA</div>
                    <div>{participant.exists ? <CopyAddress address={participant.pda?.toBase58() || ""} /> : "---"}</div>
                    <div>Access</div>
                    <div>
                        {isCertifierApproved
                            ? <span className="status-badge approved"><CheckCircle2 size={11} /> Approved Certifier</span>
                            : <span className="status-badge rejected"><XCircle size={11} /> Not approved</span>}
                    </div>
                </div>

                <div className="hr" />

                {loading && (
                    <div className="small" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Loader2 size={13} className="spin" /> Loading pending ingredients...
                    </div>
                )}

                {!loading && items.length === 0 && (
                    <div className="hint-box" style={{ marginTop: 0 }}>
                        <Info size={14} />
                        <span>No ingredients are pending verification at the moment.</span>
                    </div>
                )}

                <div style={{ display: "grid", gap: 10 }}>
                    {getPaginatedItems(items, ingredientsPage).map((item) => {
                        const pk = item.pubkey.toBase58();
                        const isExpanded = expanded.has(pk);
                        return (
                            <div key={pk} className="item-card">
                                <div>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, cursor: "pointer" }} onClick={() => toggleExpanded(pk)}>
                                            <ChevronRight 
                                                size={14} 
                                                style={{ 
                                                    transition: "transform 0.2s", 
                                                    transform: isExpanded ? "rotate(90deg)" : "none"
                                                }} 
                                            />
                                            <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15 }}>{item.name}</span>
                                        </div>
                                        <span className={`status-badge ${item.halalStatus === "Approved" ? "approved" : item.halalStatus === "Pending" ? "pending" : "rejected"}`}>
                                            {item.halalStatus === "Approved" && <CheckCircle2 size={11} />}
                                            {item.halalStatus === "Pending" && <Clock size={11} />}
                                            {item.halalStatus !== "Approved" && item.halalStatus !== "Pending" && <XCircle size={11} />}
                                            {item.halalStatus}
                                        </span>
                                    </div>
                                    <div style={{ marginLeft: 22 }}>
                                        <span className="small" style={{ 
                                            color: "#475569",
                                            fontFamily: "monospace",
                                            fontWeight: 600
                                        }}>
                                            ID: {item.ingredientId}
                                        </span>
                                        {item.supplierOrgName && (
                                            <div className="small" style={{ 
                                                color: "#475569",
                                                fontWeight: 500,
                                                marginTop: 2
                                            }}>
                                                <Building2 size={10} style={{ verticalAlign: "-2px", marginRight: 3 }} />
                                                {item.supplierOrgName}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                {isExpanded && (
                                    <div className="kv" style={{ marginTop: 8, fontSize: 12, paddingTop: 8, borderTop: "1px solid var(--border)" }}>
                                        {item.supplierOrgName && (
                                            <>
                                                <div><Building2 size={10} style={{ verticalAlign: "-1px" }} /> Supplier Org</div>
                                                <div style={{ fontWeight: 600 }}>{item.supplierOrgName}</div>
                                            </>
                                        )}
                                        <div><Hash size={10} style={{ verticalAlign: "-1px" }} /> ID</div>
                                        <div>{item.ingredientId}</div>
                                        {item.description && (
                                            <>
                                                <div><FileText size={10} style={{ verticalAlign: "-1px" }} /> Description</div>
                                                <TruncatedText text={item.description} maxLength={80} />
                                            </>
                                        )}
                                        <div>Created</div>
                                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                            <Calendar size={10} style={{ opacity: 0.5 }} />
                                            {formatDate(item.createdAt)}
                                        </div>
                                        <div>Ingredient PDA</div>
                                        <div><CopyAddress address={pk} /></div>
                                        <div>Supplier Wallet</div>
                                        <div><CopyAddress address={item.supplierWallet} /></div>
                                    </div>
                                )}
                                {isExpanded && (
                                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
                                        <button
                                            className="green-btn"
                                            disabled={working}
                                            onClick={() => approve(item.pubkey)}
                                        >
                                            <CheckCircle2 size={14} />
                                            Approve
                                        </button>
                                        <button
                                            className="roleBtn"
                                            style={{ width: "auto", textAlign: "center" }}
                                            disabled={working}
                                            onClick={() => reject(item.pubkey)}
                                        >
                                            <XCircle size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} />
                                            Reject
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {items.length > DEFAULT_VISIBLE && (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
                        <div className="small" style={{ color: "var(--text-secondary)" }}>
                            Page {ingredientsPage} of {getTotalPages(items)} ({items.length} total)
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                            <button
                                className="roleBtn"
                                style={{ width: "auto" }}
                                disabled={ingredientsPage === 1}
                                onClick={() => setIngredientsPage(ingredientsPage - 1)}
                            >
                                <ChevronUp size={13} style={{ transform: "rotate(-90deg)", verticalAlign: "-2px", marginRight: 4 }} />
                                Previous
                            </button>
                            <button
                                className="roleBtn"
                                style={{ width: "auto" }}
                                disabled={ingredientsPage === getTotalPages(items)}
                                onClick={() => setIngredientsPage(ingredientsPage + 1)}
                            >
                                Next
                                <ChevronUp size={13} style={{ transform: "rotate(90deg)", verticalAlign: "-2px", marginLeft: 4 }} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Issue Certificate */}
            <div className="card">
                <h2 className="section-heading">Issue Halal Certificate</h2>
                <p className="section-sub">
                    Issue an on-chain halal certificate for a feed batch. Select the batch to certify
                    and a unique Certificate ID will be generated automatically. This action is permanent and publicly verifiable.
                </p>

                <div className="hr" />

                <h4>Pending Batches</h4>
                <p className="small" style={{ marginBottom: 8, opacity: 0.6 }}>A unique Certificate ID will be auto-generated when you certify a batch.</p>

                {pendingBatches.length === 0 && (
                    <div className="hint-box" style={{ marginTop: 8 }}>
                        <Info size={14} />
                        <span>No batches are awaiting certification.</span>
                    </div>
                )}

                <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
                    {getPaginatedItems(pendingBatches, pendingBatchesPage).map((batch) => {
                        const pk = batch.pubkey.toBase58();
                        const isExpanded = expanded.has(pk);
                        return (
                            <div key={pk} className="item-card">
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1 }}>
                                            <ChevronRight 
                                                size={14} 
                                                style={{ 
                                                    transition: "transform 0.2s", 
                                                    transform: isExpanded ? "rotate(90deg)" : "none",
                                                    cursor: "pointer"
                                                }} 
                                                onClick={() => toggleExpanded(pk)} 
                                            />
                                            <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15 }}>Feed Batch</span>
                                        </div>
                                        <span className="status-badge pending">
                                        <Clock size={11} /> Pending
                                    </span>
                                </div>
                                <div style={{ marginLeft: 22 }}>
                                    <span className="small" style={{ 
                                        color: "#475569",
                                        fontFamily: "monospace",
                                        fontWeight: 600
                                    }}>
                                        Batch ID: {batch.batchId}
                                    </span>
                                    {batch.manufacturerOrgName && (
                                        <div className="small" style={{ 
                                            color: "#475569",
                                            fontWeight: 500,
                                            marginTop: 2
                                        }}>
                                            <Building2 size={10} style={{ verticalAlign: "-2px", marginRight: 3 }} />
                                            {batch.manufacturerOrgName}
                                        </div>
                                    )}
                                </div>
                                {isExpanded && (
                                    <div className="kv" style={{ marginTop: 8, fontSize: 12, paddingTop: 8, borderTop: "1px solid var(--border)" }}>
                                        {batch.createdAt && (
                                            <>
                                                <div>Created</div>
                                                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                                    <Calendar size={11} style={{ opacity: 0.5 }} />
                                                    {formatDate(batch.createdAt)}
                                                </div>
                                            </>
                                        )}
                                        <div>Ingredients</div>
                                        <div>{batch.ingredientCount}</div>
                                        <div>Batch PDA</div>
                                        <div><CopyAddress address={pk} /></div>
                                        <div>Manufacturer</div>
                                        <div><CopyAddress address={batch.manufacturerWallet} /></div>
                                    </div>
                                )}
                                {isExpanded && (
                                    <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                                        <button
                                            className="green-btn"
                                            disabled={working}
                                            onClick={() => certify(batch.pubkey)}
                                        >
                                            <Award size={14} />
                                            Certify
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {pendingBatches.length > DEFAULT_VISIBLE && (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
                        <div className="small" style={{ color: "var(--text-secondary)" }}>
                            Page {pendingBatchesPage} of {getTotalPages(pendingBatches)} ({pendingBatches.length} total)
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                            <button
                                className="roleBtn"
                                style={{ width: "auto" }}
                                disabled={pendingBatchesPage === 1}
                                onClick={() => setPendingBatchesPage(pendingBatchesPage - 1)}
                            >
                                <ChevronUp size={13} style={{ transform: "rotate(-90deg)", verticalAlign: "-2px", marginRight: 4 }} />
                                Previous
                            </button>
                            <button
                                className="roleBtn"
                                style={{ width: "auto" }}
                                disabled={pendingBatchesPage === getTotalPages(pendingBatches)}
                                onClick={() => setPendingBatchesPage(pendingBatchesPage + 1)}
                            >
                                Next
                                <ChevronUp size={13} style={{ transform: "rotate(90deg)", verticalAlign: "-2px", marginLeft: 4 }} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Flag Certified Batches */}
            <div className="card" style={{ gridColumn: "1 / -1" }}>
                <h2 className="section-heading">Flag Certified Batches</h2>
                <p className="section-sub">
                    Flag certified batches that have issues or require investigation. This creates a permanent
                    record without modifying the original batch data.
                </p>

                <div className="hr" />

                <h4>Certified Batches</h4>
                <p className="small" style={{ marginBottom: 8, opacity: 0.6 }}>Select a category and provide a reason for flagging.</p>

                {certifiedBatches.length === 0 && (
                    <div className="hint-box" style={{ marginTop: 8 }}>
                        <Info size={14} />
                        <span>No certified batches available for flagging.</span>
                    </div>
                )}

                <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
                    {getPaginatedItems(certifiedBatches, certifiedBatchesPage).map((batch) => {
                        const pk = batch.pubkey.toBase58();
                        const isExpanded = expanded.has(pk);
                        return (
                            <div key={pk} className="item-card">
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1 }}>
                                        <ChevronRight 
                                            size={14} 
                                            style={{ 
                                                transition: "transform 0.2s", 
                                                transform: isExpanded ? "rotate(90deg)" : "none",
                                                cursor: "pointer"
                                            }} 
                                            onClick={() => toggleExpanded(pk)} 
                                        />
                                        <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15 }}>Feed Batch</span>
                                    </div>
                                    <span className={`status-badge ${batch.flagged ? "rejected" : batch.certified ? "approved" : "pending"}`}>
                                        {batch.flagged ? <><AlertTriangle size={11} /> Flagged</> : batch.certified ? <><CheckCircle2 size={11} /> Certified</> : <><Clock size={11} /> Pending</>}
                                    </span>
                                </div>
                                <div style={{ marginLeft: 22 }}>
                                    <span className="small" style={{ 
                                        color: "#475569",
                                        fontFamily: "monospace",
                                        fontWeight: 600
                                    }}>
                                        Batch ID: {batch.batchId}
                                    </span>
                                    {batch.manufacturerOrgName && (
                                        <div className="small" style={{ 
                                            color: "#475569",
                                            fontWeight: 500,
                                            marginTop: 2
                                        }}>
                                            <Building2 size={10} style={{ verticalAlign: "-2px", marginRight: 3 }} />
                                            {batch.manufacturerOrgName}
                                        </div>
                                    )}
                                </div>
                                {isExpanded && (
                                    <div className="kv" style={{ marginTop: 8, fontSize: 12, paddingTop: 8, borderTop: "1px solid var(--border)" }}>
                                        {batch.flagged && (
                                            <>
                                                <div>Flag Reason</div>
                                                <div style={{ color: "#e85454", fontWeight: 500 }}>{batch.flagReason}</div>
                                                <div>Flagged At</div>
                                                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                                    <Calendar size={10} style={{ opacity: 0.5 }} />{formatDate(batch.flaggedAt)}
                                                </div>
                                            </>
                                        )}
                                        {batch.createdAt && (
                                            <>
                                                <div>Created</div>
                                                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                                    <Calendar size={11} style={{ opacity: 0.5 }} />
                                                    {formatDate(batch.createdAt)}
                                                </div>
                                            </>
                                        )}
                                        {batch.certifiedAt && (
                                            <>
                                                <div>Certified</div>
                                                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                                    <Calendar size={11} style={{ opacity: 0.5 }} />
                                                    {formatDate(batch.certifiedAt)}
                                                </div>
                                            </>
                                        )}
                                        <div>Ingredients</div>
                                        <div>{batch.ingredientCount}</div>
                                        <div>Batch PDA</div><div><CopyAddress address={pk} /></div>
                                        <div>Manufacturer</div>
                                        <div><CopyAddress address={batch.manufacturerWallet} /></div>
                                    </div>
                                )}
                                {isExpanded && (
                                    <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                                        <button
                                            className="green-btn"
                                            disabled={working || batch.flagged}
                                            onClick={() => setFlaggingBatch(batch.pubkey.toBase58())}
                                            style={{ backgroundColor: batch.flagged ? "#94a3b8" : undefined }}
                                        >
                                            <Flag size={14} style={{ verticalAlign: "-3px", marginRight: 4 }} />
                                            {batch.flagged ? "Flagged" : "Flag Batch"}
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {certifiedBatches.length > DEFAULT_VISIBLE && (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
                        <div className="small" style={{ color: "var(--text-secondary)" }}>
                            Page {certifiedBatchesPage} of {getTotalPages(certifiedBatches)} ({certifiedBatches.length} total)
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                            <button
                                className="roleBtn"
                                style={{ width: "auto" }}
                                disabled={certifiedBatchesPage === 1}
                                onClick={() => setCertifiedBatchesPage(certifiedBatchesPage - 1)}
                            >
                                <ChevronUp size={13} style={{ transform: "rotate(-90deg)", verticalAlign: "-2px", marginRight: 4 }} />
                                Previous
                            </button>
                            <button
                                className="roleBtn"
                                style={{ width: "auto" }}
                                disabled={certifiedBatchesPage === getTotalPages(certifiedBatches)}
                                onClick={() => setCertifiedBatchesPage(certifiedBatchesPage + 1)}
                            >
                                Next
                                <ChevronUp size={13} style={{ transform: "rotate(90deg)", verticalAlign: "-2px", marginLeft: 4 }} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

        {/* Flag Batch Dialog */}
        {flaggingBatch && (
            <>
                <div style={{ 
                    position: "fixed", 
                    top: 0, left: 0, right: 0, bottom: 0, 
                    backgroundColor: "rgba(0,0,0,0.4)", 
                    backdropFilter: "blur(6px)",
                    borderRadius: "12px",
                    zIndex: 999
                }} />
                <div style={{ 
                    position: "fixed", 
                    top: 0, left: 0, right: 0, bottom: 0, 
                    display: "flex", alignItems: "center", justifyContent: "center",
                    zIndex: 1000
                }}>
                    <div style={{ 
                        backgroundColor: "#f1f5f9", 
                        padding: 32, 
                        borderRadius: 12, 
                        maxWidth: 480, 
                        width: "90%",
                        boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
                        border: "1px solid #cbd5e1"
                    }}>
                        <div style={{ display: "flex", alignItems: "center", marginBottom: 8 }}>
                            <div style={{ 
                                width: 40, 
                                height: 40, 
                                borderRadius: 8, 
                                backgroundColor: "#fef2f2", 
                                display: "flex", 
                                alignItems: "center", 
                                justifyContent: "center",
                                marginRight: 12
                            }}>
                                <AlertTriangle size={20} style={{ color: "#dc2626" }} />
                            </div>
                            <div>
                                <h3 style={{ margin: 0, fontSize: 20, fontWeight: 600, color: "#1e293b" }}>
                                    Flag Batch
                                </h3>
                                <p style={{ margin: 0, color: "#64748b", fontSize: 13 }}>
                                    This action will be recorded permanently on-chain
                                </p>
                            </div>
                        </div>
                        
                        <div style={{ 
                            backgroundColor: "#fef2f2", 
                            padding: 12, 
                            borderRadius: 8, 
                            marginBottom: 24,
                            border: "1px solid #fecaca"
                        }}>
                            <p style={{ margin: 0, color: "#991b1b", fontSize: 13, fontWeight: 500 }}>
                                Flagging a batch indicates serious issues that require investigation. This action cannot be undone.
                            </p>
                        </div>
                    
                    <div style={{ marginBottom: 20 }}>
                        <label style={{ display: "block", marginBottom: 6, fontSize: 14, fontWeight: 600, color: "#1e293b" }}>
                            Flag Category
                        </label>
                        <div style={{ position: "relative" }}>
                            <div
                                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                style={{ 
                                    width: "100%",
                                    padding: "12px 14px",
                                    border: "2px solid #e2e8f0",
                                    borderRadius: 10,
                                    fontSize: 14,
                                    fontWeight: 500,
                                    backgroundColor: "#ffffff",
                                    color: "#1e293b",
                                    fontFamily: "inherit",
                                    cursor: "pointer",
                                    transition: "border-color 0.2s ease",
                                    outline: "none",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    position: "relative"
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.borderColor = "#cbd5e1";
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.borderColor = "#e2e8f0";
                                }}
                                onMouseDown={(e) => {
                                    e.currentTarget.style.borderColor = "#94a3b8";
                                }}
                                onMouseUp={(e) => {
                                    e.currentTarget.style.borderColor = "#cbd5e1";
                                }}
                            >
                                <span>{FLAG_CATEGORY_OPTIONS.find(opt => opt.value === flagCategory)?.label || "Select category"}</span>
                                <ChevronDown size={16} style={{ 
                                    color: "#64748b",
                                    position: "absolute",
                                    right: "14px",
                                    top: "50%",
                                    transform: "translateY(-50%)"
                                }} />
                            </div>
                            
                            {isDropdownOpen && (
                                <div style={{
                                    position: "absolute",
                                    top: "100%",
                                    left: 0,
                                    right: 0,
                                    marginTop: "4px",
                                    backgroundColor: "#ffffff",
                                    border: "2px solid #e2e8f0",
                                    borderRadius: 10,
                                    boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
                                    zIndex: 1000,
                                    maxHeight: "200px",
                                    overflowY: "auto"
                                }}>
                                    {FLAG_CATEGORY_OPTIONS.map((option) => (
                                        <div
                                            key={option.value}
                                            onClick={() => {
                                                setFlagCategory(option.value);
                                                setIsDropdownOpen(false);
                                            }}
                                            style={{ 
                                                padding: "10px 14px",
                                                backgroundColor: "#ffffff",
                                                color: "#1e293b",
                                                fontSize: 14,
                                                fontWeight: 500,
                                                cursor: "pointer",
                                                transition: "all 0.2s ease",
                                                borderBottom: "1px solid #f1f5f9"
                                            }}
                                            onMouseEnter={(e) => {
                                                e.currentTarget.style.backgroundColor = "#fef2f2";
                                                e.currentTarget.style.color = "#991b1b";
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.backgroundColor = "#ffffff";
                                                e.currentTarget.style.color = "#1e293b";
                                            }}
                                        >
                                            {option.label}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {flagCategory === "Other" && (
                        <div style={{ marginBottom: 20 }}>
                            <label style={{ display: "block", marginBottom: 6, fontSize: 14, fontWeight: 600, color: "#1e293b" }}>
                                Specific Reason <span style={{ color: "#dc2626", fontWeight: 400 }}>*</span>
                            </label>
                            <textarea
                                value={flagReason}
                                onChange={(e) => setFlagReason(e.target.value)}
                                placeholder="Please provide detailed information about why this batch is being flagged..."
                                style={{ 
                                    width: "100%", 
                                    height: 100, 
                                    padding: 10, 
                                    border: "1px solid #cbd5e1", 
                                    borderRadius: 8, 
                                    fontSize: 14,
                                    resize: "vertical",
                                    fontFamily: "inherit",
                                    backgroundColor: "#ffffff",
                                    color: "#1e293b"
                                }}
                            />
                        </div>
                    )}

                    <div style={{ display: "flex", gap: 12, marginTop: 24, justifyContent: "flex-end" }}>
                        <button
                            className="secondary-btn"
                            onClick={() => {
                                setFlaggingBatch(null);
                                setFlagCategory(BATCH_FLAG_CATEGORIES[0]);
                                setFlagReason("");
                            }}
                            style={{
                                padding: "10px 20px",
                                fontSize: 14,
                                fontWeight: 500,
                                borderRadius: 8,
                                border: "1px solid #cbd5e1",
                                backgroundColor: "#ffffff",
                                color: "#475569",
                                cursor: "pointer"
                            }}
                        >
                            Cancel
                        </button>
                        <button
                            className="danger-btn"
                            onClick={() => flaggingBatch && handleFlagBatch(flaggingBatch, flagCategory, flagReason)}
                            disabled={(flagCategory === "Other" && !flagReason.trim()) || flagLoading}
                            style={{
                                padding: "10px 20px",
                                fontSize: 14,
                                fontWeight: 600,
                                borderRadius: 8,
                                border: "1px solid #dc2626",
                                backgroundColor: "#dc2626",
                                color: "white",
                                cursor: (flagCategory === "Other" && !flagReason.trim()) || flagLoading ? "not-allowed" : "pointer",
                                opacity: (flagCategory === "Other" && !flagReason.trim()) || flagLoading ? 0.5 : 1,
                                display: "flex",
                                alignItems: "center",
                                gap: 6
                            }}
                        >
                            <Flag size={14} />
                            {flagLoading ? "Flagging..." : "Flag Batch"}
                        </button>
                    </div>
                </div>
                </div>
            </>
        )}
    </div>
    );
}