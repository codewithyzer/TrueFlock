import { useEffect, useLayoutEffect, useMemo, useRef, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useWallet } from "@solana/wallet-adapter-react";
import { SystemProgram } from "@solana/web3.js";
import {
  LayoutDashboard,
  UserPlus,
  Wheat,
  Factory,
  BadgeCheck,
  ScanSearch,
  ShieldCheck,
  Truck,
  Wallet,
  RefreshCw,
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
import { useParticipantProfile } from "./solana/useParticipantProfile";
import { timeRpc, formatDuration } from "./solana/txTiming";
import { parseTxError } from "./solana/txErrors";
import { useToast } from "./components/Toast";
import { CopyAddress } from "./components/CopyAddress";

import chickenLogo from "./assets/Chicken.png";
import { AdminPanel } from "./components/AdminPanel";
import { SupplierPanel } from "./components/SupplierPanel";
import { CertifierPanel } from "./components/CertifierPanel";
import { ManufacturerPanel } from "./components/ManufacturerPanel";
import { TracePanel } from "./components/TracePanel";
import { DistributorPanel } from "./components/DistributorPanel";

type PanelKey = "overview" | "apply" | "admin" | "supplier" | "manufacturer" | "certifier" | "distributor" | "trace";

function PanelTabs({
  active,
  setActive,
  disabled,
  roleGate,
}: {
  active: PanelKey;
  setActive: (k: PanelKey) => void;
  disabled: boolean;
  roleGate: any;
}) {
  const allTabs: { key: PanelKey; label: string; icon: React.ReactNode }[] = [
    { key: "overview", label: "Overview", icon: <LayoutDashboard size={14} /> },
    { key: "apply", label: "Apply Role", icon: <UserPlus size={14} /> },
    { key: "supplier", label: "Supplier", icon: <Wheat size={14} /> },
    { key: "manufacturer", label: "Manufacturer", icon: <Factory size={14} /> },
    { key: "certifier", label: "Certifier", icon: <BadgeCheck size={14} /> },
    { key: "distributor", label: "Distributor", icon: <Truck size={14} /> },
    { key: "trace", label: "Trace", icon: <ScanSearch size={14} /> },
    { key: "admin", label: "Authority", icon: <ShieldCheck size={14} /> },
  ];

  const tabs = allTabs.filter(tab => {
    // Only hide Apply Role tab if user is already approved for any role
    if (tab.key === "apply") {
      return !roleGate.isApproved;
    }
    
    // Keep all other tabs visible (like before)
    return true;
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const sliderRef = useRef<HTMLDivElement>(null);

  const updateSlider = useCallback(() => {
    const btn = btnRefs.current.get(active);
    const slider = sliderRef.current;
    if (!btn || !slider) return;
    slider.style.transform = `translateX(${btn.offsetLeft}px)`;
    slider.style.width = `${btn.offsetWidth}px`;
  }, [active]);

  useLayoutEffect(() => {
    updateSlider();
  }, [updateSlider, tabs.length]);

  useEffect(() => {
    window.addEventListener("resize", updateSlider);
    return () => window.removeEventListener("resize", updateSlider);
  }, [updateSlider]);

  useEffect(() => {
    const btn = btnRefs.current.get(active);
    if (btn) btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
  }, [active]);

  return (
    <div className="panel-tabs" ref={containerRef}>
      <div className="tab-slider" ref={sliderRef} />
      {tabs.map((t) => (
        <button
          key={t.key}
          ref={(el) => { if (el) btnRefs.current.set(t.key, el); }}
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
  const { toast } = useToast();

  const participant = useParticipant();
  const profile = useParticipantProfile();
  const [loading, setLoading] = useState(false);
  const [orgName, setOrgName] = useState("");

  const [activePanel, setActivePanel] = useState<PanelKey>("overview");

  const initialBatchId = useMemo(() => {
    if (typeof window === 'undefined') return undefined;
    const params = new URLSearchParams(window.location.search);
    const traceId = params.get("trace");
    return traceId ? traceId : undefined;
  }, []);

  // Auto-switch to trace panel after delay when trace parameter is present
  useEffect(() => {
    if (initialBatchId) {
      const timer = setTimeout(() => {
        setActivePanel("trace");
      }, 300); // 300ms delay for faster feel
      return () => clearTimeout(timer);
    }
  }, [initialBatchId]);

  // Reset to overview when wallet disconnects (but keep trace panel accessible)
  useEffect(() => {
    if (!publicKey && activePanel !== "trace") {
      setActivePanel("overview");
    }
  }, [publicKey]);

  
  const roleGate = useMemo(() => {
    const role = participant.exists ? participant.role : null;
    const approval = participant.exists ? participant.approval : null;

    return {
      isApproved: approval === "Approved",
      isSupplier: role === "Supplier" && approval === "Approved",
      isManufacturer: role === "Manufacturer" && approval === "Approved",
      isCertifier: role === "Certifier" && approval === "Approved",
      isDistributor: role === "Distributor" && approval === "Approved",
    };
  }, [participant.exists, participant.role, participant.approval]);

  async function applyRole(role: "supplier" | "certifier" | "manufacturer" | "distributor") {
    if (!program || !publicKey) return;

    try {
      setLoading(true);

      const roleArg =
        role === "supplier"
          ? { supplier: {} }
          : role === "certifier"
            ? { certifier: {} }
            : role === "distributor"
              ? { distributor: {} }
              : { manufacturer: {} };

      const { tx, durationMs } = await timeRpc(
        program.methods
          .applyRole(roleArg)
          .accounts({
            applicant: publicKey,
            systemProgram: SystemProgram.programId,
          }),
        "confirmed",
        program.provider.connection
      );

      toast("success", `Applied as ${role}`, `Confirmed in ${formatDuration(durationMs)} • Tx: ${tx.slice(0, 16)}...`);
      await participant.refresh();

      // Set organization name if provided
      if (orgName.trim()) {
        // Wait for the participant account to be fully confirmed on-chain
        await new Promise((r) => setTimeout(r, 2000));

        let profileSaved = false;
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            const res = await profile.setProfile(orgName.trim());
            toast("success", "Profile saved", `Organization: ${orgName.trim()} • Confirmed in ${formatDuration(res.durationMs)}`);
            profileSaved = true;
            break;
          } catch (profileErr: any) {
            console.error(`Profile attempt ${attempt + 1} failed:`, profileErr);
            if (attempt < 2) await new Promise((r) => setTimeout(r, 2000));
          }
        }
        if (!profileSaved) {
          toast("info", "Profile not saved", "Role applied but organization name could not be saved. You can set it later in the Apply Role panel.");
        }
      }

      setOrgName("");
      setActivePanel("overview");
    } catch (err: any) {
      console.error(err);
      const fe = parseTxError(err, "Role application");
      toast(fe.kind, fe.title, fe.message);
      if (fe.alreadyProcessed || fe.timedOut) await participant.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-shell">
      {/* Background (matches landing page) */}
      <div className="app-bg-canvas" />
      <div className="app-grain" />

      {/* Nav */}
      <div className="app-nav">
        <div className="app-nav-inner">
          <Link to="/" className="app-brand">
            <div className="app-brand-logo"><img src={chickenLogo} alt="TF" /></div>
            TrueFlock
          </Link>
          <div className="app-nav-right">
            <WalletMultiButton />
          </div>
        </div>
      </div>

      <div className="container">
      {/* Tabs */}
      <PanelTabs active={activePanel} setActive={setActivePanel} disabled={false} roleGate={roleGate} />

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
                <div>{publicKey ? <CopyAddress address={publicKey.toBase58()} truncate={false} /> : <span className="status-badge not-set">Not Connected</span>}</div>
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
                <div>{participant.pda ? <CopyAddress address={participant.pda.toBase58()} /> : <span className="status-badge not-set">N/A</span>}</div>

                <div>Registered</div>
                <div>
                  {participant.exists
                    ? <span className="status-badge approved"><CheckCircle2 size={11} /> Yes</span>
                    : <span className="status-badge not-set"><XCircle size={11} /> Not Registered</span>}
                </div>

                <div>Assigned Role</div>
                <div>
                  {participant.exists
                    ? <span className="status-badge approved">{participant.role}</span>
                    : <span className="status-badge not-set">No Role Assigned</span>}
                </div>

                <div>Organization</div>
                <div>
                  {profile.organizationName
                    ? <span className="status-badge approved">{profile.organizationName}</span>
                    : <span className="status-badge not-set">Not Set</span>}
                </div>

                <div>Approval Status</div>
                <div>
                  {participant.exists ? (
                    <span className={`status-badge ${participant.approval === "Approved" ? "approved" : participant.approval === "Pending" ? "pending" : "rejected"}`}>
                      {participant.approval}
                    </span>
                  ) : <span className="status-badge not-set">N/A</span>}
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
                {!roleGate.isApproved && (
                  <button className="quick-nav-item" onClick={() => setActivePanel("apply")}>
                    <UserPlus size={18} />
                    <span>Apply Role</span>
                    <ArrowRight size={13} className="nav-arrow" />
                  </button>
                )}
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
                <div>{program ? <CopyAddress address={program.programId.toBase58()} /> : <span className="status-badge not-set">N/A</span>}</div>
                <div>Framework</div>
                <div>Anchor (Rust)</div>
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

            <div className="label" style={{ marginBottom: 6 }}>Organization Name</div>
            <input
              className="app-input"
              placeholder="e.g. FarmCo Feeds, PureFarm, HalalCert Agency"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              disabled={!publicKey || loading}
              style={{ marginBottom: 16 }}
            />

            {publicKey && !orgName.trim() && (
              <div className="hint-box" style={{ marginBottom: 14 }}>
                <Info size={14} />
                <span>Enter your <strong>organization name</strong> above before selecting a role.</span>
              </div>
            )}

            <div className="role-cards">
              <button className="role-apply-card" data-role="supplier" disabled={!publicKey || loading || !orgName.trim()} onClick={() => applyRole("supplier")}>
                <div className="role-apply-icon"><Wheat size={22} /></div>
                <div className="roleTitle">Supplier</div>
                <div className="roleDesc">Register raw feed ingredients on-chain with compositional data and origin details.</div>
              </button>

              <button className="role-apply-card" data-role="manufacturer" disabled={!publicKey || loading || !orgName.trim()} onClick={() => applyRole("manufacturer")}>
                <div className="role-apply-icon"><Factory size={22} /></div>
                <div className="roleTitle">Manufacturer</div>
                <div className="roleDesc">Create feed batches by combining verified halal ingredients into production records.</div>
              </button>

              <button className="role-apply-card" data-role="certifier" disabled={!publicKey || loading || !orgName.trim()} onClick={() => applyRole("certifier")}>
                <div className="role-apply-icon"><BadgeCheck size={22} /></div>
                <div className="roleTitle">Certifier</div>
                <div className="roleDesc">Audit and verify ingredient halal status, then issue on-chain certificates for batches.</div>
              </button>

              <button className="role-apply-card" data-role="distributor" disabled={!publicKey || loading || !orgName.trim()} onClick={() => applyRole("distributor")}>
                <div className="role-apply-icon"><Truck size={22} /></div>
                <div className="roleTitle">Distributor</div>
                <div className="roleDesc">Distribute certified halal feed batches to farms and markets with full on-chain traceability.</div>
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
              <div>
                {participant.exists
                  ? <span className="status-badge approved"><CheckCircle2 size={11} /> Yes</span>
                  : <span className="status-badge not-set"><XCircle size={11} /> Not Registered</span>}
              </div>

              <div>Assigned Role</div>
              <div>
                {participant.exists
                  ? <span className="status-badge approved">{participant.role}</span>
                  : <span className="status-badge not-set">No Role Assigned</span>}
              </div>

              <div>Approval</div>
              <div>
                {participant.exists ? (
                  <span className={`status-badge ${participant.approval === "Approved" ? "approved" : participant.approval === "Pending" ? "pending" : "rejected"}`}>
                    {participant.approval}
                  </span>
                ) : <span className="status-badge not-set">N/A</span>}
              </div>

              <div>Organization</div>
              <div>
                {profile.organizationName
                  ? <span className="status-badge approved">{profile.organizationName}</span>
                  : <span className="status-badge not-set">Not Set</span>}
              </div>
            </div>

            {participant.exists && (
              <div style={{ marginTop: 14 }}>
                <div className="label" style={{ marginBottom: 6 }}>Update Organization Name</div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <input
                    className="app-input"
                    placeholder={profile.organizationName ?? "Enter organization name"}
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    disabled={profile.saving}
                    style={{ flex: 1, minWidth: 160 }}
                  />
                  <button
                    className="green-btn"
                    disabled={!orgName.trim() || profile.saving}
                    onClick={async () => {
                      try {
                        const res = await profile.setProfile(orgName.trim());
                        toast("success", "Profile updated", `Organization: ${orgName.trim()} • Confirmed in ${formatDuration(res.durationMs)}`);
                        setOrgName("");
                      } catch (e: any) {
                        console.error(e);
                        const fe = parseTxError(e, "Profile save");
                        toast(fe.kind, fe.title, fe.message);
                        if (fe.alreadyProcessed || fe.timedOut) await profile.refresh();
                      }
                    }}
                  >
                    {profile.saving ? <><Loader2 size={14} className="spin" /> Saving...</> : "Save"}
                  </button>
                </div>
              </div>
            )}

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
                {!roleGate.isApproved && " Apply for the Supplier role and wait for Authority approval."}
              </p>
              {!roleGate.isApproved && (
                <div style={{ marginTop: 14 }}>
                  <button className="green-btn" disabled={!publicKey} onClick={() => setActivePanel("apply")}>
                    <UserPlus size={14} />
                    Apply for a Role
                  </button>
                </div>
              )}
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
                {!roleGate.isApproved && " Apply for the Manufacturer role and wait for Authority approval."}
              </p>
              {!roleGate.isApproved && (
                <div style={{ marginTop: 14 }}>
                  <button className="green-btn" disabled={!publicKey} onClick={() => setActivePanel("apply")}>
                    <UserPlus size={14} />
                    Apply for a Role
                  </button>
                </div>
              )}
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
                {!roleGate.isApproved && " Apply for the Certifier role and wait for Authority approval."}
              </p>
              {!roleGate.isApproved && (
                <div style={{ marginTop: 14 }}>
                  <button className="green-btn" disabled={!publicKey} onClick={() => setActivePanel("apply")}>
                    <UserPlus size={14} />
                    Apply for a Role
                  </button>
                </div>
              )}
            </div>
          )}
          {roleGate.isCertifier && <CertifierPanel />}
        </div>
      )}

      {/* ─── DISTRIBUTOR ─── */}
      {activePanel === "distributor" && (
        <div className="panel-fade-in" key="distributor" style={{ opacity: roleGate.isDistributor ? 1 : 0.6 }}>
          {!roleGate.isDistributor && (
            <div className="card">
              <h2 className="section-heading">Distributor Panel</h2>
              <p className="section-sub">
                Access restricted. You must be an Approved Distributor to interact with this panel.
                {!roleGate.isApproved && " Apply for the Distributor role and wait for Authority approval."}
              </p>
              {!roleGate.isApproved && (
                <div style={{ marginTop: 14 }}>
                  <button className="green-btn" disabled={!publicKey} onClick={() => setActivePanel("apply")}>
                    <UserPlus size={14} />
                    Apply for a Role
                  </button>
                </div>
              )}
            </div>
          )}
          {roleGate.isDistributor && <DistributorPanel />}
        </div>
      )}

      {/* ─── TRACE ─── */}
      {activePanel === "trace" && <div className="panel-fade-in" key="trace"><TracePanel initialBatchId={initialBatchId} /></div>}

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