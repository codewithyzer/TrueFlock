import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useWallet } from "@solana/wallet-adapter-react";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import { useProgram } from "./solana/useProgram";
import { useParticipant } from "./solana/useParticipant";
import { useState } from "react";
import { AdminPanel } from "./components/AdminPanel";

export default function App() {
  const { publicKey } = useWallet();
  const program = useProgram();
  const [loading, setLoading] = useState(false);
  const participant = useParticipant();

  async function applyRole(role: "supplier" | "certifier" | "manufacturer") {
    if (!program || !publicKey) return;

    try {
      setLoading(true);

      const [participantPda] = PublicKey.findProgramAddressSync(
        [Buffer.from("participant"), publicKey.toBuffer()],
        program.programId
      );

      const roleArg =
        role === "supplier"
          ? { supplier: {} }
          : role === "certifier"
            ? { certifier: {} }
            : { manufacturer: {} };

      const tx = await program.methods
        .applyRole(roleArg)
        .accounts({
          applicant: publicKey,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      alert(`Applied as ${role}. Tx: ${tx}\nParticipant PDA: ${participantPda.toBase58()}`);
      await participant.refresh();
    } catch (err) {
      console.error(err);
      alert("Error applying role. Check console for details.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <div className="topbar">
        <div className="brand">
          <div className="logo" />
          <div>
            <div className="h1">TrueFlock</div>
            <div className="sub">Permissioned halal poultry feed verification on Solana (Devnet)</div>
          </div>
        </div>
        <WalletMultiButton />
      </div>

      <div className="grid">
        <div className="card">
          <h3>Overview</h3>
          <p className="p">
            TrueFlock records role applications, ingredient submissions, and certification actions on-chain.
            This prototype demonstrates traceability and immutability using Solana + Anchor.
          </p>

          <div className="hr" />

          <h3>Wallet Status</h3>
          <span className="badge">
            <span className={`dot ${publicKey ? "ok" : "off"}`} />
            {publicKey ? "Connected" : "Not connected"}
          </span>

          <div className="kv">
            <div>Network</div>
            <div>Devnet</div>
            <div>Wallet</div>
            <div>{publicKey ? publicKey.toBase58() : "—"}</div>
          </div>

          <div className="hr" />

          <h3>Role & Approval</h3>

          {participant.error && <p className="p">Error: {participant.error}</p>}

          <div className="kv">
            <div>Participant PDA</div>
            <div>{participant.pda ? participant.pda.toBase58() : "—"}</div>

            <div>Registered</div>
            <div>{participant.exists ? "Yes" : "No"}</div>

            <div>Role</div>
            <div>{participant.exists ? participant.role : "—"}</div>

            <div>Approval</div>
            <div>{participant.exists ? participant.approval : "—"}</div>
          </div>

          <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="roleBtn" style={{ textAlign: "center" }} disabled={!publicKey || participant.loading} onClick={participant.refresh}>
              Refresh Status
            </button>
          </div>

          <div className="footer">
            Tip: For demo, apply a role first → wait for Authority approval → perform role actions.
          </div>
        </div>

        <div className="card">
          <h3>Apply for a Role</h3>
          <p className="p">
            Choose what you want to be in the supply chain. Applications start as <b>Pending</b> until approved by the Authority.
          </p>

          <div className="actions">
            <button className="roleBtn" disabled={!publicKey || loading} onClick={() => applyRole("supplier")}>
              <div className="roleTitle">Supplier</div>
              <div className="roleDesc">Submit ingredient records for verification.</div>
            </button>

            <button className="roleBtn" disabled={!publicKey || loading} onClick={() => applyRole("manufacturer")}>
              <div className="roleTitle">Manufacturer</div>
              <div className="roleDesc">Create feed batches from verified ingredients.</div>
            </button>

            <button className="roleBtn" disabled={!publicKey || loading} onClick={() => applyRole("certifier")}>
              <div className="roleTitle">Certifier</div>
              <div className="roleDesc">Approve or reject ingredient halal status.</div>
            </button>
          </div>

          {!publicKey && <div className="small" style={{ marginTop: 10 }}>Connect your wallet to apply.</div>}
          {loading && <div className="small" style={{ marginTop: 10 }}>Sending transaction…</div>}
        </div>
      </div>
      <AdminPanel />
    </div>
  );
}