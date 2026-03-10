import { useMemo, useState } from "react";
import {
    CheckCircle2,
    XCircle,
    Truck,
    Loader2,
    Info,
    RefreshCw,
    ChevronDown,
    ChevronUp,
} from "lucide-react";
import { useParticipant } from "../solana/useParticipant";
import { useAllBatches } from "../solana/useAllBatches";
import { useDistributeBatch } from "../solana/useDistributeBatch";
import { useToast } from "./Toast";
import { CopyAddress } from "./CopyAddress";

const DEFAULT_VISIBLE = 3;

export function DistributorPanel() {
    const participant = useParticipant();
    const { items: batches, loading, refresh } = useAllBatches();
    const { distributeBatch } = useDistributeBatch();
    const { toast } = useToast();

    const isDistributorApproved = useMemo(() => {
        return participant.exists && participant.role === "Distributor" && participant.approval === "Approved";
    }, [participant.exists, participant.role, participant.approval]);

    const [distributingKey, setDistributingKey] = useState<string | null>(null);
    const [destination, setDestination] = useState("");
    const [showAll, setShowAll] = useState(false);

    const certifiedBatches = batches.filter((b) => b.certified);

    async function distribute(batchPubkey: any) {
        if (!destination.trim()) {
            return toast("error", "Missing field", "Enter a destination.");
        }

        const key = batchPubkey.toBase58();
        setDistributingKey(key);

        try {
            const res = await distributeBatch(batchPubkey, destination.trim());
            toast("success", "Batch distributed", `Tx: ${res.tx.slice(0, 20)}...`);
            setDestination("");
            await refresh();
        } catch (e: any) {
            console.error(e);
            const msg = e?.message ?? "";
            if (msg.includes("Transaction was not confirmed") || msg.includes("block height exceeded")) {
                toast("info", "Transaction sent", "Confirmation timed out. Refreshing...");
                await refresh();
            } else if (msg.includes("already in use")) {
                toast("info", "Already distributed", "This batch has already been distributed.");
            } else {
                toast("error", "Distribution failed", msg);
            }
        }

        setDistributingKey(null);
    }

    return (
        <div className="grid">
            {/* Distributor Info */}
            <div className="card">
                <h1 className="page-title">Distributor Panel</h1>
                <p className="section-sub">
                    Distribute certified halal feed batches to farms or markets. Each distribution
                    is recorded permanently on-chain with destination and timestamp.
                </p>

                <div className="hr" />

                <div className="kv">
                    <div>Distributor PDA</div>
                    <div>{participant.pda ? <CopyAddress address={participant.pda.toBase58()} /> : "---"}</div>
                    <div>Access</div>
                    <div>
                        {isDistributorApproved
                            ? <span className="status-badge approved"><CheckCircle2 size={11} /> Approved Distributor</span>
                            : <span className="status-badge rejected"><XCircle size={11} /> Not approved</span>}
                    </div>
                </div>
            </div>

            {/* Distribute Batch */}
            <div className="card">
                <h2 className="section-heading">Distribute Certified Batch</h2>
                <p className="section-sub">
                    Select a certified batch and enter the destination (farm, market, or buyer).
                    The distribution record is stored on-chain for full supply chain traceability.
                </p>

                <div className="hr" />

                <div>
                    <div className="label">Destination</div>
                    <input
                        className="app-input"
                        placeholder="e.g. FarmCo Poultry, Kuala Lumpur"
                        value={destination}
                        onChange={(e) => setDestination(e.target.value)}
                    />
                </div>

                <div className="hr" />

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <h4>Certified Batches</h4>
                    <button className="roleBtn" style={{ width: "auto" }} disabled={loading} onClick={refresh}>
                        <RefreshCw size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />
                        Refresh
                    </button>
                </div>

                {loading && (
                    <div className="small" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Loader2 size={13} className="spin" /> Loading batches...
                    </div>
                )}

                {!loading && certifiedBatches.length === 0 && (
                    <div className="hint-box" style={{ marginTop: 0 }}>
                        <Info size={14} />
                        <span>No certified batches available for distribution.</span>
                    </div>
                )}

                <div style={{ display: "grid", gap: 10 }}>
                    {(showAll ? certifiedBatches : certifiedBatches.slice(0, DEFAULT_VISIBLE)).map((batch) => (
                        <div key={batch.pubkey.toBase58()} className="item-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                            <div>
                                <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 17 }}>Feed Batch</div>
                                <div className="small" style={{ marginTop: 2 }}>Batch ID: {batch.batchId}</div>
                                <div className="kv" style={{ marginTop: 6, fontSize: 12 }}>
                                    <div>Batch PDA</div>
                                    <div><CopyAddress address={batch.pubkey.toBase58()} /></div>
                                    <div>Manufacturer</div>
                                    <div><CopyAddress address={batch.manufacturerWallet} /></div>
                                </div>
                            </div>
                            <button
                                className="green-btn"
                                disabled={distributingKey !== null || !isDistributorApproved || !destination.trim()}
                                onClick={() => distribute(batch.pubkey)}
                            >
                                {distributingKey === batch.pubkey.toBase58()
                                    ? <><Loader2 size={14} className="spin" /> Distributing...</>
                                    : <><Truck size={14} /> Distribute</>}
                            </button>
                        </div>
                    ))}
                </div>

                {certifiedBatches.length > DEFAULT_VISIBLE && (
                    <button
                        className="roleBtn"
                        style={{ width: "auto", marginTop: 10 }}
                        onClick={() => setShowAll(!showAll)}
                    >
                        {showAll
                            ? <><ChevronUp size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} /> Show Less</>
                            : <><ChevronDown size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} /> Show All ({certifiedBatches.length})</>}
                    </button>
                )}
            </div>
        </div>
    );
}
