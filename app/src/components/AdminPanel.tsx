import { useMemo, useState } from "react";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import {
    RefreshCw,
    CheckCircle2,
    XCircle,
    UserCheck,
    UserX,
    Zap,
    Info,
} from "lucide-react";
import { useProgram } from "../solana/useProgram";
import { useAuthority } from "../solana/useAuthority";

export function AdminPanel() {
    const program = useProgram();
    const authority = useAuthority();

    const [walletStr, setWalletStr] = useState("");
    const [busy, setBusy] = useState(false);

    const authorityNotInitialized = useMemo(() => {
        return !!authority.error && authority.error.toLowerCase().includes("account does not exist");
    }, [authority.error]);

    const parsedWallet = useMemo(() => {
        try {
            return new PublicKey(walletStr.trim());
        } catch {
            return null;
        }
    }, [walletStr]);

    const participantPda = useMemo(() => {
        if (!program || !parsedWallet) return null;
        return PublicKey.findProgramAddressSync(
            [Buffer.from("participant"), parsedWallet.toBuffer()],
            program.programId
        )[0];
    }, [program, parsedWallet]);

    async function initializeAuthority() {
        if (!program) return alert("Connect wallet first.");

        try {
            setBusy(true);

            const tx = await program.methods
                .initializeAuthority()
                .accounts({
                    authority: authority.pda,
                    authorityKey: (program.provider as any).wallet.publicKey,
                    systemProgram: SystemProgram.programId,
                })
                .rpc();

            alert(`Authority initialized!\nTx: ${tx}`);
            await authority.refresh();
        } catch (e: any) {
            console.error(e);
            alert(e?.message ?? "Initialization failed");
        } finally {
            setBusy(false);
        }
    }

    async function approveParticipant(approved: boolean) {
        if (!program) return alert("Program not ready.");
        if (authorityNotInitialized) return alert("Authority is not initialized yet. Initialize it first.");
        if (!authority.isAuthority) return alert("You are not the Authority wallet.");
        if (!parsedWallet || !participantPda) return alert("Enter a valid participant wallet address.");

        try {
            setBusy(true);

            const tx = await program.methods
                .approveParticipant(approved)
                .accounts({
                    participant: participantPda,
                    approver: (program.provider as any).wallet.publicKey,
                })
                .rpc();

            alert(`${approved ? "Approved" : "Rejected"} participant.\nTx: ${tx}`);
        } catch (e: any) {
            console.error(e);
            alert(e?.message ?? "Failed to update participant");
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="grid">
            {/* Authority State Card */}
            <div className="card">
                <h1 className="page-title">Authority Admin</h1>
                <p className="section-sub">
                    Manage the on-chain Authority account. The Authority wallet is responsible for
                    approving or rejecting participant role applications across the supply chain.
                </p>

                <div className="hr" />

                <div className="kv">
                    <div>Authority PDA</div>
                    <div>{authority.pda.toBase58()}</div>

                    <div>Authority Wallet</div>
                    <div>
                        {authority.loading
                            ? "Loading..."
                            : authorityNotInitialized
                                ? "Not initialized"
                                : authority.authorityPubkey
                                    ? authority.authorityPubkey.toBase58()
                                    : "---"}
                    </div>

                    <div>You are Authority</div>
                    <div>
                        {authorityNotInitialized
                            ? "---"
                            : authority.loading
                                ? "Loading..."
                                : authority.isAuthority
                                    ? <span className="status-badge approved"><CheckCircle2 size={11} /> Yes</span>
                                    : <span className="status-badge rejected"><XCircle size={11} /> No</span>}
                    </div>
                </div>

                {authority.error && (
                    <div className="hint-box" style={{ marginTop: 14 }}>
                        <Info size={14} />
                        <span><strong>Status:</strong> {authorityNotInitialized ? "Authority PDA has not been initialized yet." : authority.error}</span>
                    </div>
                )}

                {authorityNotInitialized && (
                    <div style={{ marginTop: 14 }}>
                        <button className="green-btn" disabled={busy || !program} onClick={initializeAuthority}>
                            <Zap size={14} />
                            Initialize Authority
                        </button>
                        <div className="hint-box">
                            <Info size={14} />
                            <span>This should be done <strong>once per program deployment</strong>. The wallet that signs this transaction becomes the permanent Authority.</span>
                        </div>
                    </div>
                )}

                <div style={{ marginTop: 14 }}>
                    <button
                        className="green-btn"
                        disabled={busy || authority.loading}
                        onClick={authority.refresh}
                    >
                        <RefreshCw size={14} />
                        Refresh Authority
                    </button>
                </div>
            </div>

            {/* Approve / Reject Card */}
            <div className="card">
                <h2 className="section-heading">Participant Approval</h2>
                <p className="section-sub">
                    Paste a participant's wallet address to approve or reject their role application.
                    The address must belong to a wallet that has already submitted a role application.
                </p>

                <div className="hr" />

                <div className="label">Wallet Address</div>
                <input
                    className="app-input"
                    value={walletStr}
                    onChange={(e) => setWalletStr(e.target.value)}
                    placeholder="Participant wallet address (Base58)"
                />

                <div className="kv" style={{ marginTop: 10 }}>
                    <div>Derived PDA</div>
                    <div>{participantPda ? participantPda.toBase58() : "---"}</div>
                </div>

                <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
                    <button
                        className="green-btn"
                        disabled={
                            busy ||
                            !program ||
                            authorityNotInitialized ||
                            !authority.isAuthority ||
                            !parsedWallet ||
                            !participantPda
                        }
                        onClick={() => approveParticipant(true)}
                    >
                        <UserCheck size={14} />
                        Approve
                    </button>

                    <button
                        className="roleBtn"
                        style={{ width: "auto", textAlign: "center" }}
                        disabled={
                            busy ||
                            !program ||
                            authorityNotInitialized ||
                            !authority.isAuthority ||
                            !parsedWallet ||
                            !participantPda
                        }
                        onClick={() => approveParticipant(false)}
                    >
                        <UserX size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} />
                        Reject
                    </button>
                </div>

                {!authorityNotInitialized && !authority.isAuthority && (
                    <div className="hint-box">
                        <Info size={14} />
                        <span>Connect the wallet that initialized the Authority to approve or reject participants.</span>
                    </div>
                )}
            </div>
        </div>
    );
}