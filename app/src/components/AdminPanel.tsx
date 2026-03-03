import { useMemo, useState } from "react";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import { useProgram } from "../solana/useProgram";
import { useAuthority } from "../solana/useAuthority";

export function AdminPanel() {
    const program = useProgram();
    const authority = useAuthority();

    const [walletStr, setWalletStr] = useState("");
    const [busy, setBusy] = useState(false);

    const authorityNotInitialized = useMemo(() => {
        // Anchor fetch throws "Account does not exist..." when PDA not created yet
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

            alert(`✅ Authority initialized!\nTx: ${tx}`);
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

            alert(`${approved ? "✅ Approved" : "❌ Rejected"} participant.\nTx: ${tx}`);
        } catch (e: any) {
            console.error(e);
            alert(e?.message ?? "Failed to update participant");
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="card" style={{ marginTop: 16 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <h3 style={{ margin: 0 }}>Authority Admin</h3>

                <button
                    className="roleBtn"
                    style={{ textAlign: "center" }}
                    disabled={busy || authority.loading}
                    onClick={authority.refresh}
                >
                    Refresh
                </button>
            </div>

            <div className="small" style={{ marginTop: 6 }}>
                Use this panel to initialize the Authority PDA and approve/reject participants.
            </div>

            <div className="hr" />

            {/* Authority state */}
            <div className="kv">
                <div>Authority PDA</div>
                <div style={{ wordBreak: "break-all" }}>{authority.pda.toBase58()}</div>

                <div>Authority Wallet</div>
                <div style={{ wordBreak: "break-all" }}>
                    {authority.loading
                        ? "Loading…"
                        : authorityNotInitialized
                            ? "Not initialized"
                            : authority.authorityPubkey
                                ? authority.authorityPubkey.toBase58()
                                : "—"}
                </div>

                <div>You are Authority</div>
                <div>
                    {authorityNotInitialized
                        ? "—"
                        : authority.loading
                            ? "Loading…"
                            : authority.isAuthority
                                ? "Yes ✅"
                                : "No"}
                </div>
            </div>

            {/* Show error message but keep it non-blocking */}
            {authority.error && (
                <p className="p" style={{ marginTop: 10 }}>
                    <b>Status:</b> {authorityNotInitialized ? "Authority not initialized yet." : authority.error}
                </p>
            )}

            {/* Initialize Authority CTA */}
            {authorityNotInitialized && (
                <div style={{ marginTop: 12 }}>
                    <button className="roleBtn" disabled={busy || !program} onClick={initializeAuthority}>
                        Initialize Authority
                    </button>
                    <div className="small" style={{ marginTop: 6 }}>
                        This should be done once per program deployment. The wallet that signs becomes the Authority.
                    </div>
                </div>
            )}

            <div className="hr" style={{ marginTop: 16 }} />

            {/* Approve / reject section */}
            <p className="p" style={{ marginBottom: 10 }}>
                Paste a participant wallet address (the user who clicked “Apply Role”), then approve/reject.
            </p>

            <input
                value={walletStr}
                onChange={(e) => setWalletStr(e.target.value)}
                placeholder="Participant wallet address (Base58)"
                style={{
                    width: "100%",
                    padding: "12px 12px",
                    borderRadius: 14,
                    border: "1px solid rgba(255,255,255,.12)",
                    background: "rgba(255,255,255,.04)",
                    color: "rgba(255,255,255,.92)",
                    outline: "none",
                }}
            />

            <div className="small" style={{ marginTop: 8 }}>
                Derived Participant PDA: {participantPda ? participantPda.toBase58() : "—"}
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
                <button
                    className="roleBtn"
                    style={{ textAlign: "center" }}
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
                    Approve ✅
                </button>

                <button
                    className="roleBtn"
                    style={{ textAlign: "center" }}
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
                    Reject ❌
                </button>
            </div>

            {!authorityNotInitialized && !authority.isAuthority && (
                <div className="small" style={{ marginTop: 10 }}>
                    Tip: Connect the wallet that initialized Authority to approve participants.
                </div>
            )}
        </div>
    );
}