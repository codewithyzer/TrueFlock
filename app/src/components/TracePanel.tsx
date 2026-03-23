import { useState, useEffect } from "react";
import QRCode from "qrcode";
import {
    Search,
    Loader2,
    CheckCircle2,
    Clock,
    XCircle,
    Info,
    Wheat,
    Factory,
    BadgeCheck,
    Truck,
    AlertTriangle,
    Calendar,
    MapPin,
    ChevronUp,
    Link2,
    QrCode,
    Copy,
    Check,
    Hash,
    FileText,
    ShieldCheck,
    Building2,
    Download,
    ChevronRight,
} from "lucide-react";
import { useTraceBatch } from "../solana/useTraceBatch";
import { useIngredients } from "../solana/useIngredients";
import { useAllBatches } from "../solana/useAllBatches";
import { CopyAddress } from "./CopyAddress";
import { TruncatedText } from "./TruncatedText";

const DEFAULT_VISIBLE = 3;

function formatDate(unix: number | null | undefined): string {
    if (!unix) return "—";
    return new Date(unix * 1000).toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function parseHalalKey(ing: any): string {
    return Object.keys(ing.halalStatus ?? ing.halal_status ?? {})[0] ?? "unknown";
}

export function TracePanel({ initialBatchId }: { initialBatchId?: string }) {
    const [batchId, setBatchId] = useState(initialBatchId ?? "");
    const { traceBatch, loading, result, error } = useTraceBatch();
    const ingredients = useIngredients();
    const batches = useAllBatches();

    const [ingredientsPage, setIngredientsPage] = useState(1);
    const [batchesPage, setBatchesPage] = useState(1);
    const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
    const [linkCopied, setLinkCopied] = useState(false);
    const [expandedIngredients, setExpandedIngredients] = useState<Set<string>>(new Set());

    function getPaginatedItems<T>(items: T[], page: number): T[] {
        const startIndex = (page - 1) * DEFAULT_VISIBLE;
        const endIndex = startIndex + DEFAULT_VISIBLE;
        return items.slice(startIndex, endIndex);
    }

    function getTotalPages<T>(items: T[]): number {
        return Math.ceil(items.length / DEFAULT_VISIBLE);
    }
    const [expandedBatches, setExpandedBatches] = useState<Set<string>>(new Set());

    // Auto-trace from URL param when component is ready
    useEffect(() => {
        if (initialBatchId && !loading && !result) {
            setBatchId(initialBatchId);
            // Trace immediately when initialBatchId is provided
            traceBatch(Number(initialBatchId));
        }
    }, [initialBatchId]);

    // Generate QR code when result changes
    useEffect(() => {
        if (result) {
            const bid = (result.batch.batchId ?? result.batch.batch_id)?.toString();
            const url = `${window.location.origin}/app?trace=${bid}`;
            QRCode.toDataURL(url, { width: 200, margin: 2 }).then((d: string) => setQrDataUrl(d)).catch(() => setQrDataUrl(null));
        } else {
            setQrDataUrl(null);
        }
    }, [result]);

    async function handleTrace() {
        if (!batchId) return;
        await traceBatch(Number(batchId));
    }

    function getShareUrl(): string {
        const bid = (result?.batch?.batchId ?? result?.batch?.batch_id)?.toString() ?? batchId;
        return `${window.location.origin}/app?trace=${bid}`;
    }

    function saveQr() {
        if (!qrDataUrl) return;
        const bid = (result?.batch?.batchId ?? result?.batch?.batch_id)?.toString() ?? batchId;
        const a = document.createElement("a");
        a.href = qrDataUrl;
        a.download = `trueflock-batch-${bid}-qr.png`;
        a.click();
    }

    async function copyLink() {
        try {
            await navigator.clipboard.writeText(getShareUrl());
        } catch {
            const ta = document.createElement("textarea");
            ta.value = getShareUrl();
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
        }
        setLinkCopied(true);
        setTimeout(() => setLinkCopied(false), 1500);
    }

    function toggleExpandedIngredient(pubkey: string) {
        const copy = new Set(expandedIngredients);
        if (copy.has(pubkey)) copy.delete(pubkey);
        else copy.add(pubkey);
        setExpandedIngredients(copy);
    }

    function toggleExpandedBatch(pubkey: string) {
        const copy = new Set(expandedBatches);
        if (copy.has(pubkey)) copy.delete(pubkey);
        else copy.add(pubkey);
        setExpandedBatches(copy);
    }

    function traceFromBrowse(id: string) {
        setBatchId(id);
        traceBatch(Number(id));
    }

    const mfgWallet = result?.batch?.manufacturerWallet?.toBase58?.() ??
        result?.batch?.manufacturer_wallet?.toBase58?.() ?? null;

    const allApproved = result
        ? result.ingredients.every((ing: any) => parseHalalKey(ing) === "approved")
        : false;

    const batchCreatedAt = result?.batch?.createdAt ?? result?.batch?.created_at;
    const batchCreatedNum = batchCreatedAt
        ? (typeof batchCreatedAt === "number" ? batchCreatedAt : batchCreatedAt.toNumber?.() ?? null)
        : null;

    const visibleIngredients = getPaginatedItems(ingredients.items, ingredientsPage);
    const visibleBatches = getPaginatedItems(batches.items, batchesPage);

    return (
        <div className="grid">
            {/* ── Search Card ── */}
            <div className="card" style={{ gridColumn: "1 / -1" }}>
                <h1 className="page-title">Trace Explorer</h1>
                <p className="section-sub">
                    Search by Batch ID to trace a batch's full provenance on-chain, or browse
                    all on-chain ingredients and batches below.
                </p>

                <div className="hr" />

                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                    <input
                        className="app-input"
                        placeholder="Enter Batch ID to trace"
                        value={batchId}
                        onChange={(e) => setBatchId(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleTrace()}
                        style={{ flex: 1, minWidth: 120 }}
                    />
                    <button className="green-btn" onClick={handleTrace} disabled={loading || !batchId}>
                        {loading
                            ? <><Loader2 size={14} className="spin" /> Tracing...</>
                            : <><Search size={14} /> Trace Batch</>}
                    </button>
                </div>

                {loading && (
                    <div className="small" style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 6 }}>
                        <Loader2 size={13} className="spin" /> Fetching on-chain records...
                    </div>
                )}

                {error && !loading && (
                    <div className="hint-box" style={{ marginTop: 10 }}>
                        <AlertTriangle size={14} />
                        <span>{error}</span>
                    </div>
                )}

                {!loading && !result && !error && (
                    <div className="hint-box">
                        <Info size={14} />
                        <span>Enter a Batch ID above, or click <strong>Trace</strong> on any batch below.</span>
                    </div>
                )}
            </div>

            {/* ── Browse: All Ingredients ── */}
            <div className="card">
                <h2 className="section-heading">All Ingredients</h2>
                <p className="section-sub">Every ingredient registered on-chain, regardless of status.</p>
                <div className="hr" />

                {ingredients.loading && (
                    <div className="small" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Loader2 size={13} className="spin" /> Loading...
                    </div>
                )}

                {!ingredients.loading && ingredients.items.length === 0 && (
                    <div className="hint-box" style={{ marginTop: 0 }}>
                        <Info size={14} /><span>No ingredients on-chain yet.</span>
                    </div>
                )}

                <div style={{ display: "grid", gap: 8 }}>
                    {visibleIngredients.map((it) => {
                        const statusKey = it.halalStatus;
                        const pubkey = it.pubkey.toBase58();
                        const isExpanded = expandedIngredients.has(pubkey);
                        return (
                            <div key={pubkey} className="item-card">
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, cursor: "pointer" }} onClick={() => toggleExpandedIngredient(pubkey)}>
                                        <ChevronRight size={14} style={{ transition: "transform 0.2s", transform: isExpanded ? "rotate(90deg)" : "none" }} />
                                        <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15 }}>{it.name}</span>
                                    </div>
                                    <span className={`status-badge ${statusKey === "Approved" ? "approved" : statusKey === "Pending" ? "pending" : "rejected"}`}>
                                        {statusKey === "Approved" && <CheckCircle2 size={11} />}
                                        {statusKey === "Pending" && <Clock size={11} />}
                                        {statusKey !== "Approved" && statusKey !== "Pending" && <XCircle size={11} />}
                                        {statusKey}
                                    </span>
                                </div>
                                {it.description && <div className="small" style={{ marginTop: 4, opacity: 0.7 }}><TruncatedText text={it.description} maxLength={60} /></div>}
                                {isExpanded && (
                                    <div className="kv" style={{ marginTop: 8, fontSize: 12, paddingTop: 8, borderTop: "1px solid var(--border)" }}>
                                        {it.supplierOrgName && (
                                            <>
                                                <div><Building2 size={10} style={{ verticalAlign: "-1px" }} /> Supplier Org</div>
                                                <div style={{ fontWeight: 600 }}>{it.supplierOrgName}</div>
                                            </>
                                        )}
                                        <div><Hash size={10} style={{ verticalAlign: "-1px" }} /> ID</div>
                                        <div>{it.ingredientId}</div>
                                        <div>Created</div>
                                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                            <Calendar size={10} style={{ opacity: 0.5 }} />{formatDate(it.createdAt)}
                                        </div>
                                        {it.verifiedAt && (
                                            <>
                                                <div>Verified</div>
                                                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                                    <Calendar size={10} style={{ opacity: 0.5 }} />{formatDate(it.verifiedAt)}
                                                </div>
                                            </>
                                        )}
                                        <div>Supplier</div><div><CopyAddress address={it.supplierWallet} /></div>
                                        <div>PDA</div><div><CopyAddress address={pubkey} /></div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {ingredients.items.length > DEFAULT_VISIBLE && (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
                        <div className="small" style={{ color: "var(--text-secondary)" }}>
                            Page {ingredientsPage} of {getTotalPages(ingredients.items)} ({ingredients.items.length} total)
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
                                disabled={ingredientsPage === getTotalPages(ingredients.items)}
                                onClick={() => setIngredientsPage(ingredientsPage + 1)}
                            >
                                Next
                                <ChevronUp size={13} style={{ transform: "rotate(90deg)", verticalAlign: "-2px", marginLeft: 4 }} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* ── Browse: All Batches ── */}
            <div className="card">
                <h2 className="section-heading">All Batches</h2>
                <p className="section-sub">Every feed batch recorded on-chain. Click Trace to view full provenance.</p>
                <div className="hr" />

                {batches.loading && (
                    <div className="small" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Loader2 size={13} className="spin" /> Loading...
                    </div>
                )}

                {!batches.loading && batches.items.length === 0 && (
                    <div className="hint-box" style={{ marginTop: 0 }}>
                        <Info size={14} /><span>No batches on-chain yet.</span>
                    </div>
                )}

                <div style={{ display: "grid", gap: 8 }}>
                    {visibleBatches.map((b) => {
                        const pubkey = b.pubkey.toBase58();
                        const isExpanded = expandedBatches.has(pubkey);
                        return (
                            <div key={pubkey} className="item-card">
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
                                                onClick={() => toggleExpandedBatch(pubkey)} 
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
                                        {b.createdAt && (
                                            <>
                                                <div>Created</div>
                                                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                                    <Calendar size={10} style={{ opacity: 0.5 }} />{formatDate(b.createdAt)}
                                                </div>
                                            </>
                                        )}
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
                                        <div>Batch PDA</div><div><CopyAddress address={pubkey} /></div>
                                    </div>
                                )}
                                {isExpanded && (
                                    <div style={{ marginTop: 8, display: "flex", justifyContent: "flex-end", marginLeft: 22 }}>
                                        <button
                                            className="green-btn"
                                            style={{ padding: "6px 14px", fontSize: 12 }}
                                            disabled={loading}
                                            onClick={() => traceFromBrowse(b.batchId)}
                                        >
                                            <Search size={12} /> Trace
                                        </button>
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

            {/* ── Trace Result ── */}
            {result && (
                <div className="card" style={{ gridColumn: "1 / -1" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                        <h2 className="section-heading">Trace Result</h2>
                        <div style={{ display: "flex", gap: 8 }}>
                            <button className="roleBtn" style={{ width: "auto", padding: "5px 12px", fontSize: 12 }} onClick={copyLink}>
                                {linkCopied
                                    ? <><Check size={12} style={{ verticalAlign: "-2px", marginRight: 4 }} /> Copied!</>
                                    : <><Link2 size={12} style={{ verticalAlign: "-2px", marginRight: 4 }} /> Copy Link</>}
                            </button>
                        </div>
                    </div>

                    <div className="hr" />

                    {/* ── Summary Stats ── */}
                    <div className="trace-stats">
                        <div>
                            <div className="trace-stat-num">{result.ingredients.length}</div>
                            <div className="trace-stat-label">Ingredients</div>
                        </div>
                        <div>
                            <div className="trace-stat-num" style={{ color: result.flag ? "#e85454" : allApproved && result.certificate ? "#6fde69" : allApproved ? "#e5b83a" : "#e85454" }}>
                            {result.flag ? "0%" : allApproved && result.certificate ? "100%" : allApproved ? "Partial" : "0%"}
                        </div>
                            <div className="trace-stat-label">Halal Compliant</div>
                        </div>
                        <div>
                            <div className="trace-stat-num" style={{ color: result.flag ? "#e85454" : "#6fde69" }}>{result.flag ? "Yes" : "No"}</div>
                            <div className="trace-stat-label">Flagged</div>
                        </div>
                        <div>
                            <div className="trace-stat-num" style={{ color: result.distribution ? "#6fde69" : "#e5b83a" }}>{result.distribution ? "Yes" : "No"}</div>
                            <div className="trace-stat-label">Distributed</div>
                        </div>
                        <div>
                            <div className="trace-stat-num">{2 + result.ingredients.length + (result.certificate ? 1 : 0) + (result.distribution ? 1 : 0) + (result.flag ? 1 : 0)}</div>
                            <div className="trace-stat-label">Chain Events</div>
                        </div>
                    </div>

                    <div className="hr" />

                    {/* ── Timeline ── */}
                    <div className="trace-timeline">

                        {/* Step 1: Batch Creation */}
                        <div className="trace-step">
                            <div className={`trace-step-dot ${result.manufacturerInfo ? "ok" : "warn"}`}>
                                <Factory size={13} />
                            </div>
                            <div className="trace-step-content">
                                <div className="trace-step-header">
                                    <div className="trace-step-title">Feed Batch Created</div>
                                    <span className="trace-step-role">Manufacturer</span>
                                </div>
                                <div className="kv" style={{ marginTop: 8 }}>
                                    {result.manufacturerInfo && result.manufacturerInfo.organizationName && (
                                        <>
                                            <div><Building2 size={10} style={{ verticalAlign: "-1px" }} /> Organization</div>
                                            <div style={{ fontWeight: 600 }}>{result.manufacturerInfo.organizationName}</div>
                                        </>
                                    )}
                                    <div><Hash size={10} style={{ verticalAlign: "-1px" }} /> Batch ID</div>
                                    <div>{(result.batch.batchId ?? result.batch.batch_id)?.toString()}</div>
                                    {batchCreatedNum && batchCreatedNum > 0 && (
                                        <>
                                            <div><Calendar size={10} style={{ verticalAlign: "-1px" }} /> Created</div>
                                            <div>{formatDate(batchCreatedNum)}</div>
                                        </>
                                    )}
                                    <div><Wheat size={10} style={{ verticalAlign: "-1px" }} /> Ingredient Count</div>
                                    <div>{result.batch.ingredients.length}</div>
                                    <div><FileText size={10} style={{ verticalAlign: "-1px" }} /> Batch PDA</div>
                                    <div><CopyAddress address={result.batchPubkey} /></div>
                                    <div><Factory size={10} style={{ verticalAlign: "-1px" }} /> Manufacturer</div>
                                    <div>{mfgWallet ? <CopyAddress address={mfgWallet} /> : "---"}</div>
                                    {result.manufacturerInfo && (
                                        <>
                                            <div><ShieldCheck size={10} style={{ verticalAlign: "-1px" }} /> Role Status</div>
                                            <div>
                                                <span className={`status-badge ${result.manufacturerInfo.approval === "Approved" ? "approved" : "pending"}`}>
                                                    {result.manufacturerInfo.approval === "Approved" ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                                                    {result.manufacturerInfo.role} - {result.manufacturerInfo.approval}
                                                </span>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Step 2: Batch Flagged (if applicable) */}
                        {result.flag && (
                            <div className="trace-step">
                                <div className="trace-step-dot fail">
                                    <AlertTriangle size={13} />
                                </div>
                                <div className="trace-step-content">
                                    <div className="trace-step-header">
                                        <div className="trace-step-title">Batch Flagged</div>
                                        <span className="trace-step-role">Certifier</span>
                                    </div>
                                    <div className="kv" style={{ marginTop: 8 }}>
                                        <div><AlertTriangle size={10} style={{ verticalAlign: "-1px" }} /> Flag Reason</div>
                                        <div style={{ color: "#e85454", fontWeight: 500 }}>{result.flag.reason ?? "No reason provided"}</div>
                                        {result.flag.flaggedAt && (
                                            <>
                                                <div><Calendar size={10} style={{ verticalAlign: "-1px" }} /> Flagged At</div>
                                                <div>
                                                    {formatDate((result.flag.flaggedAt ?? result.flag.flagged_at)?.toNumber?.() ?? result.flag.flaggedAt ?? result.flag.flagged_at)}
                                                </div>
                                            </>
                                        )}
                                        <div><Hash size={10} style={{ verticalAlign: "-1px" }} /> Batch ID</div>
                                        <div>{(result.batch.batchId ?? result.batch.batch_id)?.toString()}</div>
                                        {result.certifierInfo && result.certifierInfo.organizationName && (
                                            <>
                                                <div><Building2 size={10} style={{ verticalAlign: "-1px" }} /> Certifier Org</div>
                                                <div style={{ fontWeight: 600 }}>{result.certifierInfo.organizationName}</div>
                                            </>
                                        )}
                                        {result.certifierInfo && (
                                            <>
                                                <div><ShieldCheck size={10} style={{ verticalAlign: "-1px" }} /> Role Status</div>
                                                <div>
                                                    <span className={`status-badge ${result.certifierInfo.approval === "Approved" ? "approved" : "pending"}`}>
                                                        {result.certifierInfo.approval === "Approved" ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                                                        {result.certifierInfo.role} - {result.certifierInfo.approval}
                                                    </span>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Step 3: Each Ingredient */}
                        {result.ingredients.map((ing: any, i: number) => {
                            const statusKey = parseHalalKey(ing);
                            const isApproved = statusKey === "approved";
                            const isPending = statusKey === "pending";
                            const supplierWallet = ing.supplierWallet?.toBase58?.() ?? ing.supplier_wallet?.toBase58?.();
                            const supplierInfo = result.supplierInfos[i];
                            const ingId = (ing.ingredientId ?? ing.ingredient_id)?.toString?.() ?? "—";
                            const ingPda = result.batch.ingredients[i]?.toBase58?.() ?? null;
                            const createdAt = ing.createdAt ?? ing.created_at;
                            const createdNum = createdAt ? (typeof createdAt === "number" ? createdAt : createdAt.toNumber?.() ?? null) : null;
                            const verifiedAt = ing.verifiedAt ?? ing.verified_at;
                            const verifiedNum = verifiedAt ? (typeof verifiedAt === "number" ? verifiedAt : verifiedAt.toNumber?.() ?? null) : null;

                            return (
                                <div className="trace-step" key={i}>
                                    <div className={`trace-step-dot ${isApproved ? "ok" : isPending ? "warn" : "fail"}`}>
                                        <Wheat size={13} />
                                    </div>
                                    <div className="trace-step-content">
                                        <div className="trace-step-header">
                                            <div className="trace-step-title">{ing.name}</div>
                                            <span className={`status-badge ${isApproved ? "approved" : isPending ? "pending" : "rejected"}`}>
                                                {isApproved && <CheckCircle2 size={11} />}
                                                {isPending && <Clock size={11} />}
                                                {!isApproved && !isPending && <XCircle size={11} />}
                                                {statusKey}
                                            </span>
                                        </div>
                                        <div className="kv" style={{ marginTop: 8 }}>
                                            {supplierInfo && supplierInfo.organizationName && (
                                                <>
                                                    <div><Building2 size={10} style={{ verticalAlign: "-1px" }} /> Supplier Org</div>
                                                    <div style={{ fontWeight: 600 }}>{supplierInfo.organizationName}</div>
                                                </>
                                            )}
                                            <div><Hash size={10} style={{ verticalAlign: "-1px" }} /> Ingredient ID</div>
                                            <div>{ingId}</div>
                                            {ing.description && (
                                            <>
                                                <div><Info size={10} style={{ verticalAlign: "-1px" }} /> Description</div>
                                                <TruncatedText text={ing.description} maxLength={80} />
                                            </>
                                        )}
                                            {createdNum && createdNum > 0 && (
                                                <>
                                                    <div><Calendar size={10} style={{ verticalAlign: "-1px" }} /> Created</div>
                                                    <div>{formatDate(createdNum)}</div>
                                                </>
                                            )}
                                            {ingPda && (
                                                <>
                                                    <div><FileText size={10} style={{ verticalAlign: "-1px" }} /> Ingredient PDA</div>
                                                    <div><CopyAddress address={ingPda} /></div>
                                                </>
                                            )}
                                            <div><Wheat size={10} style={{ verticalAlign: "-1px" }} /> Supplier</div>
                                            <div>{supplierWallet ? <CopyAddress address={supplierWallet} /> : "---"}</div>
                                            {supplierInfo && (
                                                <>
                                                    <div><ShieldCheck size={10} style={{ verticalAlign: "-1px" }} /> Role Status</div>
                                                    <div>
                                                        <span className={`status-badge ${supplierInfo.approval === "Approved" ? "approved" : "pending"}`}>
                                                            {supplierInfo.approval === "Approved" ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                                                            {supplierInfo.role} - {supplierInfo.approval}
                                                        </span>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}

                        {/* Step 4: Certificate */}
                        <div className="trace-step">
                            <div className={`trace-step-dot ${result.certificate ? "ok" : "warn"}`}>
                                <BadgeCheck size={13} />
                            </div>
                            <div className="trace-step-content">
                                <div className="trace-step-header">
                                    <div className="trace-step-title">Halal Certification</div>
                                    {result.certificate ? (
                                        <span className="status-badge approved"><CheckCircle2 size={11} /> Certified</span>
                                    ) : (
                                        <span className="status-badge pending"><Clock size={11} /> Pending</span>
                                    )}
                                </div>
                                {result.certificate ? (
                                    <div className="kv" style={{ marginTop: 8 }}>
                                        {result.certifierInfo && result.certifierInfo.organizationName && (
                                            <>
                                                <div><Building2 size={10} style={{ verticalAlign: "-1px" }} /> Organization</div>
                                                <div style={{ fontWeight: 600 }}>{result.certifierInfo.organizationName}</div>
                                            </>
                                        )}
                                        <div><Hash size={10} style={{ verticalAlign: "-1px" }} /> Certificate ID</div>
                                        <div>{result.certificate.certificateId ?? result.certificate.certificate_id}</div>
                                        <div><Calendar size={10} style={{ verticalAlign: "-1px" }} /> Issued At</div>
                                        <div>
                                            {formatDate((result.certificate.issuedAt ?? result.certificate.issued_at)?.toNumber?.() ?? result.certificate.issuedAt ?? result.certificate.issued_at)}
                                        </div>
                                        <div><FileText size={10} style={{ verticalAlign: "-1px" }} /> Batch PDA</div>
                                        <div><CopyAddress address={result.batchPubkey} /></div>
                                        <div><BadgeCheck size={10} style={{ verticalAlign: "-1px" }} /> Certifier</div>
                                        <div>
                                            {(() => {
                                                const cw = result.certificate.certifierWallet?.toBase58?.() ?? result.certificate.certifier_wallet?.toBase58?.();
                                                return cw ? <CopyAddress address={cw} /> : "---";
                                            })()}
                                        </div>
                                        <div><XCircle size={10} style={{ verticalAlign: "-1px" }} /> Revoked</div>
                                        <div>{result.certificate.isRevoked ?? result.certificate.is_revoked ? "Yes" : "No"}</div>
                                        {result.certifierInfo && (
                                            <>
                                                <div><ShieldCheck size={10} style={{ verticalAlign: "-1px" }} /> Role Status</div>
                                                <div>
                                                    <span className={`status-badge ${result.certifierInfo.approval === "Approved" ? "approved" : "pending"}`}>
                                                        {result.certifierInfo.approval === "Approved" ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                                                        {result.certifierInfo.role} - {result.certifierInfo.approval}
                                                    </span>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <div className="hint-box" style={{ marginTop: 8 }}>
                                        <Clock size={14} />
                                        <span>This batch has not been certified yet.</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Step 5: Distribution */}
                        <div className="trace-step">
                            <div className={`trace-step-dot ${result.distribution ? "ok" : "warn"}`}>
                                <Truck size={13} />
                            </div>
                            <div className="trace-step-content">
                                <div className="trace-step-header">
                                    <div className="trace-step-title">Distribution</div>
                                    {result.distribution ? (
                                        <span className="status-badge approved"><CheckCircle2 size={11} /> Distributed</span>
                                    ) : (
                                        <span className="status-badge pending"><Clock size={11} /> Pending</span>
                                    )}
                                </div>
                                {result.distribution ? (
                                    <div className="kv" style={{ marginTop: 8 }}>
                                        <div><MapPin size={10} style={{ verticalAlign: "-1px" }} /> Destination</div>
                                        <div>{result.distribution.destination}</div>
                                        <div><Calendar size={10} style={{ verticalAlign: "-1px" }} /> Distributed At</div>
                                        <div>
                                            {formatDate((result.distribution.distributedAt ?? result.distribution.distributed_at)?.toNumber?.() ?? result.distribution.distributedAt ?? result.distribution.distributed_at)}
                                        </div>
                                        <div><Truck size={10} style={{ verticalAlign: "-1px" }} /> Distributor</div>
                                        <div>
                                            {(() => {
                                                const dw = result.distribution.distributorWallet?.toBase58?.() ?? result.distribution.distributor_wallet?.toBase58?.();
                                                return dw ? <CopyAddress address={dw} /> : "---";
                                            })()}
                                        </div>
                                        {result.distributorInfo && (
                                            <>
                                                {result.distributorInfo.organizationName && (
                                                    <>
                                                        <div><Building2 size={10} style={{ verticalAlign: "-1px" }} /> Organization</div>
                                                        <div style={{ fontWeight: 600 }}>{result.distributorInfo.organizationName}</div>
                                                    </>
                                                )}
                                                <div><ShieldCheck size={10} style={{ verticalAlign: "-1px" }} /> Role Status</div>
                                                <div>
                                                    <span className={`status-badge ${result.distributorInfo.approval === "Approved" ? "approved" : "pending"}`}>
                                                        {result.distributorInfo.approval === "Approved" ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                                                        {result.distributorInfo.role} - {result.distributorInfo.approval}
                                                    </span>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <div className="hint-box" style={{ marginTop: 8 }}>
                                        <Clock size={14} />
                                        <span>This batch has not been distributed yet.</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="hr" />

                    {/* ── QR Code & Share ── */}
                    <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "flex-start" }}>
                        {qrDataUrl && (
                            <div style={{ textAlign: "center" }}>
                                <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, marginBottom: 8, display: "flex", alignItems: "center", gap: 6, justifyContent: "center" }}>
                                    <QrCode size={14} /> QR Code
                                </div>
                                <img src={qrDataUrl} alt="Trace QR Code" style={{ borderRadius: 8, border: "1px solid var(--border)" }} />
                            </div>
                        )}
                        <div style={{ flex: 1, minWidth: 200 }}>
                            <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 13, marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                                <Link2 size={14} /> Shareable Link
                            </div>
                            <div className="app-input" style={{ wordBreak: "break-all", fontSize: 12, padding: "8px 12px", cursor: "text", userSelect: "all" }}>
                                {getShareUrl()}
                            </div>
                            <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
                                <button className="roleBtn" style={{ width: "auto", padding: "5px 12px", fontSize: 12 }} onClick={copyLink}>
                                    {linkCopied
                                        ? <><Check size={12} style={{ verticalAlign: "-2px", marginRight: 4 }} /> Copied!</>
                                        : <><Copy size={12} style={{ verticalAlign: "-2px", marginRight: 4 }} /> Copy Link</>}
                                </button>
                                <a href={getShareUrl()} target="_blank" rel="noopener noreferrer" className="roleBtn" style={{ width: "auto", padding: "5px 12px", fontSize: 12, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
                                    <Link2 size={12} /> Open in New Tab
                                </a>
                                {qrDataUrl && (
                                    <button className="roleBtn" style={{ width: "auto", padding: "5px 12px", fontSize: 12 }} onClick={saveQr}>
                                        <Download size={12} style={{ verticalAlign: "-2px", marginRight: 4 }} /> Save QR
                                    </button>
                                )}
                            </div>
                            <div className="hint-box" style={{ marginTop: 10 }}>
                                <Info size={14} />
                                <span>Share this link or QR code so anyone can verify this batch's halal provenance on-chain.</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}