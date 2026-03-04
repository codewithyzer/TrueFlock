import { useState } from "react";
import { useIngredients } from "../solana/useIngredients";
import { useVerifyIngredient } from "../solana/useVerifyIngredient";

export function CertifierPanel() {
    const { items, loading, refresh } = useIngredients({
        onlyPending: true,
    });
    const { verifyIngredient } = useVerifyIngredient();

    const [working, setWorking] = useState(false);

    const pending = items.filter((i) => i.halalStatus === "Pending");

    async function approve(pubkey: any) {
        setWorking(true);

        try {
            await verifyIngredient(pubkey, true);
            await refresh();
        } catch (e) {
            console.error(e);
            alert("Verification failed");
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
            alert("Rejection failed");
        }

        setWorking(false);
    }

    return (
        <div className="card">
            <h3>Certifier Panel</h3>
            <p className="p">
                Review ingredient submissions and verify halal status.
            </p>

            <div className="hr" />

            {loading && <p>Loading ingredients...</p>}

            {pending.length === 0 && !loading && (
                <p>No pending ingredients.</p>
            )}

            {pending.map((item) => (
                <div
                    key={item.pubkey.toBase58()}
                    style={{
                        border: "1px solid rgba(255,255,255,.1)",
                        padding: 12,
                        marginBottom: 10,
                        borderRadius: 8,
                    }}
                >
                    <div>
                        <b>{item.name}</b>
                    </div>

                    <div className="small">{item.description}</div>

                    <div className="small">
                        Supplier: {item.supplierWallet}
                    </div>

                    <div style={{ marginTop: 8, display: "flex", gap: 10 }}>
                        <button
                            className="roleBtn"
                            disabled={working}
                            onClick={() => approve(item.pubkey)}
                        >
                            Approve
                        </button>

                        <button
                            className="roleBtn"
                            disabled={working}
                            onClick={() => reject(item.pubkey)}
                        >
                            Reject
                        </button>
                    </div>
                </div>
            ))}
        </div>
    );
}