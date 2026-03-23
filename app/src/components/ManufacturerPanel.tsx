import { useState, useMemo } from "react";
import { PublicKey } from "@solana/web3.js";
import {
    Plus,
    Loader2,
    CheckCircle2,
    Clock,
    Info,
    Calendar,
    ChevronUp,
    ChevronRight,
    Building2,
    AlertTriangle,
    XCircle,
} from "lucide-react";
import { useIngredients } from "../solana/useIngredients";
import { useBatches } from "../solana/useBatches";
import { useParticipant } from "../solana/useParticipant";
import { useToast } from "./Toast";
import { CopyAddress } from "./CopyAddress";
import { TruncatedText } from "./TruncatedText";

function formatDate(unix: number | null | undefined): string {
    if (!unix) return "—";
    return new Date(unix * 1000).toLocaleString(undefined, {
        year: "numeric", month: "short", day: "numeric",
        hour: "2-digit", minute: "2-digit",
    });
}

const DEFAULT_VISIBLE = 3;

export function ManufacturerPanel() {
    const participant = useParticipant();
    const ingredients = useIngredients();
    const batches = useBatches();
    const { toast } = useToast();

    const isManufacturerApproved = useMemo(() => {
        return participant.exists && participant.role === "Manufacturer" && participant.approval === "Approved";
    }, [participant.exists, participant.role, participant.approval]);

    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [ingredientsPage, setIngredientsPage] = useState(1);
    const [batchesPage, setBatchesPage] = useState(1);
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

    function toggleIngredient(pk: string) {
        const copy = new Set(selected);
        if (copy.has(pk)) copy.delete(pk);
        else copy.add(pk);
        setSelected(copy);
    }

    async function createBatch() {
        const keys = [...selected].map((x) => new PublicKey(x));

        if (keys.length === 0) {
            return toast("error", "No ingredients", "Select at least one ingredient.");
        }

        const batchIdNum = Date.now();

        try {
            const res = await batches.createBatch(batchIdNum, keys);
            toast("success", "Batch created", `Tx: ${res.tx.slice(0, 20)}...`);
            setSelected(new Set());
        } catch (err: any) {
            console.error(err);
            const msg = err?.message ?? "";
            if (msg.includes("Transaction was not confirmed") || msg.includes("block height exceeded")) {
                toast("info", "Transaction sent", "Confirmation timed out. Refreshing...");
                await batches.refresh();
            } else {
                toast("error", "Failed to create batch", msg);
            }
        }
    }

    const approvedIngredients = ingredients.items.filter((x) => x.halalStatus === "Approved");
    const visibleIngredients = getPaginatedItems(approvedIngredients, ingredientsPage);
    const visibleBatches = getPaginatedItems(batches.items, batchesPage);

    return (
        <div className="grid">
            {/* Create Batch */}
            <div className="card">
                <h1 className="page-title">Manufacturer Panel</h1>
                <p className="section-sub">
                    Create feed batches by combining verified halal ingredients.
                    Monitor and manage your batch production records.
                </p>

                <div className="hr" />

                <div className="kv">
                    <div>Manufacturer PDA</div>
                    <div>{participant.exists ? <CopyAddress address={participant.pda?.toBase58() || ""} /> : "---"}</div>
                    <div>Access</div>
                    <div>
                        {isManufacturerApproved
                            ? <span className="status-badge approved"><CheckCircle2 size={11} /> Approved Manufacturer</span>
                            : <span className="status-badge rejected"><XCircle size={11} /> Not approved</span>}
                    </div>
                </div>

                <div className="hr" />

                <div style={{ display: "grid", gap: 12 }}>
                    <div>
                        <h4>Select Ingredients</h4>

                        {approvedIngredients.length === 0 && (
                            <div className="hint-box" style={{ marginTop: 0 }}>
                                <Info size={14} />
                                <span>No approved ingredients available. Ingredients must be verified by a Certifier before they can be added to a batch.</span>
                            </div>
                        )}

                        <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
                            {visibleIngredients.map((it) => {
                                const pk = it.pubkey.toBase58();
                                const isExpanded = expanded.has(pk);
                                return (
                                    <div key={pk} className="item-card" style={{ padding: 0, overflow: "hidden" }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", cursor: "pointer" }}>
                                            <input
                                                type="checkbox"
                                                checked={selected.has(pk)}
                                                onChange={() => toggleIngredient(pk)}
                                                style={{ accentColor: "var(--green)", flexShrink: 0 }}
                                            />
                                            <span
                                                style={{ flex: 1, fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 13 }}
                                                onClick={() => toggleIngredient(pk)}
                                            >
                                                {it.name}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={(e) => { e.preventDefault(); toggleExpanded(pk); }}
                                                style={{
                                                    background: "none", border: "none", cursor: "pointer",
                                                    color: "var(--text-secondary)", padding: 4, display: "flex",
                                                    alignItems: "center", transition: "transform 0.15s",
                                                    transform: isExpanded ? "rotate(90deg)" : "rotate(0deg)",
                                                }}
                                                title={isExpanded ? "Hide details" : "Show details"}
                                            >
                                                <ChevronRight size={14} />
                                            </button>
                                        </div>
                                        {isExpanded && (
                                            <div style={{ padding: "0 12px 10px 36px", fontSize: 12 }}>
                                                {it.description && (
                                                    <div className="small" style={{ marginBottom: 6, lineHeight: 1.4 }}><TruncatedText text={it.description} maxLength={80} /></div>
                                                )}
                                                <div className="kv" style={{ fontSize: 12 }}>
                                                    <div>Status</div>
                                                    <div>
                                                        <span className="status-badge approved" style={{ fontSize: 11 }}>
                                                            <CheckCircle2 size={10} /> {it.halalStatus}
                                                        </span>
                                                    </div>
                                                    <div>Created</div>
                                                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                                        <Calendar size={10} style={{ opacity: 0.5 }} />
                                                        {formatDate(it.createdAt)}
                                                    </div>
                                                    <div>Ingredient ID</div>
                                                    <div>{it.ingredientId}</div>
                                                    {it.supplierOrgName && (
                                                        <>
                                                            <div>Supplier Org</div>
                                                            <div style={{ fontWeight: 600 }}>{it.supplierOrgName}</div>
                                                        </>
                                                    )}
                                                    {it.verifiedAt && (
                                                        <>
                                                            <div>Verified</div>
                                                            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                                                <Calendar size={10} style={{ opacity: 0.5 }} />
                                                                {formatDate(it.verifiedAt)}
                                                            </div>
                                                        </>
                                                    )}
                                                    <div>Ingredient PDA</div>
                                                    <div><CopyAddress address={pk} /></div>
                                                    <div>Supplier</div>
                                                    <div><CopyAddress address={it.supplierWallet} /></div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {approvedIngredients.length > DEFAULT_VISIBLE && (
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
                            <div className="small" style={{ color: "var(--text-secondary)" }}>
                                Page {ingredientsPage} of {getTotalPages(approvedIngredients)} ({approvedIngredients.length} total)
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
                                    disabled={ingredientsPage === getTotalPages(approvedIngredients)}
                                    onClick={() => setIngredientsPage(ingredientsPage + 1)}
                                >
                                    Next
                                    <ChevronUp size={13} style={{ transform: "rotate(90deg)", verticalAlign: "-2px", marginLeft: 4 }} />
                                </button>
                            </div>
                        </div>
                    )}

                    <button className="green-btn" onClick={createBatch} disabled={batches.creating}>
                        {batches.creating
                            ? <><Loader2 size={14} className="spin" /> Creating...</>
                            : <><Plus size={14} /> Create Batch</>}
                    </button>
                </div>
            </div>

            {/* My Batches */}
            <div className="card">
                <h2 className="section-heading">My Batches</h2>
                <p className="section-sub">
                    Feed batches created by your wallet. Batches require halal certification from a Certifier before they are fully verified.
                </p>

                <div className="hr" />

                {batches.loading && (
                    <div className="small" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Loader2 size={13} className="spin" /> Loading batches...
                    </div>
                )}

                {!batches.loading && batches.items.length === 0 && (
                    <div className="hint-box" style={{ marginTop: 0 }}>
                        <Info size={14} />
                        <span>No batches created yet. Use the form to create your first feed batch.</span>
                    </div>
                )}

                <div style={{ display: "grid", gap: 8 }}>
                    {visibleBatches.map((b) => {
                        const pk = b.pubkey.toBase58();
                        const isExpanded = expanded.has(pk);
                        return (
                            <div key={pk} className="item-card">
                                <div>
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
                                        <span className={`status-badge ${b.flagged ? "rejected" : b.certified ? "approved" : "pending"}`}>
                                            {b.flagged ? <><AlertTriangle size={11} /> Flagged</> : b.certified ? <><CheckCircle2 size={11} /> Certified</> : <><Clock size={11} /> Pending</>}
                                        </span>
                                    </div>
                                    <div style={{ marginLeft: 22 }}>
                                        <span className="small" style={{ 
                                            color: "#475569",
                                            fontFamily: "monospace",
                                            fontWeight: 600
                                        }}>
                                            Batch ID: {b.batchId}
                                        </span>
                                        {b.manufacturerOrgName && (
                                            <div className="small" style={{ 
                                                color: "#475569",
                                                fontWeight: 500,
                                                marginTop: 2
                                            }}>
                                                <Building2 size={10} style={{ verticalAlign: "-2px", marginRight: 3 }} />
                                                {b.manufacturerOrgName}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                {isExpanded && (
                                    <div className="kv" style={{ marginTop: 8, fontSize: 12, paddingTop: 8, borderTop: "1px solid var(--border)" }}>
                                        {b.flagged && (
                                            <>
                                                <div>Flag Reason</div>
                                                <div style={{ color: "#e85454", fontWeight: 500 }}>{b.flagReason}</div>
                                                <div>Flagged At</div>
                                                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                                    <Calendar size={10} style={{ opacity: 0.5 }} />{formatDate(b.flaggedAt)}
                                                </div>
                                            </>
                                        )}
                                        <div>Created</div>
                                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                            <Calendar size={10} style={{ opacity: 0.5 }} />{formatDate(b.createdAt)}
                                        </div>
                                        {b.certifiedAt && (
                                            <>
                                                <div>Certified</div>
                                                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                                    <Calendar size={10} style={{ opacity: 0.5 }} />{formatDate(b.certifiedAt)}
                                                </div>
                                            </>
                                        )}
                                        <div>Ingredients</div><div>{b.ingredientCount}</div>
                                        <div>Manufacturer</div><div><CopyAddress address={b.manufacturerWallet} /></div>
                                        <div>Batch PDA</div><div><CopyAddress address={pk} /></div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {batches.items.length > DEFAULT_VISIBLE && (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
                        <div className="small" style={{ color: "var(--text-secondary)" }}>
                            Page {batchesPage} of {getTotalPages(batches.items)} ({batches.items.length} total)
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                            <button
                                className="roleBtn"
                                style={{ width: "auto" }}
                                disabled={batchesPage === 1}
                                onClick={() => setBatchesPage(batchesPage - 1)}
                            >
                                <ChevronUp size={13} style={{ transform: "rotate(-90deg)", verticalAlign: "-2px", marginRight: 4 }} />
                                Previous
                            </button>
                            <button
                                className="roleBtn"
                                style={{ width: "auto" }}
                                disabled={batchesPage === getTotalPages(batches.items)}
                                onClick={() => setBatchesPage(batchesPage + 1)}
                            >
                                Next
                                <ChevronUp size={13} style={{ transform: "rotate(90deg)", verticalAlign: "-2px", marginLeft: 4 }} />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}