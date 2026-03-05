import { useState } from "react";
import { useIngredients } from "../solana/useIngredients";
import { useVerifyIngredient } from "../solana/useVerifyIngredient";
import { useAllBatches } from "../solana/useAllBatches";
import { useIssueCertificate } from "../solana/useIssueCertificate";

export function CertifierPanel() {
    const { items, loading, refresh } = useIngredients({
        onlyPending: true,
    });

    const { verifyIngredient } = useVerifyIngredient();
    const { items: batches, refresh: refreshBatches } = useAllBatches();
    const { issueCertificate } = useIssueCertificate();

    const [working, setWorking] = useState(false);
    const [certificateId, setCertificateId] = useState("");

    async function approve(pubkey: any) {
        setWorking(true);

        try {
            await verifyIngredient(pubkey, true);
            await refresh();
        } catch (e) {
            console.error(e);
        }

        setWorking(false);
    }

    async function reject(pubkey: any) {
        setWorking(true);

        try {
            await verifyIngredient(pubkey, false);
            await refresh();
        } catch (e) {
            console.error(e);
        }

        setWorking(false);
    }

    async function certify(batchPubkey: any) {
        if (!certificateId) {
            alert("Enter certificate ID");
            return;
        }

        setWorking(true);

        try {
            await issueCertificate(batchPubkey, certificateId);
            await refreshBatches();
            setCertificateId("");
        } catch (e) {
            console.error(e);
            alert("Certificate failed");
        }

        setWorking(false);
    }

    const pendingBatches = batches.filter((b) => !b.certified);

    return (
        <div className="card">
            <h3>Certifier Panel</h3>

            <div className="hr" />

            <h4>Pending Ingredient Verification</h4>

            {items.length === 0 && <div className="small">No pending ingredients.</div>}

            <div style={{ display: "grid", gap: 10 }}>
                {items.map((item) => (
                    <div key={item.pubkey.toBase58()} className="item-card">
                        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8 }}>{item.name}</div>
                        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                            <button
                                className="roleBtn"
                                style={{ width: "auto" }}
                                disabled={working}
                                onClick={() => approve(item.pubkey)}
                            >
                                Approve
                            </button>
                            <button
                                className="roleBtn"
                                style={{ width: "auto" }}
                                disabled={working}
                                onClick={() => reject(item.pubkey)}
                            >
                                Reject
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            <div className="hr" />

            <h4>Issue Halal Certificate</h4>

            <input
                className="app-input"
                placeholder="Certificate ID"
                value={certificateId}
                onChange={(e) => setCertificateId(e.target.value)}
                style={{ marginBottom: 10 }}
            />

            {pendingBatches.length === 0 && <div className="small">No pending batches.</div>}

            <div style={{ display: "grid", gap: 10 }}>
                {pendingBatches.map((batch) => (
                    <div key={batch.pubkey.toBase58()} className="item-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>Batch #{batch.batchId}</div>
                        <button
                            className="roleBtn"
                            style={{ width: "auto" }}
                            disabled={working}
                            onClick={() => certify(batch.pubkey)}
                        >
                            Issue Certificate
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}