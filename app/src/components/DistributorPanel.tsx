import { useMemo, useState } from "react";
import {
    CheckCircle2,
    XCircle,
    Truck,
    Loader2,
    Info,
    RefreshCw,
    ChevronUp,
    ChevronRight,
    Calendar,
    Building2,
} from "lucide-react";
import { useParticipant } from "../solana/useParticipant";
import { useAllBatches } from "../solana/useAllBatches";
import { useDistributeBatch } from "../solana/useDistributeBatch";
import { formatDuration } from "../solana/txTiming";
import { parseTxError } from "../solana/txErrors";
import { useToast } from "./Toast";
import { CopyAddress } from "./CopyAddress";

const DEFAULT_VISIBLE = 3;

function formatDate(unix: number | null | undefined): string {
    if (!unix) return "—";
    return new Date(unix * 1000).toLocaleString(undefined, {
        year: "numeric", month: "short", day: "numeric",
        hour: "2-digit", minute: "2-digit",
    });
}

export function DistributorPanel() {
    const participant = useParticipant();
    const { items: batches, loading, refresh } = useAllBatches();
    const { distributeBatch } = useDistributeBatch();
    const { toast } = useToast();

    const isDistributorApproved = useMemo(() => {
        return participant.exists && participant.role === "Distributor" && participant.approval === "Approved";
    }, [participant.exists, participant.role, participant.approval]);

    const [distributingKey, setDistributingKey] = useState<string | null>(null);
    const [destination, setDestination] = useState("");
    const [page, setPage] = useState(1);
    const [expanded, setExpanded] = useState<Set<string>>(new Set());

    function toggleExpanded(pk: string) {
        const copy = new Set(expanded);
        if (copy.has(pk)) copy.delete(pk);
        else copy.add(pk);
        setExpanded(copy);
    }

    const certifiedBatches = batches.filter((b) => b.certified && !b.flagged);

    function getPaginatedItems<T>(items: T[], page: number): T[] {
        const startIndex = (page - 1) * DEFAULT_VISIBLE;
        const endIndex = startIndex + DEFAULT_VISIBLE;
        return items.slice(startIndex, endIndex);
    }

    function getTotalPages<T>(items: T[]): number {
        return Math.ceil(items.length / DEFAULT_VISIBLE);
    }

    const visibleBatches = getPaginatedItems(certifiedBatches, page);

    async function distribute(batchPubkey: any) {
        if (!destination.trim()) {
            return toast("error", "Missing field", "Enter a destination.");
        }

        const key = batchPubkey.toBase58();
        setDistributingKey(key);

        try {
            const res = await distributeBatch(batchPubkey, destination.trim());
            toast("success", "Batch distributed", `Confirmed in ${formatDuration(res.durationMs)} • Tx: ${res.tx.slice(0, 16)}...`);
            setDestination("");
            await refresh();
        } catch (e: any) {
            console.error(e);
            const msg = e?.message ?? "";
            if (msg.includes("already in use")) {
                toast("info", "Already distributed", "This batch has already been distributed.");
            } else {
                const fe = parseTxError(e, "Distribution");
                toast(fe.kind, fe.title, fe.message);
                if (fe.alreadyProcessed || fe.timedOut) await refresh();
            }
        }

        setDistributingKey(null);
    }

    return (
        <div className="grid">
            {/* Distributor Info */}
            <div className="card">
                <h1 className="page-title">Distributor Panel</h1>
                <p className="section-sub">
                    Distribute certified halal feed batches to farms or markets. Each distribution
                    is recorded permanently on-chain with destination and timestamp.
                </p>

                <div className="hr" />

                <div className="kv">
                    <div>Distributor PDA</div>
                    <div>{participant.pda ? <CopyAddress address={participant.pda.toBase58()} /> : "---"}</div>
                    <div>Access</div>
                    <div>
                        {isDistributorApproved
                            ? <span className="status-badge approved"><CheckCircle2 size={11} /> Approved Distributor</span>
                            : <span className="status-badge rejected"><XCircle size={11} /> Not approved</span>}
                    </div>
                </div>
            </div>

            {/* Distribute Batch */}
            <div className="card">
                <h2 className="section-heading">Distribute Certified Batch</h2>
                <p className="section-sub">
                    Select a certified batch and enter the destination (farm, market, or buyer).
                    The distribution record is stored on-chain for full supply chain traceability.
                </p>

                <div className="hr" />

                <div>
                    <div className="label">Destination</div>
                    <input
                        className="app-input"
                        placeholder="e.g. FarmCo Poultry, Kuala Lumpur"
                        value={destination}
                        onChange={(e) => setDestination(e.target.value)}
                    />
                </div>

                <div className="hr" />

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <h4>Certified Batches</h4>
                    <button className="roleBtn" style={{ width: "auto" }} disabled={loading} onClick={refresh}>
                        <RefreshCw size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />
                        Refresh
                    </button>
                </div>

                {loading && (
                    <div className="small" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Loader2 size={13} className="spin" /> Loading batches...
                    </div>
                )}

                {!loading && certifiedBatches.length === 0 && (
                    <div className="hint-box" style={{ marginTop: 0 }}>
                        <Info size={14} />
                        <span>No certified batches available for distribution.</span>
                    </div>
                )}

                <div style={{ display: "grid", gap: 8 }}>
                    {visibleBatches.map((batch) => {
                        const pk = batch.pubkey.toBase58();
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
                                        <span className="status-badge approved">
                                            <CheckCircle2 size={11} /> Certified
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
                                </div>
                                {isExpanded && (
                                    <div className="kv" style={{ marginTop: 8, fontSize: 12, paddingTop: 8, borderTop: "1px solid var(--border)" }}>
                                        <div>Created</div>
                                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                            <Calendar size={10} style={{ opacity: 0.5 }} />{formatDate(batch.createdAt)}
                                        </div>
                                        {batch.certifiedAt && (
                                            <>
                                                <div>Certified</div>
                                                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                                    <Calendar size={10} style={{ opacity: 0.5 }} />{formatDate(batch.certifiedAt)}
                                                </div>
                                            </>
                                        )}
                                        <div>Ingredients</div><div>{batch.ingredientCount}</div>
                                        <div>Manufacturer</div><div><CopyAddress address={batch.manufacturerWallet} /></div>
                                        <div>Batch PDA</div><div><CopyAddress address={pk} /></div>
                                    </div>
                                )}
                                {isExpanded && (
                                    <div style={{ marginTop: 8, display: "flex", justifyContent: "flex-start" }}>
                                        <button
                                            className="green-btn"
                                            disabled={distributingKey !== null || !isDistributorApproved || !destination.trim()}
                                            onClick={() => distribute(batch.pubkey)}
                                        >
                                            {distributingKey === pk
                                                ? <><Loader2 size={14} className="spin" /> Distributing...</>
                                                : <><Truck size={14} /> Distribute</>}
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
                            Page {page} of {getTotalPages(certifiedBatches)} ({certifiedBatches.length} total)
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                            <button
                                className="roleBtn"
                                style={{ width: "auto" }}
                                disabled={page === 1}
                                onClick={() => setPage(page - 1)}
                            >
                                <ChevronUp size={13} style={{ transform: "rotate(-90deg)", verticalAlign: "-2px", marginRight: 4 }} />
                                Previous
                            </button>
                            <button
                                className="roleBtn"
                                style={{ width: "auto" }}
                                disabled={page === getTotalPages(certifiedBatches)}
                                onClick={() => setPage(page + 1)}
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
