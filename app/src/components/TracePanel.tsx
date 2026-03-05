import { useState } from "react";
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
            <h3>Trace Explorer</h3>

            <p className="p">
                Enter a Batch ID to trace its ingredients, manufacturer, and halal
                certificate on-chain.
            </p>

            <div className="hr" />

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                <input
                    className="app-input"
                    placeholder="Batch ID"
                    value={batchId}
                    onChange={(e) => setBatchId(e.target.value)}
                    style={{ flex: 1, minWidth: 120 }}
                />
                <button className="roleBtn" style={{ width: "auto" }} onClick={handleTrace}>
                    Trace
                </button>
            </div>

            {loading && <div className="small" style={{ marginTop: 10 }}>Loading trace...</div>}

            {result && (
                <>
                    <div className="hr" />

                    <h4>Batch</h4>

                    <div className="kv">
                        <div>Manufacturer</div>
                        <div>{result.batch.manufacturerWallet?.toBase58?.() ??
                            result.batch.manufacturer_wallet?.toBase58?.()}</div>
                        <div>Ingredients</div>
                        <div>{result.batch.ingredients.length}</div>
                    </div>

                    <div className="hr" />

                    <h4>Ingredients</h4>

                    <div style={{ display: "grid", gap: 10, marginTop: 8 }}>
                        {result.ingredients.map((ing, i) => (
                            <div key={i} className="item-card">
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                                    <div style={{ fontWeight: 700, fontSize: 14 }}>{ing.name}</div>
                                    <span className={`status-badge ${Object.keys(ing.halalStatus ?? ing.halal_status)[0] === "approved" ? "approved" : Object.keys(ing.halalStatus ?? ing.halal_status)[0] === "pending" ? "pending" : "rejected"}`}>
                                        {Object.keys(ing.halalStatus ?? ing.halal_status)[0]}
                                    </span>
                                </div>
                                <div className="small" style={{ marginTop: 6 }}>
                                    Supplier: {ing.supplierWallet?.toBase58?.() ??
                                        ing.supplier_wallet?.toBase58?.()}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="hr" />

                    <h4>Certificate</h4>

                    {result.certificate ? (
                        <div className="item-card">
                            <div className="kv" style={{ marginTop: 0 }}>
                                <div>Certificate ID</div>
                                <div>{result.certificate.certificateId}</div>
                                <div>Certifier</div>
                                <div>{result.certificate.certifierWallet?.toBase58?.() ??
                                    result.certificate.certifier_wallet?.toBase58?.()}</div>
                            </div>
                        </div>
                    ) : (
                        <div className="small">Batch not certified yet.</div>
                    )}
                </>
            )}
        </div>
    );
}