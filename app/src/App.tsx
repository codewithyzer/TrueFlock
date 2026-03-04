import { useMemo, useState } from "react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useWallet } from "@solana/wallet-adapter-react";
import { PublicKey, SystemProgram } from "@solana/web3.js";

import { useProgram } from "./solana/useProgram";
import { useParticipant } from "./solana/useParticipant";

import { AdminPanel } from "./components/AdminPanel";
import { SupplierPanel } from "./components/SupplierPanel";

type PanelKey = "overview" | "apply" | "admin" | "supplier" | "manufacturer" | "certifier" | "trace";

function PanelTabs({
  active,
  setActive,
  disabled,
}: {
  active: PanelKey;
  setActive: (k: PanelKey) => void;
  disabled: boolean;
}) {
  const tabs: { key: PanelKey; label: string }[] = [
    { key: "overview", label: "Overview" },
    { key: "apply", label: "Apply Role" },
    { key: "supplier", label: "Supplier" },
    { key: "manufacturer", label: "Manufacturer" },
    { key: "certifier", label: "Certifier" },
    { key: "trace", label: "Trace" },
    { key: "admin", label: "Admin" },
  ];

  return (
    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
      {tabs.map((t) => (
        <button
          key={t.key}
          className="roleBtn"
          style={{
            padding: "10px 14px",
            opacity: disabled ? 0.6 : 1,
            border: active === t.key ? "1px solid rgba(255,255,255,.28)" : undefined,
            background: active === t.key ? "rgba(255,255,255,.06)" : undefined,
          }}
          disabled={disabled}
          onClick={() => setActive(t.key)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

function ManufacturerPanel() {
  return (
    <div className="card">
      <h3>Manufacturer Panel</h3>
      <p className="p">Coming next: Create Batch + attach verified ingredients + list batches.</p>
    </div>
  );
}

function CertifierPanel() {
  return (
    <div className="card">
      <h3>Certifier Panel</h3>
      <p className="p">Coming next: Verify Ingredient + Issue Certificate + pending queues.</p>
    </div>
  );
}

function TracePanel() {
  return (
    <div className="card">
      <h3>Trace Explorer</h3>
      <p className="p">Coming next: search by batch/certificate and show on-chain provenance.</p>
    </div>
  );
}

export default function App() {
  const { publicKey } = useWallet();
  const program = useProgram();

  const participant = useParticipant();
  const [loading, setLoading] = useState(false);

  const [activePanel, setActivePanel] = useState<PanelKey>("overview");

  const roleGate = useMemo(() => {
    const role = participant.exists ? participant.role : null;
    const approval = participant.exists ? participant.approval : null;

    return {
      isApproved: approval === "Approved",
      isSupplier: role === "Supplier" && approval === "Approved",
      isManufacturer: role === "Manufacturer" && approval === "Approved",
      isCertifier: role === "Certifier" && approval === "Approved",
    };
  }, [participant.exists, participant.role, participant.approval]);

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
      setActivePanel("overview");
    } catch (err) {
      console.error(err);
      alert("Error applying role. Check console for details.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      {/* Topbar */}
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

      {/* Tabs */}
      <PanelTabs active={activePanel} setActive={setActivePanel} disabled={false} />

      {/* Panels */}
      {activePanel === "overview" && (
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
              <button
                className="roleBtn"
                style={{ textAlign: "center" }}
                disabled={!publicKey || participant.loading}
                onClick={participant.refresh}
              >
                Refresh Status
              </button>

              <button
                className="roleBtn"
                style={{ textAlign: "center" }}
                disabled={!roleGate.isSupplier}
                onClick={() => setActivePanel("supplier")}
              >
                Go to Supplier
              </button>

              <button
                className="roleBtn"
                style={{ textAlign: "center" }}
                disabled={!roleGate.isManufacturer}
                onClick={() => setActivePanel("manufacturer")}
              >
                Go to Manufacturer
              </button>

              <button
                className="roleBtn"
                style={{ textAlign: "center" }}
                disabled={!roleGate.isCertifier}
                onClick={() => setActivePanel("certifier")}
              >
                Go to Certifier
              </button>

              <button
                className="roleBtn"
                style={{ textAlign: "center" }}
                onClick={() => setActivePanel("trace")}
              >
                Trace Explorer
              </button>

              <button
                className="roleBtn"
                style={{ textAlign: "center" }}
                onClick={() => setActivePanel("admin")}
              >
                Admin
              </button>
            </div>

            <div className="footer">
              Tip: For demo, apply a role first → wait for Authority approval → perform role actions.
            </div>
          </div>

          <div className="card">
            <h3>Quick Actions</h3>
            <p className="p">
              Use the tabs above to switch panels. If your role is not approved yet, role panels will remain disabled.
            </p>

            <div className="hr" />

            <div className="kv">
              <div>Program</div>
              <div>{program ? program.programId.toBase58() : "—"}</div>

              <div>Approved</div>
              <div>{roleGate.isApproved ? "Yes ✅" : "No"}</div>
            </div>

            {!publicKey && <div className="small" style={{ marginTop: 10 }}>Connect your wallet to continue.</div>}
          </div>
        </div>
      )}

      {activePanel === "apply" && (
        <div className="grid">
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

          <div className="card">
            <h3>Current Status</h3>
            {participant.error && <p className="p">Error: {participant.error}</p>}
            <div className="kv">
              <div>Registered</div>
              <div>{participant.exists ? "Yes" : "No"}</div>

              <div>Role</div>
              <div>{participant.exists ? participant.role : "—"}</div>

              <div>Approval</div>
              <div>{participant.exists ? participant.approval : "—"}</div>
            </div>

            <div style={{ marginTop: 12 }}>
              <button className="roleBtn" disabled={!publicKey || participant.loading} onClick={participant.refresh}>
                Refresh Status
              </button>
            </div>
          </div>
        </div>
      )}

      {activePanel === "admin" && <AdminPanel />}

      {activePanel === "supplier" && (
        <div style={{ opacity: roleGate.isSupplier ? 1 : 0.6 }}>
          {!roleGate.isSupplier && (
            <div className="card">
              <h3>Supplier Panel</h3>
              <p className="p">
                You must be an <b>Approved Supplier</b> to access this panel.
              </p>
              <button className="roleBtn" disabled={!publicKey} onClick={() => setActivePanel("apply")}>
                Apply / Check Status
              </button>
            </div>
          )}
          {roleGate.isSupplier && <SupplierPanel />}
        </div>
      )}

      {activePanel === "manufacturer" && (
        <div style={{ opacity: roleGate.isManufacturer ? 1 : 0.6 }}>
          {!roleGate.isManufacturer && (
            <div className="card">
              <h3>Manufacturer Panel</h3>
              <p className="p">
                You must be an <b>Approved Manufacturer</b> to access this panel.
              </p>
              <button className="roleBtn" disabled={!publicKey} onClick={() => setActivePanel("apply")}>
                Apply / Check Status
              </button>
            </div>
          )}
          {roleGate.isManufacturer && <ManufacturerPanel />}
        </div>
      )}

      {activePanel === "certifier" && (
        <div style={{ opacity: roleGate.isCertifier ? 1 : 0.6 }}>
          {!roleGate.isCertifier && (
            <div className="card">
              <h3>Certifier Panel</h3>
              <p className="p">
                You must be an <b>Approved Certifier</b> to access this panel.
              </p>
              <button className="roleBtn" disabled={!publicKey} onClick={() => setActivePanel("apply")}>
                Apply / Check Status
              </button>
            </div>
          )}
          {roleGate.isCertifier && <CertifierPanel />}
        </div>
      )}

      {activePanel === "trace" && <TracePanel />}

      {/* Small footer */}
      <div className="footer" style={{ marginTop: 16 }}>
        Panel system is currently single-page (no routing). We can move each panel to its own URL later once all features are complete.
      </div>
    </div>
  );
}