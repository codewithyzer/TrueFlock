import { useState } from "react";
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
} from "lucide-react";
import { useTraceBatch } from "../solana/useTraceBatch";
import { CopyAddress } from "./CopyAddress";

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

export function TracePanel() {
    const [batchId, setBatchId] = useState("");
    const { traceBatch, loading, result, error } = useTraceBatch();

    async function handleTrace() {
        if (!batchId) return;
        await traceBatch(Number(batchId));
    }

    const mfgWallet = result?.batch?.manufacturerWallet?.toBase58?.() ??
        result?.batch?.manufacturer_wallet?.toBase58?.() ?? null;

    const allApproved = result
        ? result.ingredients.every((ing: any) => {
            const key = Object.keys(ing.halalStatus ?? ing.halal_status)[0];
            return key === "approved";
        })
        : false;

    return (
        <div className="card">
            <h1 className="page-title">Trace Explorer</h1>
            <p className="section-sub">
                Enter a Batch ID to trace its full provenance on-chain -- including the manufacturer,
                all ingredients with their halal verification status, and the halal certificate if issued.
            </p>

            <div className="hr" />

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                <input
                    className="app-input"
                    placeholder="Enter Batch ID to trace (e.g. 1)"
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
                    <span>Enter a Batch ID above and click <strong>Trace Batch</strong> to view the full supply chain record for that batch.</span>
                </div>
            )}

            {result && (
                <>
                    <div className="hr" />

                    {/* ── Timeline ── */}
                    <div className="trace-timeline">

                        {/* Step 1: Manufacturer */}
                        <div className="trace-step">
                            <div className={`trace-step-dot ${result.manufacturerInfo ? "ok" : "warn"}`}>
                                <Factory size={13} />
                            </div>
                            <div className="trace-step-content">
                                <div className="trace-step-header">
                                    <div className="trace-step-title">Feed Batch Manufacture</div>
                                    <span className="trace-step-role">Manufacturer</span>
                                </div>
                                <div className="kv" style={{ marginTop: 8 }}>
                                    <div>Batch ID</div>
                                    <div>{(result.batch.batchId ?? result.batch.batch_id)?.toString()}</div>
                                    <div>Batch PDA</div>
                                    <div><CopyAddress address={result.batchPubkey} /></div>
                                    <div>Manufacturer</div>
                                    <div>{mfgWallet ? <CopyAddress address={mfgWallet} /> : "---"}</div>
                                    {result.manufacturerInfo && (
                                        <>
                                            {result.manufacturerInfo.organizationName && (
                                                <>
                                                    <div>Organization</div>
                                                    <div style={{ fontWeight: 600 }}>{result.manufacturerInfo.organizationName}</div>
                                                </>
                                            )}
                                            <div>Role Status</div>
                                            <div>
                                                <span className={`status-badge ${result.manufacturerInfo.approval === "Approved" ? "approved" : "pending"}`}>
                                                    {result.manufacturerInfo.approval === "Approved" ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                                                    {result.manufacturerInfo.role} - {result.manufacturerInfo.approval}
                                                </span>
                                            </div>
                                        </>
                                    )}
                                    <div>Ingredients</div>
                                    <div>{result.batch.ingredients.length}</div>
                                </div>
                            </div>
                        </div>

                        {/* Step 2: Each Ingredient */}
                        {result.ingredients.map((ing: any, i: number) => {
                            const statusKey = Object.keys(ing.halalStatus ?? ing.halal_status)[0];
                            const isApproved = statusKey === "approved";
                            const isPending = statusKey === "pending";
                            const supplierWallet = ing.supplierWallet?.toBase58?.() ?? ing.supplier_wallet?.toBase58?.();
                            const supplierInfo = result.supplierInfos[i];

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
                                            <div>Supplier</div>
                                            <div>{supplierWallet ? <CopyAddress address={supplierWallet} /> : "---"}</div>
                                            {supplierInfo && (
                                                <>
                                                    {supplierInfo.organizationName && (
                                                        <>
                                                            <div>Organization</div>
                                                            <div style={{ fontWeight: 600 }}>{supplierInfo.organizationName}</div>
                                                        </>
                                                    )}
                                                    <div>Role Status</div>
                                                    <div>
                                                        <span className={`status-badge ${supplierInfo.approval === "Approved" ? "approved" : "pending"}`}>
                                                            {supplierInfo.approval === "Approved" ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                                                            {supplierInfo.role} - {supplierInfo.approval}
                                                        </span>
                                                    </div>
                                                </>
                                            )}
                                            {ing.description && (
                                                <>
                                                    <div>Description</div>
                                                    <div>{ing.description}</div>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}

                        {/* Step 3: Certificate */}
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
                                        <div>Certificate ID</div>
                                        <div>{result.certificate.certificateId ?? result.certificate.certificate_id}</div>
                                        <div>Issued At</div>
                                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                            <Calendar size={12} style={{ opacity: 0.5 }} />
                                            {formatDate((result.certificate.issuedAt ?? result.certificate.issued_at)?.toNumber?.() ?? result.certificate.issuedAt ?? result.certificate.issued_at)}
                                        </div>
                                        <div>Certifier</div>
                                        <div>
                                            {(() => {
                                                const cw = result.certificate.certifierWallet?.toBase58?.() ?? result.certificate.certifier_wallet?.toBase58?.();
                                                return cw ? <CopyAddress address={cw} /> : "---";
                                            })()}
                                        </div>
                                        {result.certifierInfo && (
                                            <>
                                                {result.certifierInfo.organizationName && (
                                                    <>
                                                        <div>Organization</div>
                                                        <div style={{ fontWeight: 600 }}>{result.certifierInfo.organizationName}</div>
                                                    </>
                                                )}
                                                <div>Role Status</div>
                                                <div>
                                                    <span className={`status-badge ${result.certifierInfo.approval === "Approved" ? "approved" : "pending"}`}>
                                                        {result.certifierInfo.approval === "Approved" ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                                                        {result.certifierInfo.role} - {result.certifierInfo.approval}
                                                    </span>
                                                </div>
                                            </>
                                        )}
                                        <div>Revoked</div>
                                        <div>{result.certificate.isRevoked ?? result.certificate.is_revoked ? "Yes" : "No"}</div>
                                    </div>
                                ) : (
                                    <div className="hint-box" style={{ marginTop: 8 }}>
                                        <Clock size={14} />
                                        <span>This batch has not been certified yet.</span>
                                    </div>
                                )}
                            </div>
                        </div>
                        {/* Step 4: Distribution */}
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
                                        <div>Destination</div>
                                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                            <MapPin size={12} style={{ opacity: 0.5 }} />
                                            {result.distribution.destination}
                                        </div>
                                        <div>Distributed At</div>
                                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                            <Calendar size={12} style={{ opacity: 0.5 }} />
                                            {formatDate((result.distribution.distributedAt ?? result.distribution.distributed_at)?.toNumber?.() ?? result.distribution.distributedAt ?? result.distribution.distributed_at)}
                                        </div>
                                        <div>Distributor</div>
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
                                                        <div>Organization</div>
                                                        <div style={{ fontWeight: 600 }}>{result.distributorInfo.organizationName}</div>
                                                    </>
                                                )}
                                                <div>Role Status</div>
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

                    {/* ── Summary Stats ── */}
                    <div className="trace-stats">
                        <div>
                            <div className="trace-stat-num">{result.ingredients.length}</div>
                            <div className="trace-stat-label">Ingredients</div>
                        </div>
                        <div>
                            <div className="trace-stat-num">{allApproved && result.certificate ? "100%" : allApproved ? "Partial" : "No"}</div>
                            <div className="trace-stat-label">Halal Compliant</div>
                        </div>
                        <div>
                            <div className="trace-stat-num">{result.distribution ? "Yes" : "No"}</div>
                            <div className="trace-stat-label">Distributed</div>
                        </div>
                        <div>
                            <div className="trace-stat-num">{2 + result.ingredients.length + (result.certificate ? 1 : 0) + (result.distribution ? 1 : 0)}</div>
                            <div className="trace-stat-label">Chain Events</div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}