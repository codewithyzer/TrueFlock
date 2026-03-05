import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useWallet } from "@solana/wallet-adapter-react";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import {
  LayoutDashboard,
  UserPlus,
  Wheat,
  Factory,
  BadgeCheck,
  ScanSearch,
  ShieldCheck,
  Wallet,
  RefreshCw,
  ArrowLeft,
  CircleDot,
  Lock,
  ArrowRight,
  Loader2,
  Info,
  Globe,
  CheckCircle2,
  XCircle,
} from "lucide-react";

import { useProgram } from "./solana/useProgram";
import { useParticipant } from "./solana/useParticipant";

import { AdminPanel } from "./components/AdminPanel";
import { SupplierPanel } from "./components/SupplierPanel";
import { CertifierPanel } from "./components/CertifierPanel";
import { ManufacturerPanel } from "./components/ManufacturerPanel";
import { TracePanel } from "./components/TracePanel";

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
  const tabs: { key: PanelKey; label: string; icon: React.ReactNode }[] = [
    { key: "overview", label: "Overview", icon: <LayoutDashboard size={14} /> },
    { key: "apply", label: "Apply Role", icon: <UserPlus size={14} /> },
    { key: "supplier", label: "Supplier", icon: <Wheat size={14} /> },
    { key: "manufacturer", label: "Manufacturer", icon: <Factory size={14} /> },
    { key: "certifier", label: "Certifier", icon: <BadgeCheck size={14} /> },
    { key: "trace", label: "Trace", icon: <ScanSearch size={14} /> },
    { key: "admin", label: "Admin", icon: <ShieldCheck size={14} /> },
  ];

  return (
    <div className="panel-tabs">
      {tabs.map((t) => (
        <button
          key={t.key}
          className={`tab-btn${active === t.key ? " active" : ""}`}
          disabled={disabled}
          onClick={() => setActive(t.key)}
        >
          {t.icon}
          {t.label}
        </button>
      ))}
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
    <div className="app-shell">
      {/* Nav */}
      <div className="app-nav">
        <div className="app-nav-inner">
          <div className="app-brand">
            <div className="app-brand-logo">TF</div>
            <div className="app-brand-text">
              <div className="app-brand-name">TrueFlock</div>
            </div>
          </div>
          <div className="app-nav-right">
            <Link to="/" className="back-to-home">
              <ArrowLeft size={13} />
              Home
            </Link>
            <WalletMultiButton />
          </div>
        </div>
      </div>

      <div className="container">
      {/* Tabs */}
      <PanelTabs active={activePanel} setActive={setActivePanel} disabled={false} />

      {/* ─── OVERVIEW ─── */}
      {activePanel === "overview" && (
        <div className="panel-fade-in grid" key="overview">
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Wallet Card */}
            <div className="card">
              <h1 className="page-title">Wallet Connection</h1>
              <p className="section-sub">
                Connect a Solana wallet to interact with the TrueFlock smart contract on Devnet.
                All transactions are signed locally and submitted directly to the blockchain.
              </p>

              <div className="hr" />

              <div className="status-row">
                <span className="badge">
                  <CircleDot size={12} className={publicKey ? "icon-ok" : "icon-off"} />
                  {publicKey ? "Wallet Connected" : "No Wallet Connected"}
                </span>
              </div>

              <div className="kv">
                <div>Network</div>
                <div>Solana Devnet</div>
                <div>Address</div>
                <div>{publicKey ? publicKey.toBase58() : "---"}</div>
              </div>

              {!publicKey && (
                <div className="hint-box">
                  <Info size={14} />
                  <span>Click <strong>Select Wallet</strong> in the top-right corner to connect your Phantom wallet and get started.</span>
                </div>
              )}
            </div>

            {/* Role & Approval Card */}
            <div className="card">
              <h2 className="section-heading">Role & Approval Status</h2>
              <p className="section-sub">
                Each wallet can hold one role in the supply chain. Roles are stored on-chain
                via Program Derived Addresses and require Authority approval before activation.
              </p>

              {participant.error && <p className="p" style={{ color: "var(--danger)", marginTop: 8 }}>Error: {participant.error}</p>}

              <div className="hr" />

              <div className="kv">
                <div>Participant PDA</div>
                <div>{participant.pda ? participant.pda.toBase58() : "---"}</div>

                <div>Registered</div>
                <div>{participant.exists ? "Yes" : "No"}</div>

                <div>Assigned Role</div>
                <div>{participant.exists ? participant.role : "---"}</div>

                <div>Approval Status</div>
                <div>
                  {participant.exists ? (
                    <span className={`status-badge ${participant.approval === "Approved" ? "approved" : participant.approval === "Pending" ? "pending" : "rejected"}`}>
                      {participant.approval}
                    </span>
                  ) : "---"}
                </div>
              </div>

              <div style={{ marginTop: 14 }}>
                <button
                  className="green-btn"
                  disabled={!publicKey || participant.loading}
                  onClick={participant.refresh}
                >
                  <RefreshCw size={14} />
                  Refresh Status
                </button>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Quick Navigation */}
            <div className="card">
              <h2 className="section-heading">Quick Navigation</h2>
              <p className="section-sub">
                Jump to any panel directly. Role-gated panels require an approved role to interact with on-chain instructions.
              </p>

              <div className="hr" />

              <div className="quick-nav-grid">
                <button className="quick-nav-item" onClick={() => setActivePanel("apply")}>
                  <UserPlus size={18} />
                  <span>Apply Role</span>
                  <ArrowRight size={13} className="nav-arrow" />
                </button>
                <button className="quick-nav-item" disabled={!roleGate.isSupplier} onClick={() => setActivePanel("supplier")}>
                  <Wheat size={18} />
                  <span>Supplier</span>
                  {!roleGate.isSupplier ? <Lock size={13} className="nav-arrow" /> : <ArrowRight size={13} className="nav-arrow" />}
                </button>
                <button className="quick-nav-item" disabled={!roleGate.isManufacturer} onClick={() => setActivePanel("manufacturer")}>
                  <Factory size={18} />
                  <span>Manufacturer</span>
                  {!roleGate.isManufacturer ? <Lock size={13} className="nav-arrow" /> : <ArrowRight size={13} className="nav-arrow" />}
                </button>
                <button className="quick-nav-item" disabled={!roleGate.isCertifier} onClick={() => setActivePanel("certifier")}>
                  <BadgeCheck size={18} />
                  <span>Certifier</span>
                  {!roleGate.isCertifier ? <Lock size={13} className="nav-arrow" /> : <ArrowRight size={13} className="nav-arrow" />}
                </button>
                <button className="quick-nav-item" onClick={() => setActivePanel("trace")}>
                  <ScanSearch size={18} />
                  <span>Trace Explorer</span>
                  <ArrowRight size={13} className="nav-arrow" />
                </button>
                <button className="quick-nav-item" onClick={() => setActivePanel("admin")}>
                  <ShieldCheck size={18} />
                  <span>Admin Panel</span>
                  <ArrowRight size={13} className="nav-arrow" />
                </button>
              </div>
            </div>

            {/* Program Info */}
            <div className="card">
              <h2 className="section-heading">Program Info</h2>

              <div className="kv">
                <div>Program ID</div>
                <div>{program ? program.programId.toBase58() : "---"}</div>
                <div>Framework</div>
                <div>Anchor (Rust)</div>
                <div>Approved</div>
                <div>
                  {roleGate.isApproved ? (
                    <span className="status-badge approved"><CheckCircle2 size={11} /> Yes</span>
                  ) : (
                    <span className="status-badge pending"><XCircle size={11} /> No</span>
                  )}
                </div>
              </div>

              <div className="hint-box" style={{ marginTop: 14 }}>
                <Globe size={14} />
                <span>Running on <strong>Solana Devnet</strong> — transactions are free and for testing purposes only.</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── APPLY ─── */}
      {activePanel === "apply" && (
        <div className="panel-fade-in grid" key="apply">
          <div className="card">
            <h1 className="page-title">Apply for a Supply Chain Role</h1>
            <p className="section-sub">
              Select your role in the halal feed supply chain. Your application is recorded on-chain
              and starts with a Pending status until the Authority wallet approves it.
            </p>

            <div className="hr" />

            <div className="role-cards">
              <button className="role-apply-card" disabled={!publicKey || loading} onClick={() => applyRole("supplier")}>
                <div className="role-apply-icon"><Wheat size={22} /></div>
                <div className="roleTitle">Supplier</div>
                <div className="roleDesc">Register raw feed ingredients on-chain with compositional data and origin details.</div>
              </button>

              <button className="role-apply-card" disabled={!publicKey || loading} onClick={() => applyRole("manufacturer")}>
                <div className="role-apply-icon"><Factory size={22} /></div>
                <div className="roleTitle">Manufacturer</div>
                <div className="roleDesc">Create feed batches by combining verified halal ingredients into production records.</div>
              </button>

              <button className="role-apply-card" disabled={!publicKey || loading} onClick={() => applyRole("certifier")}>
                <div className="role-apply-icon"><BadgeCheck size={22} /></div>
                <div className="roleTitle">Certifier</div>
                <div className="roleDesc">Audit and verify ingredient halal status, then issue on-chain certificates for batches.</div>
              </button>
            </div>

            {!publicKey && (
              <div className="hint-box" style={{ marginTop: 14 }}>
                <Wallet size={14} />
                <span>Connect your wallet first to submit a role application.</span>
              </div>
            )}
            {loading && (
              <div className="hint-box" style={{ marginTop: 14 }}>
                <Loader2 size={14} className="spin" />
                <span>Submitting transaction to Solana Devnet...</span>
              </div>
            )}
          </div>

          <div className="card">
            <h2 className="section-heading">Your Current Status</h2>
            {participant.error && <p className="p" style={{ color: "var(--danger)" }}>Error: {participant.error}</p>}
            <div className="kv">
              <div>Registered</div>
              <div>{participant.exists ? "Yes" : "No"}</div>

              <div>Assigned Role</div>
              <div>{participant.exists ? participant.role : "---"}</div>

              <div>Approval</div>
              <div>
                {participant.exists ? (
                  <span className={`status-badge ${participant.approval === "Approved" ? "approved" : participant.approval === "Pending" ? "pending" : "rejected"}`}>
                    {participant.approval}
                  </span>
                ) : "---"}
              </div>
            </div>

            <div style={{ marginTop: 14 }}>
              <button className="green-btn" disabled={!publicKey || participant.loading} onClick={participant.refresh}>
                <RefreshCw size={14} />
                Refresh Status
              </button>
            </div>

            <div className="hint-box" style={{ marginTop: 14 }}>
              <Info size={14} />
              <span>After applying, ask the Authority wallet to approve your role from the Admin panel.</span>
            </div>
          </div>
        </div>
      )}

      {/* ─── ADMIN ─── */}
      {activePanel === "admin" && <div className="panel-fade-in" key="admin"><AdminPanel /></div>}

      {/* ─── SUPPLIER ─── */}
      {activePanel === "supplier" && (
        <div className="panel-fade-in" key="supplier" style={{ opacity: roleGate.isSupplier ? 1 : 0.6 }}>
          {!roleGate.isSupplier && (
            <div className="card">
              <h2 className="section-heading">Supplier Panel</h2>
              <p className="section-sub">
                Access restricted. You must be an Approved Supplier to interact with this panel.
                Apply for the Supplier role and wait for Authority approval.
              </p>
              <div style={{ marginTop: 14 }}>
                <button className="green-btn" disabled={!publicKey} onClick={() => setActivePanel("apply")}>
                  <UserPlus size={14} />
                  Apply for a Role
                </button>
              </div>
            </div>
          )}
          {roleGate.isSupplier && <SupplierPanel />}
        </div>
      )}

      {/* ─── MANUFACTURER ─── */}
      {activePanel === "manufacturer" && (
        <div className="panel-fade-in" key="manufacturer" style={{ opacity: roleGate.isManufacturer ? 1 : 0.6 }}>
          {!roleGate.isManufacturer && (
            <div className="card">
              <h2 className="section-heading">Manufacturer Panel</h2>
              <p className="section-sub">
                Access restricted. You must be an Approved Manufacturer to interact with this panel.
                Apply for the Manufacturer role and wait for Authority approval.
              </p>
              <div style={{ marginTop: 14 }}>
                <button className="green-btn" disabled={!publicKey} onClick={() => setActivePanel("apply")}>
                  <UserPlus size={14} />
                  Apply for a Role
                </button>
              </div>
            </div>
          )}
          {roleGate.isManufacturer && <ManufacturerPanel />}
        </div>
      )}

      {/* ─── CERTIFIER ─── */}
      {activePanel === "certifier" && (
        <div className="panel-fade-in" key="certifier" style={{ opacity: roleGate.isCertifier ? 1 : 0.6 }}>
          {!roleGate.isCertifier && (
            <div className="card">
              <h2 className="section-heading">Certifier Panel</h2>
              <p className="section-sub">
                Access restricted. You must be an Approved Certifier to interact with this panel.
                Apply for the Certifier role and wait for Authority approval.
              </p>
              <div style={{ marginTop: 14 }}>
                <button className="green-btn" disabled={!publicKey} onClick={() => setActivePanel("apply")}>
                  <UserPlus size={14} />
                  Apply for a Role
                </button>
              </div>
            </div>
          )}
          {roleGate.isCertifier && <CertifierPanel />}
        </div>
      )}

      {/* ─── TRACE ─── */}
      {activePanel === "trace" && <div className="panel-fade-in" key="trace"><TracePanel /></div>}

      {/* Footer */}
      <div className="app-footer">
        <span>TrueFlock</span>
        <span className="footer-sep" />
        <span>Halal Feed Verification on Solana Devnet</span>
        <span className="footer-sep" />
        <span>Early-Stage Research Project</span>
      </div>
      </div>
    </div>
  );
}