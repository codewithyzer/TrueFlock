import { useState } from "react";
import {
    CheckCircle2,
    XCircle,
    Clock,
    Award,
    Loader2,
    Info,
} from "lucide-react";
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
        <div className="grid">
            {/* Ingredient Verification */}
            <div className="card">
                <h1 className="page-title">Ingredient Verification</h1>
                <p className="section-sub">
                    Review pending ingredient submissions from Suppliers. Approve or reject each
                    ingredient's halal status. Decisions are recorded permanently on-chain.
                </p>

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
                    {items.map((item) => (
                        <div key={item.pubkey.toBase58()} className="item-card">
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 10 }}>
                                <div>
                                    <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 17 }}>{item.name}</div>
                                </div>
                                <span className="status-badge pending"><Clock size={11} /> Pending</span>
                            </div>
                            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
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
                        </div>
                    ))}
                </div>
            </div>

            {/* Issue Certificate */}
            <div className="card">
                <h2 className="section-heading">Issue Halal Certificate</h2>
                <p className="section-sub">
                    Issue an on-chain halal certificate for a feed batch. Enter a certificate ID
                    and select the batch to certify. This action is permanent and publicly verifiable.
                </p>

                <div className="hr" />

                <div>
                    <div className="label">Certificate ID</div>
                    <input
                        className="app-input"
                        placeholder="Enter certificate ID (e.g. CERT-001)"
                        value={certificateId}
                        onChange={(e) => setCertificateId(e.target.value)}
                    />
                </div>

                <div className="hr" />

                <h4>Pending Batches</h4>

                {pendingBatches.length === 0 && (
                    <div className="hint-box" style={{ marginTop: 8 }}>
                        <Info size={14} />
                        <span>No batches are awaiting certification.</span>
                    </div>
                )}

                <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
                    {pendingBatches.map((batch) => (
                        <div key={batch.pubkey.toBase58()} className="item-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                            <div>
                                <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 17 }}>Feed Batch</div>
                                <div className="small" style={{ marginTop: 2 }}>Batch ID: {batch.batchId}</div>
                            </div>
                            <button
                                className="green-btn"
                                disabled={working || !certificateId}
                                onClick={() => certify(batch.pubkey)}
                            >
                                <Award size={14} />
                                Certify
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}