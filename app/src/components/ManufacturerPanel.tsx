import { useState } from "react";
import { PublicKey } from "@solana/web3.js";
import { useIngredients } from "../solana/useIngredients";
import { useBatches } from "../solana/useBatches";

export function ManufacturerPanel() {
    const ingredients = useIngredients();
    const batches = useBatches();

    const [batchId, setBatchId] = useState("");
    const [selected, setSelected] = useState<Set<string>>(new Set());

    function toggleIngredient(pk: string) {
        const copy = new Set(selected);
        if (copy.has(pk)) copy.delete(pk);
        else copy.add(pk);
        setSelected(copy);
    }

    async function createBatch() {
        if (!batchId) return alert("Enter batch ID");

        const keys = [...selected].map((x) => new PublicKey(x));

        if (keys.length === 0) {
            alert("Select at least one ingredient");
            return;
        }

        try {
            const res = await batches.createBatch(Number(batchId), keys);
            alert(`Batch created!\nTx: ${res.tx}`);
            setBatchId("");
            setSelected(new Set());
        } catch (err) {
            console.error(err);
            alert("Failed to create batch");
        }
    }

    return (
        <div className="grid">
            {/* Create Batch */}
            <div className="card">
                <h3>Create Feed Batch</h3>

                <input
                    className="app-input"
                    placeholder="Batch ID"
                    value={batchId}
                    onChange={(e) => setBatchId(e.target.value)}
                    style={{ marginBottom: 12 }}
                />

                <div style={{ marginTop: 10 }}>
                    <h4>Select Ingredients</h4>

                    {ingredients.items
                        .filter((x) => x.halalStatus === "Approved")
                        .length === 0 && <div className="small">No approved ingredients available.</div>}

                    <div style={{ display: "grid", gap: 8, marginBottom: 14 }}>
                        {ingredients.items
                            .filter((x) => x.halalStatus === "Approved")
                            .map((it) => (
                                <label key={it.pubkey.toBase58()} className="item-card" style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                                    <input
                                        type="checkbox"
                                        checked={selected.has(it.pubkey.toBase58())}
                                        onChange={() => toggleIngredient(it.pubkey.toBase58())}
                                        style={{ accentColor: "var(--green)" }}
                                    />
                                    <span style={{ fontWeight: 600, fontSize: 13 }}>{it.name} (#{it.ingredientId})</span>
                                </label>
                            ))}
                    </div>
                </div>

                <button className="roleBtn" onClick={createBatch} disabled={batches.creating}>
                    {batches.creating ? "Creating..." : "Create Batch"}
                </button>
            </div>

            {/* My Batches */}
            <div className="card">
                <h3>My Batches</h3>

                {batches.loading && <div className="small">Loading...</div>}

                {!batches.loading && batches.items.length === 0 && (
                    <div className="small">No batches yet.</div>
                )}

                <div style={{ display: "grid", gap: 10 }}>
                    {batches.items.map((b) => (
                        <div key={b.pubkey.toBase58()} className="item-card">
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                                <div style={{ fontWeight: 700, fontSize: 14 }}>Batch #{b.batchId}</div>
                                <span className={`status-badge ${b.certified ? "approved" : "pending"}`}>
                                    {b.certified ? "Certified" : "Pending"}
                                </span>
                            </div>
                            <div className="small" style={{ marginTop: 6 }}>Ingredients: {b.ingredientCount}</div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}