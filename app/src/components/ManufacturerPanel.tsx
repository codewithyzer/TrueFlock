import { useState } from "react";
import { PublicKey } from "@solana/web3.js";
import {
    Plus,
    Loader2,
    CheckCircle2,
    Clock,
    Info,
} from "lucide-react";
import { useIngredients } from "../solana/useIngredients";
import { useBatches } from "../solana/useBatches";
import { useToast } from "./Toast";
import { CopyAddress } from "./CopyAddress";

export function ManufacturerPanel() {
    const ingredients = useIngredients();
    const batches = useBatches();
    const { toast } = useToast();

    const [batchId, setBatchId] = useState("");
    const [selected, setSelected] = useState<Set<string>>(new Set());

    function toggleIngredient(pk: string) {
        const copy = new Set(selected);
        if (copy.has(pk)) copy.delete(pk);
        else copy.add(pk);
        setSelected(copy);
    }

    async function createBatch() {
        if (!batchId) return toast("error", "Missing field", "Enter a batch ID.");

        const keys = [...selected].map((x) => new PublicKey(x));

        if (keys.length === 0) {
            return toast("error", "No ingredients", "Select at least one ingredient.");
        }

        try {
            const res = await batches.createBatch(Number(batchId), keys);
            toast("success", "Batch created", `Tx: ${res.tx.slice(0, 20)}...`);
            setBatchId("");
            setSelected(new Set());
        } catch (err: any) {
            console.error(err);
            const msg = err?.message ?? "";
            if (msg.includes("Transaction was not confirmed") || msg.includes("block height exceeded")) {
                toast("info", "Transaction sent", "Confirmation timed out. Refreshing...");
                await batches.refresh();
            } else {
                toast("error", "Failed to create batch", msg);
            }
        }
    }

    const approvedIngredients = ingredients.items.filter((x) => x.halalStatus === "Approved");

    return (
        <div className="grid">
            {/* Create Batch */}
            <div className="card">
                <h1 className="page-title">Create Feed Batch</h1>
                <p className="section-sub">
                    Combine verified halal ingredients into a new feed batch record.
                    Only ingredients with Approved halal status can be selected.
                </p>

                <div className="hr" />

                <div style={{ display: "grid", gap: 12 }}>
                    <div>
                        <div className="label">Batch ID</div>
                        <input
                            className="app-input"
                            placeholder="Enter a unique batch ID (e.g. 1)"
                            value={batchId}
                            onChange={(e) => setBatchId(e.target.value)}
                        />
                    </div>

                    <div>
                        <h4>Select Ingredients</h4>

                        {approvedIngredients.length === 0 && (
                            <div className="hint-box" style={{ marginTop: 0 }}>
                                <Info size={14} />
                                <span>No approved ingredients available. Ingredients must be verified by a Certifier before they can be added to a batch.</span>
                            </div>
                        )}

                        <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
                            {approvedIngredients.map((it) => (
                                <label key={it.pubkey.toBase58()} className="item-card" style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                                    <input
                                        type="checkbox"
                                        checked={selected.has(it.pubkey.toBase58())}
                                        onChange={() => toggleIngredient(it.pubkey.toBase58())}
                                        style={{ accentColor: "var(--green)" }}
                                    />
                                    <span style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 13 }}>{it.name} <span style={{ opacity: 0.45, fontWeight: 400, fontFamily: "var(--font-body)" }}>ID: {it.ingredientId}</span></span>
                                </label>
                            ))}
                        </div>
                    </div>

                    <button className="green-btn" onClick={createBatch} disabled={batches.creating}>
                        {batches.creating
                            ? <><Loader2 size={14} className="spin" /> Creating...</>
                            : <><Plus size={14} /> Create Batch</>}
                    </button>
                </div>
            </div>

            {/* My Batches */}
            <div className="card">
                <h2 className="section-heading">My Batches</h2>
                <p className="section-sub">
                    Feed batches created by your wallet. Batches require halal certification from a Certifier before they are fully verified.
                </p>

                <div className="hr" />

                {batches.loading && (
                    <div className="small" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Loader2 size={13} className="spin" /> Loading batches...
                    </div>
                )}

                {!batches.loading && batches.items.length === 0 && (
                    <div className="hint-box" style={{ marginTop: 0 }}>
                        <Info size={14} />
                        <span>No batches created yet. Use the form to create your first feed batch.</span>
                    </div>
                )}

                <div style={{ display: "grid", gap: 10 }}>
                    {batches.items.map((b) => (
                        <div key={b.pubkey.toBase58()} className="item-card">
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                                <div>
                                    <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 17 }}>Feed Batch</div>
                                    <div className="small" style={{ marginTop: 2 }}>Batch ID: {b.batchId}</div>
                                </div>
                                <span className={`status-badge ${b.certified ? "approved" : "pending"}`}>
                                    {b.certified ? <><CheckCircle2 size={11} /> Certified</> : <><Clock size={11} /> Pending</>}
                                </span>
                            </div>
                            <div className="small" style={{ marginTop: 6 }}>Ingredients: {b.ingredientCount}</div>
                            <div style={{ marginTop: 6 }}>
                                <CopyAddress address={b.pubkey.toBase58()} label="PDA" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}