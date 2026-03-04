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
                    placeholder="Batch ID"
                    value={batchId}
                    onChange={(e) => setBatchId(e.target.value)}
                />

                <div style={{ marginTop: 10 }}>
                    <h4>Select Ingredients</h4>

                    {ingredients.items
                        .filter((x) => x.halalStatus === "Approved")
                        .map((it) => (
                            <div key={it.pubkey.toBase58()}>
                                <label>
                                    <input
                                        type="checkbox"
                                        checked={selected.has(it.pubkey.toBase58())}
                                        onChange={() => toggleIngredient(it.pubkey.toBase58())}
                                    />
                                    {it.name} (#{it.ingredientId})
                                </label>
                            </div>
                        ))}
                </div>

                <button onClick={createBatch} disabled={batches.creating}>
                    Create Batch
                </button>
            </div>

            {/* My Batches */}
            <div className="card">
                <h3>My Batches</h3>

                {batches.loading && <p>Loading...</p>}

                {batches.items.map((b) => (
                    <div key={b.pubkey.toBase58()}>
                        <strong>Batch #{b.batchId}</strong>
                        <p>Ingredients: {b.ingredientCount}</p>
                        <p>Status: {b.certified ? "Certified" : "Pending"}</p>
                    </div>
                ))}
            </div>
        </div>
    );
}