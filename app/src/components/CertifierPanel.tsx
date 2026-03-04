import { useVerifyIngredient } from "../solana/useVerifyIngredients";
import { useIngredients } from "../solana/useIngredients";

export function CertifierPanel() {
    const ingredients = useIngredients();
    const { verify } = useVerifyIngredient();

    async function approve(pubkey: any) {
        try {
            const tx = await verify(pubkey, true);
            alert(`Ingredient approved\n${tx}`);
            ingredients.refresh();
        } catch (err) {
            console.error(err);
            alert("Approve failed");
        }
    }

    async function reject(pubkey: any) {
        try {
            const tx = await verify(pubkey, false);
            alert(`Ingredient rejected\n${tx}`);
            ingredients.refresh();
        } catch (err) {
            console.error(err);
            alert("Reject failed");
        }
    }

    return (
        <div className="card">
            <h3>Certifier Panel</h3>

            {ingredients.loading && <p>Loading ingredients...</p>}

            <div style={{ display: "grid", gap: 12 }}>
                {ingredients.items.map((it) => (
                    <div
                        key={it.pubkey.toBase58()}
                        style={{
                            border: "1px solid rgba(255,255,255,.1)",
                            borderRadius: 12,
                            padding: 12,
                        }}
                    >
                        <strong>
                            #{it.ingredientId} — {it.name}
                        </strong>

                        <div style={{ marginTop: 6 }}>{it.description}</div>

                        <div style={{ marginTop: 6 }}>
                            Status: <b>{it.halalStatus}</b>
                        </div>

                        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                            <button
                                className="roleBtn"
                                onClick={() => approve(it.pubkey)}
                            >
                                Approve
                            </button>

                            <button
                                className="roleBtn"
                                onClick={() => reject(it.pubkey)}
                            >
                                Reject
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}