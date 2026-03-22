import { useMemo, useState } from "react";
import {
    Plus,
    RefreshCw,
    CheckCircle2,
    XCircle,
    Clock,
    Info,
    Loader2,
    Calendar,
    ChevronDown,
    ChevronUp,
    ChevronRight,
} from "lucide-react";
import { useParticipant } from "../solana/useParticipant";
import { useIngredients } from "../solana/useIngredients";
import { useToast } from "./Toast";
import { CopyAddress } from "./CopyAddress";

function formatDate(unix: number | null | undefined): string {
    if (!unix) return "—";
    return new Date(unix * 1000).toLocaleString(undefined, {
        year: "numeric", month: "short", day: "numeric",
        hour: "2-digit", minute: "2-digit",
    });
}

const DEFAULT_VISIBLE = 3;

export function SupplierPanel() {
    const participant = useParticipant();
    const ingredients = useIngredients({ onlyMine: true });
    const { toast } = useToast();

    const isSupplierApproved = useMemo(() => {
        return participant.exists && participant.role === "Supplier" && participant.approval === "Approved";
    }, [participant.exists, participant.role, participant.approval]);

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [showAll, setShowAll] = useState(false);
    const [expanded, setExpanded] = useState<Set<string>>(new Set());

    function toggleExpanded(pk: string) {
        const copy = new Set(expanded);
        if (copy.has(pk)) copy.delete(pk);
        else copy.add(pk);
        setExpanded(copy);
    }

    const visibleItems = showAll ? ingredients.items : ingredients.items.slice(0, DEFAULT_VISIBLE);
    const hasMore = ingredients.items.length > DEFAULT_VISIBLE;

    async function onCreate() {
        if (!isSupplierApproved) return toast("error", "Access denied", "You must be an Approved Supplier.");
        if (!name.trim()) return toast("error", "Missing field", "Name is required.");
        if (!description.trim()) return toast("error", "Missing field", "Description is required.");

        const idNum = Date.now();

        try {
            const res = await ingredients.createIngredient(idNum, name.trim(), description.trim());
            toast("success", "Ingredient created", `Tx: ${res.tx.slice(0, 20)}...`);

            setName("");
            setDescription("");
        } catch (e: any) {
            console.error(e);
            const msg = e?.message ?? "";
            if (msg.includes("Transaction was not confirmed") || msg.includes("block height exceeded")) {
                toast("info", "Transaction sent", "Confirmation timed out. Refreshing...");
                await ingredients.refresh();
            } else {
                toast("error", "Failed to create ingredient", msg);
            }
        }
    }

    return (
        <div className="grid">
            {/* Create Ingredient Card */}
            <div className="card">
                <h1 className="page-title">Supplier Panel</h1>
                <p className="section-sub">
                    Register raw feed ingredients on-chain. Each ingredient receives a unique PDA
                    and starts with a Pending halal status until verified by a Certifier.
                </p>

                <div className="hr" />

                <div className="kv">
                    <div>Supplier PDA</div>
                    <div>{ingredients.supplierParticipantPda ? <CopyAddress address={ingredients.supplierParticipantPda.toBase58()} /> : "---"}</div>
                    <div>Access</div>
                    <div>
                        {isSupplierApproved
                            ? <span className="status-badge approved"><CheckCircle2 size={11} /> Approved Supplier</span>
                            : <span className="status-badge rejected"><XCircle size={11} /> Not approved</span>}
                    </div>
                </div>

                <div className="hr" />

                <h4>Create Ingredient</h4>
                <p className="section-sub" style={{ marginBottom: 14 }}>
                    Enter a name and description to submit a new ingredient record. A unique ID is generated automatically.
                </p>

                <div style={{ display: "grid", gap: 12 }}>
                    <div>
                        <div className="label">Name</div>
                        <input
                            className="app-input"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Corn Gluten Meal"
                        />
                    </div>

                    <div>
                        <div className="label">Description</div>
                        <textarea
                            className="app-input"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="e.g. Organic corn-based feed ingredient, sourced from certified farms"
                            rows={3}
                            style={{ resize: "vertical" }}
                        />
                    </div>

                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                        <button className="green-btn" disabled={!isSupplierApproved || ingredients.creating} onClick={onCreate}>
                            {ingredients.creating
                                ? <><Loader2 size={14} className="spin" /> Creating...</>
                                : <><Plus size={14} /> Create Ingredient</>}
                        </button>

                        <button className="roleBtn" style={{ width: "auto" }} disabled={ingredients.loading} onClick={ingredients.refresh}>
                            <RefreshCw size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />
                            Refresh
                        </button>
                    </div>

                    {ingredients.error && (
                        <div className="hint-box" style={{ marginTop: 0 }}>
                            <Info size={14} />
                            <span>Error: {ingredients.error}</span>
                        </div>
                    )}
                </div>
            </div>

            {/* My Ingredients Card */}
            <div className="card">
                <h2 className="section-heading">My Ingredients</h2>
                <p className="section-sub">
                    Ingredients registered by your connected wallet. Each entry shows the on-chain halal verification status.
                </p>

                <div className="hr" />

                {ingredients.loading && (
                    <div className="small" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Loader2 size={13} className="spin" /> Loading ingredients...
                    </div>
                )}

                {!ingredients.loading && ingredients.items.length === 0 && (
                    <div className="hint-box" style={{ marginTop: 0 }}>
                        <Info size={14} />
                        <span>No ingredients registered yet. Use the form to create your first ingredient.</span>
                    </div>
                )}

                <div style={{ display: "grid", gap: 10 }}>
                    {visibleItems.map((it) => {
                        const pk = it.pubkey.toBase58();
                        const isExpanded = expanded.has(pk);
                        return (
                            <div key={pk} className="item-card">
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                                    <div style={{ display: "flex", alignItems: "flex-start", gap: 8, flex: 1 }}>
                                        <ChevronRight 
                                            size={14} 
                                            style={{ 
                                                transition: "transform 0.2s", 
                                                transform: isExpanded ? "rotate(90deg)" : "none",
                                                cursor: "pointer",
                                                marginTop: "4px"
                                            }} 
                                            onClick={() => toggleExpanded(pk)} 
                                        />
                                        <div>
                                            <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 17 }}>{it.name}</div>
                                            <div className="small" style={{ marginTop: 2 }}>ID: {it.ingredientId}</div>
                                        </div>
                                    </div>
                                    <span className={`status-badge ${it.halalStatus === "Approved" ? "approved" : it.halalStatus === "Pending" ? "pending" : "rejected"}`} style={{ marginTop: "4px" }}>
                                        {it.halalStatus === "Approved" && <><CheckCircle2 size={11} /> Approved</>}
                                        {it.halalStatus === "Pending" && <><Clock size={11} /> Pending</>}
                                        {it.halalStatus !== "Approved" && it.halalStatus !== "Pending" && <><XCircle size={11} /> Rejected</>}
                                    </span>
                                </div>
                                {isExpanded && (
                                    <>
                                        {it.description && (
                                            <div className="small" style={{ margin: "8px 0", lineHeight: 1.4 }}>{it.description}</div>
                                        )}
                                        <div className="kv" style={{ marginTop: 8, fontSize: 12, paddingTop: 8, borderTop: "1px solid var(--border)" }}>
                                            <div>Created</div>
                                            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                                <Calendar size={11} style={{ opacity: 0.5 }} />
                                                {formatDate(it.createdAt)}
                                            </div>
                                            {it.verifiedAt && (
                                                <>
                                                    <div>Verified</div>
                                                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                                        <Calendar size={11} style={{ opacity: 0.5 }} />
                                                        {formatDate(it.verifiedAt)}
                                                    </div>
                                                </>
                                            )}
                                            <div>Ingredient PDA</div>
                                            <div><CopyAddress address={pk} /></div>
                                            <div>Supplier</div>
                                            <div><CopyAddress address={it.supplierWallet} /></div>
                                        </div>
                                    </>
                                )}
                            </div>
                        );
                    })}
                </div>

                {hasMore && (
                    <button
                        className="roleBtn"
                        style={{ width: "auto", marginTop: 10 }}
                        onClick={() => setShowAll(!showAll)}
                    >
                        {showAll
                            ? <><ChevronUp size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} /> Show Less</>
                            : <><ChevronDown size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} /> Show All ({ingredients.items.length})</>}
                    </button>
                )}
            </div>
        </div>
    );
}