import { useMemo, useState } from "react";
import { useParticipant } from "../solana/useParticipant";
import { useIngredients } from "../solana/useIngredients";

export function SupplierPanel() {
    const participant = useParticipant();
    const ingredients = useIngredients();

    const isSupplierApproved = useMemo(() => {
        return participant.exists && participant.role === "Supplier" && participant.approval === "Approved";
    }, [participant.exists, participant.role, participant.approval]);

    const [ingredientId, setIngredientId] = useState<string>("");
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");

    async function onCreate() {
        if (!isSupplierApproved) return alert("You must be an Approved Supplier.");
        const idNum = Number(ingredientId);

        if (!Number.isFinite(idNum) || idNum <= 0 || !Number.isInteger(idNum)) {
            return alert("Ingredient ID must be a positive whole number (u64).");
        }
        if (!name.trim()) return alert("Name is required.");
        if (!description.trim()) return alert("Description is required.");

        try {
            const res = await ingredients.createIngredient(idNum, name.trim(), description.trim());
            alert(`✅ Ingredient created!\nTx: ${res.tx}\nIngredient PDA: ${res.ingredientPda.toBase58()}`);

            setIngredientId("");
            setName("");
            setDescription("");
        } catch (e: any) {
            console.error(e);
            alert(e?.message ?? "Failed to create ingredient");
        }
    }

    return (
        <div className="card" style={{ marginTop: 16 }}>
            <h3>Supplier Panel</h3>

            <div className="kv">
                <div>Supplier PDA</div>
                <div>{ingredients.supplierParticipantPda ? ingredients.supplierParticipantPda.toBase58() : "—"}</div>

                <div>Access</div>
                <div>{isSupplierApproved ? "Approved Supplier ✅" : "Not approved / not supplier"}</div>
            </div>

            <div className="hr" />

            <h3>Create Ingredient</h3>
            <p className="p">
                Enter an ingredient ID (user-defined), name, and description. Status starts as <b>Pending</b>.
            </p>

            <div style={{ display: "grid", gap: 10 }}>
                <input
                    className="app-input"
                    value={ingredientId}
                    onChange={(e) => setIngredientId(e.target.value)}
                    placeholder="Ingredient ID (u64) e.g. 1"
                />

                <input
                    className="app-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ingredient name (e.g. Corn)"
                />

                <textarea
                    className="app-input"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Description (e.g. Organic corn feed ingredient)"
                    rows={4}
                    style={{ resize: "vertical" }}
                />

                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <button className="roleBtn" disabled={!isSupplierApproved || ingredients.creating} onClick={onCreate}>
                        {ingredients.creating ? "Creating..." : "Create Ingredient"}
                    </button>

                    <button className="roleBtn" disabled={ingredients.loading} onClick={ingredients.refresh}>
                        Refresh Ingredients
                    </button>
                </div>

                {ingredients.error && <div className="small">Error: {ingredients.error}</div>}
            </div>

            <div className="hr" style={{ marginTop: 16 }} />

            <h3>My Ingredients</h3>
            <div className="small" style={{ marginBottom: 10 }}>
                Showing ingredients where supplier wallet = your connected wallet.
            </div>

            {ingredients.loading && <div className="small">Loading…</div>}

            {!ingredients.loading && ingredients.items.length === 0 && (
                <div className="small">No ingredients yet.</div>
            )}

            <div style={{ display: "grid", gap: 10 }}>
                {ingredients.items.map((it) => (
                    <div
                        key={it.pubkey.toBase58()}
                        className="item-card"
                    >
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                            <div style={{ fontWeight: 700, fontSize: 14 }}>
                                #{it.ingredientId} — {it.name}
                            </div>
                            <span className={`status-badge ${it.halalStatus === "Approved" ? "approved" : it.halalStatus === "Pending" ? "pending" : "rejected"}`}>
                                {it.halalStatus}
                            </span>
                        </div>

                        <div className="small" style={{ marginTop: 6 }}>
                            {it.description}
                        </div>

                        <div className="small" style={{ marginTop: 8, opacity: 0.7 }}>
                            PDA: {it.pubkey.toBase58()}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}