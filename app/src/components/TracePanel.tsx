import { useState } from "react";
import {
    Search,
    Loader2,
    CheckCircle2,
    Clock,
    XCircle,
    Info,
} from "lucide-react";
import { useTraceBatch } from "../solana/useTraceBatch";

export function TracePanel() {
    const [batchId, setBatchId] = useState("");
    const { traceBatch, loading, result } = useTraceBatch();

    async function handleTrace() {
        if (!batchId) return;
        await traceBatch(Number(batchId));
    }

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

            {!loading && !result && (
                <div className="hint-box">
                    <Info size={14} />
                    <span>Enter a Batch ID above and click <strong>Trace Batch</strong> to view the full supply chain record for that batch.</span>
                </div>
            )}

            {result && (
                <>
                    <div className="hr" />

                    <h4>Batch Info</h4>

                    <div className="kv">
                        <div>Manufacturer</div>
                        <div>{result.batch.manufacturerWallet?.toBase58?.() ??
                            result.batch.manufacturer_wallet?.toBase58?.()}</div>
                        <div>Ingredients</div>
                        <div>{result.batch.ingredients.length}</div>
                    </div>

                    <div className="hr" />

                    <h4>Ingredients ({result.ingredients.length})</h4>

                    <div style={{ display: "grid", gap: 10, marginTop: 8 }}>
                        {result.ingredients.map((ing, i) => {
                            const statusKey = Object.keys(ing.halalStatus ?? ing.halal_status)[0];
                            const isApproved = statusKey === "approved";
                            const isPending = statusKey === "pending";
                            return (
                                <div key={i} className="item-card">
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                                        <div>
                                            <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 17 }}>{ing.name}</span>
                                        </div>
                                        <span className={`status-badge ${isApproved ? "approved" : isPending ? "pending" : "rejected"}`}>
                                            {isApproved && <CheckCircle2 size={11} />}
                                            {isPending && <Clock size={11} />}
                                            {!isApproved && !isPending && <XCircle size={11} />}
                                            {statusKey}
                                        </span>
                                    </div>
                                    <div className="small" style={{ marginTop: 6 }}>
                                        Supplier: {ing.supplierWallet?.toBase58?.() ??
                                            ing.supplier_wallet?.toBase58?.()}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="hr" />

                    <h4>Halal Certificate</h4>

                    {result.certificate ? (
                        <div className="item-card" style={{ marginTop: 8 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                                <span className="status-badge approved"><CheckCircle2 size={11} /> Halal</span>
                            </div>
                            <div className="kv" style={{ marginTop: 0 }}>
                                <div>Certificate ID</div>
                                <div>{result.certificate.certificateId}</div>
                                <div>Certifier</div>
                                <div>{result.certificate.certifierWallet?.toBase58?.() ??
                                    result.certificate.certifier_wallet?.toBase58?.()}</div>
                            </div>
                        </div>
                    ) : (
                        <div className="hint-box" style={{ marginTop: 8 }}>
                            <Clock size={14} />
                            <span>This batch has not been certified yet. A Certifier must issue a halal certificate.</span>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}