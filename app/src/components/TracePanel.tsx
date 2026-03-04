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

            <input
                placeholder="Batch ID"
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
            />

            <button className="roleBtn" onClick={handleTrace}>
                Trace
            </button>

            {loading && <p>Loading trace...</p>}

            {result && (
                <>
                    <div className="hr" />

                    <h4>Batch</h4>

                    <p>
                        Manufacturer: {result.batch.manufacturerWallet?.toBase58?.() ??
                            result.batch.manufacturer_wallet?.toBase58?.()}
                    </p>

                    <p>Ingredients: {result.batch.ingredients.length}</p>

                    <div className="hr" />

                    <h4>Ingredients</h4>

                    {result.ingredients.map((ing, i) => (
                        <div key={i}>
                            <b>{ing.name}</b>

                            <div>Status: {Object.keys(ing.halalStatus ?? ing.halal_status)[0]}</div>

                            <div>Supplier: {ing.supplierWallet?.toBase58?.() ??
                                ing.supplier_wallet?.toBase58?.()}</div>

                            <div className="hr" />
                        </div>
                    ))}

                    <h4>Certificate</h4>

                    {result.certificate ? (
                        <>
                            <p>ID: {result.certificate.certificateId}</p>
                            <p>
                                Certifier:{" "}
                                {result.certificate.certifierWallet?.toBase58?.() ??
                                    result.certificate.certifier_wallet?.toBase58?.()}
                            </p>
                        </>
                    ) : (
                        <p>Batch not certified yet.</p>
                    )}
                </>
            )}
        </div>
    );
}