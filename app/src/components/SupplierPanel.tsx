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
    ChevronUp,
    ChevronRight,
    Building2,
    Hash,
} from "lucide-react";
import { useParticipant } from "../solana/useParticipant";
import { useIngredients } from "../solana/useIngredients";
import { useToast } from "./Toast";
import { CopyAddress } from "./CopyAddress";
import { TruncatedText } from "./TruncatedText";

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
    const [page, setPage] = useState(1);
    const [expanded, setExpanded] = useState<Set<string>>(new Set());

    function toggleExpanded(pk: string) {
        const copy = new Set(expanded);
        if (copy.has(pk)) copy.delete(pk);
        else copy.add(pk);
        setExpanded(copy);
    }

    function getPaginatedItems<T>(items: T[], page: number): T[] {
        const startIndex = (page - 1) * DEFAULT_VISIBLE;
        const endIndex = startIndex + DEFAULT_VISIBLE;
        return items.slice(startIndex, endIndex);
    }

    function getTotalPages<T>(items: T[]): number {
        return Math.ceil(items.length / DEFAULT_VISIBLE);
    }

    const visibleItems = getPaginatedItems(ingredients.items, page);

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
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, cursor: "pointer" }} onClick={() => toggleExpanded(pk)}>
                                        <ChevronRight size={14} style={{ transition: "transform 0.2s", transform: isExpanded ? "rotate(90deg)" : "none" }} />
                                        <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15 }}>{it.name}</span>
                                    </div>
                                    <span className={`status-badge ${it.halalStatus === "Approved" ? "approved" : it.halalStatus === "Pending" ? "pending" : "rejected"}`}>
                                        {it.halalStatus === "Approved" && <CheckCircle2 size={11} />}
                                        {it.halalStatus === "Pending" && <Clock size={11} />}
                                        {it.halalStatus !== "Approved" && it.halalStatus !== "Pending" && <XCircle size={11} />}
                                        {it.halalStatus}
                                    </span>
                                </div>
                                {it.description && <div className="small" style={{ marginTop: 4, opacity: 0.7 }}><TruncatedText text={it.description} maxLength={60} /></div>}
                                {isExpanded && (
                                    <div className="kv" style={{ marginTop: 8, fontSize: 12, paddingTop: 8, borderTop: "1px solid var(--border)" }}>
                                        {it.supplierOrgName && (
                                            <>
                                                <div><Building2 size={10} style={{ verticalAlign: "-1px" }} /> Supplier Org</div>
                                                <div style={{ fontWeight: 600 }}>{it.supplierOrgName}</div>
                                            </>
                                        )}
                                        <div><Hash size={10} style={{ verticalAlign: "-1px" }} /> ID</div>
                                        <div>{it.ingredientId}</div>
                                        <div>Created</div>
                                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                            <Calendar size={10} style={{ opacity: 0.5 }} />
                                            {formatDate(it.createdAt)}
                                        </div>
                                        {it.verifiedAt && (
                                            <>
                                                <div>Verified</div>
                                                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                                    <Calendar size={10} style={{ opacity: 0.5 }} />
                                                    {formatDate(it.verifiedAt)}
                                                </div>
                                            </>
                                        )}
                                        <div>Ingredient PDA</div>
                                        <div><CopyAddress address={pk} /></div>
                                        <div>Supplier</div>
                                        <div><CopyAddress address={it.supplierWallet} /></div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {ingredients.items.length > DEFAULT_VISIBLE && (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
                        <div className="small" style={{ color: "var(--text-secondary)" }}>
                            Page {page} of {getTotalPages(ingredients.items)} ({ingredients.items.length} total)
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                            <button
                                className="roleBtn"
                                style={{ width: "auto" }}
                                disabled={page === 1}
                                onClick={() => setPage(page - 1)}
                            >
                                <ChevronUp size={13} style={{ transform: "rotate(-90deg)", verticalAlign: "-2px", marginRight: 4 }} />
                                Previous
                            </button>
                            <button
                                className="roleBtn"
                                style={{ width: "auto" }}
                                disabled={page === getTotalPages(ingredients.items)}
                                onClick={() => setPage(page + 1)}
                            >
                                Next
                                <ChevronUp size={13} style={{ transform: "rotate(90deg)", verticalAlign: "-2px", marginLeft: 4 }} />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}