import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import {
  ShieldCheck,
  Wheat,
  BadgeCheck,
  Factory,
  Truck,
  PackageOpen,
  QrCode,
  Link2,
  ScanSearch,
  Network,
  Wallet,
  Zap,
  Anchor,
  Code2,
  Server,
  Rocket,
  Bird,
} from "lucide-react";
import "../LandingPage.css";
import chickenLogo from ".././assets/Chicken.png";

export default function LandingPage() {
  const navigate = useNavigate();
  const revealRefs = useRef<HTMLDivElement[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) e.target.classList.add("active");
        });
      },
      { threshold: 0.1 }
    );
    revealRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  function addRevealRef(el: HTMLDivElement | null) {
    if (el && !revealRefs.current.includes(el)) {
      revealRefs.current.push(el);
    }
  }

  function goToApp() {
    navigate("/app");
  }

  return (
    <div className="landing-page">
      <div className="bg-canvas" />
      <div className="grain" />

      {/* ─── NAV ─── */}
      <nav>
        <div className="lp-container nav-inner">
          <a href="#" className="lp-brand">
            <div className="lp-app-brand-logo"><img src={chickenLogo} alt="TF" /></div>
            TrueFlock
          </a>
          <div className="nav-links">
            <a href="#how">How it Works</a>
            <a href="#features">Features</a>
            <a href="#technology">Technology</a>
            <a href="#use-cases">Use Cases</a>
            <a href="#faq">FAQ</a>
            <WalletMultiButton />
          </div>
        </div>
      </nav>

      {/* ─── HERO ─── */}
      <div className="lp-container">
        <div className="hero-section">
          <div className="reveal" ref={addRevealRef}>
            <div className="lp-badge">
              <ShieldCheck size={13} />
              Early Access · Built on Solana
            </div>
            <h1>
              We're Building the Trust Layer for{" "}
              <span>Halal Feed Supply Chains</span>
            </h1>
            <p>
              TrueFlock is an early-stage platform that records poultry feed
              ingredient verification and halal certification directly on the
              Solana blockchain — making supply chain transparency verifiable,
              not just claimed.
            </p>
            <div className="cta-row">
              <button className="primary-btn" onClick={goToApp}>
                Try the Demo
              </button>
              <button className="secondary-btn">Read the Docs →</button>
            </div>
            <div className="trust-row">
              <div className="trust-dot" />
              <span>
                Running on <strong>Solana Devnet</strong>
              </span>
              <div className="trust-dot" />
              <span>
                Built with <strong>Anchor Framework</strong>
              </span>
              <div className="trust-dot" />
              <span>Research-backed · Open Source</span>
            </div>
          </div>

          <div className="hero-card reveal" ref={addRevealRef}>
            <div className="hero-card-title">
              Demo Trace · Prototype Batch #TF-2024-0431
            </div>
            <div className="trace-steps">
              <div className="trace-item">
                <div className="trace-icon">
                  <Wheat size={18} />
                </div>
                <div>
                  <div className="trace-label">Corn Gluten Meal</div>
                  <div className="trace-sub">
                    Supplier: AgriCore Sdn Bhd · Lot #C-8812
                  </div>
                </div>
                <div className="trace-status status-verified">✓ Verified</div>
              </div>
              <div className="trace-item">
                <div className="trace-icon">
                  <BadgeCheck size={18} />
                </div>
                <div>
                  <div className="trace-label">JAKIM Halal Certification</div>
                  <div className="trace-sub">
                    Certifier: Islamic Dev. Dept. · Cert #H-991
                  </div>
                </div>
                <div className="trace-status status-verified">✓ On-Chain</div>
              </div>
              <div className="trace-item">
                <div className="trace-icon">
                  <Factory size={18} />
                </div>
                <div>
                  <div className="trace-label">Feed Batch Manufacture</div>
                  <div className="trace-sub">
                    Manufacturer: NutriFlox Mills · Batch #TF-0431
                  </div>
                </div>
                <div className="trace-status status-recorded">Recorded</div>
              </div>
              <div className="trace-item">
                <div className="trace-icon">
                  <Truck size={18} />
                </div>
                <div>
                  <div className="trace-label">Distribution to Farms</div>
                  <div className="trace-sub">
                    Simulated handoff · Prototype stage
                  </div>
                </div>
                <div className="trace-status status-pending">Simulated</div>
              </div>
            </div>
            <div className="hero-card-footer">
              <div className="lp-stat">
                <div className="stat-num">4</div>
                <div className="stat-label">Chain Events</div>
              </div>
              <div className="lp-stat">
                <div className="stat-num">100%</div>
                <div className="stat-label">Halal Compliant</div>
              </div>
              <div className="lp-stat">
                <div className="stat-num">&lt;1s</div>
                <div className="stat-label">Block Confirm</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── STATS BANNER ─── */}
      <div className="stats-banner">
        <div className="lp-container">
          <div className="stat-block reveal" ref={addRevealRef}>
            <span className="num">50+</span>
            <span className="lbl">Test Ingredients Recorded</span>
          </div>
          <div className="stat-block reveal" ref={addRevealRef}>
            <span className="num">12</span>
            <span className="lbl">Prototype Batches Created</span>
          </div>
          <div className="stat-block reveal" ref={addRevealRef}>
            <span className="num">3</span>
            <span className="lbl">Pilot Roles in Testing</span>
          </div>
          <div className="stat-block reveal" ref={addRevealRef}>
            <span className="num">v0.1</span>
            <span className="lbl">Current Build (Devnet)</span>
          </div>
        </div>
      </div>

      {/* ─── HOW IT WORKS ─── */}
      <section id="how">
        <div className="lp-container">
          <div className="section-title reveal" ref={addRevealRef}>
            <div className="section-label">Process</div>
            <h2>How TrueFlock Works</h2>
            <p>
              We've designed a four-step verification pipeline covering the
              entire halal feed supply chain. The core flow is implemented and
              functional on Solana Devnet today.
            </p>
          </div>
          <div className="workflow-grid reveal" ref={addRevealRef}>
            <div className="workflow-step">
              <div className="step-num">01</div>
              <div className="step-icon-wrap">
                <PackageOpen size={26} />
              </div>
              <h3>Suppliers Submit</h3>
              <p>
                Feed ingredient suppliers register raw materials on-chain with
                compositional data, origin country, and lot numbers. ✓
                Implemented in v0.1.
              </p>
            </div>
            <div className="workflow-step">
              <div className="step-num">02</div>
              <div className="step-icon-wrap">
                <BadgeCheck size={26} />
              </div>
              <h3>Certifiers Verify</h3>
              <p>
                Halal certification bodies audit ingredient submissions and
                record approvals directly onto the Solana ledger. ✓ Implemented
                in v0.1.
              </p>
            </div>
            <div className="workflow-step">
              <div className="step-num">03</div>
              <div className="step-icon-wrap">
                <Factory size={26} />
              </div>
              <h3>Manufacturers Batch</h3>
              <p>
                Manufacturers pull verified halal ingredients and commit batch
                composition records on-chain. ✓ Implemented in v0.1.
              </p>
            </div>
            <div className="workflow-step">
              <div className="step-num">04</div>
              <div className="step-icon-wrap">
                <QrCode size={26} />
              </div>
              <h3>Anyone Can Trace</h3>
              <p>
                Farmers, auditors, and consumers scan a batch QR code to view
                the complete provenance record. 🔧 Planned for v0.2.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── FEATURES ─── */}
      <section id="features">
        <div className="lp-container">
          <div className="section-title reveal" ref={addRevealRef}>
            <div className="section-label">Core Features</div>
            <h2>What We've Built — and Where We're Going</h2>
            <p>
              TrueFlock's core verification engine is live on Solana Devnet.
              These are the capabilities that form the foundation of our
              platform today.
            </p>
          </div>
          <div className="features-grid reveal" ref={addRevealRef}>
            <div className="feature-card large">
              <div>
                <div className="fi">
                  <Link2 size={24} />
                </div>
                <h3>Immutable On-Chain Records</h3>
                <p>
                  This is our core innovation: every ingredient submission,
                  certification decision, and batch creation is written
                  permanently to the Solana blockchain. Once recorded, it cannot
                  be altered or deleted — giving the halal supply chain an audit
                  trail that's trustworthy by design, not by a company's word.
                  This is fully functional in our current build.
                </p>
                <div className="feature-tags">
                  <span className="tag">Solana Program Accounts</span>
                  <span className="tag">Anchor Framework</span>
                  <span className="tag">PDA-based Storage</span>
                  <span className="tag">Cryptographic Proof</span>
                </div>
              </div>
              <div className="feature-visual">
                <div
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    letterSpacing: "1.5px",
                    color: "var(--muted)",
                    marginBottom: "16px",
                  }}
                >
                  SAMPLE LEDGER ENTRIES (DEVNET)
                </div>
                <div className="ledger-row">
                  <span className="ledger-hash">3xTf...9aKm</span>
                  <span className="ledger-ts">2 min ago</span>
                  <span className="ledger-badge">CERT</span>
                </div>
                <div className="ledger-row">
                  <span className="ledger-hash">7pQr...2nWs</span>
                  <span className="ledger-ts">14 min ago</span>
                  <span className="ledger-badge">BATCH</span>
                </div>
                <div className="ledger-row">
                  <span className="ledger-hash">1kLm...8vBx</span>
                  <span className="ledger-ts">1 hr ago</span>
                  <span className="ledger-badge">INGR</span>
                </div>
                <div className="ledger-row">
                  <span className="ledger-hash">9hJn...4cRp</span>
                  <span className="ledger-ts">3 hr ago</span>
                  <span className="ledger-badge">CERT</span>
                </div>
                <div className="ledger-row">
                  <span className="ledger-hash">5wEt...7yUo</span>
                  <span className="ledger-ts">5 hr ago</span>
                  <span className="ledger-badge">BATCH</span>
                </div>
              </div>
            </div>

            <div className="feature-card">
              <div className="fi">
                <ShieldCheck size={24} />
              </div>
              <h3>Halal Certification Tracking</h3>
              <p>
                Certification bodies can connect their digital signatures to
                on-chain verification records. Every halal status decision
                becomes traceable to a specific certifier, date, and certificate
                number — a meaningful step toward eliminating counterfeit
                certifications. We're actively seeking our first pilot
                certification partner.
              </p>
              <div className="feature-tags">
                <span className="tag">Digital Signatures</span>
                <span className="tag">Cert Expiry Alerts</span>
              </div>
            </div>

            <div className="feature-card">
              <div className="fi">
                <ScanSearch size={24} />
              </div>
              <h3>End-to-End Traceability</h3>
              <p>
                TrueFlock links supplier, certifier, and manufacturer records
                into a unified provenance graph. Our goal is for anyone — from a
                farmer to a government auditor — to follow a feed batch from
                ingredient origin to farm delivery. QR-based public tracing is
                on our near-term roadmap.
              </p>
              <div className="feature-tags">
                <span className="tag">QR Batch Scanning</span>
                <span className="tag">Full Provenance Graph</span>
              </div>
            </div>

            <div className="feature-card">
              <div className="fi">
                <Network size={24} />
              </div>
              <h3>Decentralized Verification</h3>
              <p>
                No single company — including us — controls or can alter the
                verification records. TrueFlock distributes trust across the
                Solana network, so regulators and auditors can independently
                validate data without relying on a private database or taking
                anyone's word for it.
              </p>
              <div className="feature-tags">
                <span className="tag">No Central Server</span>
                <span className="tag">Permissionless Reads</span>
              </div>
            </div>

            <div className="feature-card">
              <div className="fi">
                <Wallet size={24} />
              </div>
              <h3>Wallet-Based Identity</h3>
              <p>
                Every actor — supplier, certifier, manufacturer — authenticates
                using a Solana wallet. Role-based access is enforced at the
                smart contract level, not in an admin panel we control. This
                architecture means permissions are transparent, auditable, and
                not dependent on our infrastructure staying online.
              </p>
              <div className="feature-tags">
                <span className="tag">Phantom Wallet</span>
                <span className="tag">On-Chain Roles</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── TECHNOLOGY ─── */}
      <section id="technology" className="tech-section">
        <div className="lp-container">
          <div className="tech-grid reveal" ref={addRevealRef}>
            <div className="tech-text">
              <div className="section-label">Technology</div>
              <h2>Serious Tech, Seriously Early</h2>
              <p>
                We didn't cut corners on the foundation. TrueFlock is built on
                the same production-grade blockchain infrastructure used by
                major DeFi and Web3 applications — because the halal supply
                chain deserves infrastructure it can trust for the long haul.
                We're early, but the architecture scales.
              </p>
              <ul className="tech-list">
                <li>
                  <strong>Solana smart contracts</strong> are written using the
                  Anchor framework, providing type-safe instruction handling and
                  automatic account validation — reducing the surface area for
                  bugs in our core logic.
                </li>
                <li>
                  <strong>Program Derived Addresses (PDAs)</strong> create
                  deterministic on-chain accounts for each ingredient,
                  certification, and batch — enabling trustless lookups without
                  a central indexer.
                </li>
                <li>
                  <strong>React + @solana/web3.js</strong> powers the frontend,
                  connecting directly to on-chain data. No intermediary APIs we
                  control, no single point of failure.
                </li>
                <li>
                  <strong>Currently on Devnet</strong> with a clear path to
                  Mainnet once pilot testing with real supply chain stakeholders
                  is complete.
                </li>
              </ul>
            </div>
            <div className="tech-stack-visual">
              <div className="stack-item">
                <div className="stack-logo">
                  <Zap size={22} />
                </div>
                <div>
                  <div className="stack-name">Solana</div>
                  <div className="stack-desc">
                    Layer-1 blockchain · ~400ms finality
                  </div>
                </div>
                <span className="stack-badge">Core</span>
              </div>
              <div className="stack-item">
                <div className="stack-logo">
                  <Anchor size={22} />
                </div>
                <div>
                  <div className="stack-name">Anchor Framework</div>
                  <div className="stack-desc">
                    Rust-based Solana smart contracts
                  </div>
                </div>
                <span className="stack-badge">Core</span>
              </div>
              <div className="stack-item">
                <div className="stack-logo">
                  <Code2 size={22} />
                </div>
                <div>
                  <div className="stack-name">React + TypeScript</div>
                  <div className="stack-desc">
                    Frontend interface & dApp layer
                  </div>
                </div>
                <span className="stack-badge">Frontend</span>
              </div>
              <div className="stack-item">
                <div className="stack-logo">
                  <Wallet size={22} />
                </div>
                <div>
                  <div className="stack-name">Phantom Wallet</div>
                  <div className="stack-desc">
                    User authentication & signing
                  </div>
                </div>
                <span className="stack-badge">Auth</span>
              </div>
              <div className="stack-item">
                <div className="stack-logo">
                  <Server size={22} />
                </div>
                <div>
                  <div className="stack-name">Solana RPC Node</div>
                  <div className="stack-desc">Devnet now · Mainnet planned</div>
                </div>
                <span className="stack-badge">Infra</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── USE CASES ─── */}
      <section id="use-cases">
        <div className="lp-container">
          <div className="section-title reveal" ref={addRevealRef}>
            <div className="section-label">Use Cases</div>
            <h2>Who We're Building This For</h2>
            <p>
              We designed TrueFlock around three core stakeholders in the halal
              poultry feed ecosystem. If you're one of them, we'd love to talk.
            </p>
          </div>
          <div className="roles-grid reveal" ref={addRevealRef}>
            <div className="role-card">
              <div className="role-icon">
                <Factory size={24} />
              </div>
              <h3>Feed Manufacturers</h3>
              <p>
                You source from multiple suppliers and need confidence that
                every ingredient meets halal standards before it goes into a
                batch. TrueFlock gives your compliance process a verifiable,
                tamper-proof paper trail — one your customers and auditors can
                check themselves, without calling you.
              </p>
              <ul className="role-features">
                <li>On-chain batch certification records</li>
                <li>Supplier ingredient verification</li>
                <li>Audit-ready compliance history</li>
                <li>Reduce manual paperwork significantly</li>
              </ul>
            </div>
            <div className="role-card">
              <div className="role-icon">
                <BadgeCheck size={24} />
              </div>
              <h3>Halal Certification Bodies</h3>
              <p>
                Paper certificates get lost, forged, and misrepresented. We're
                building an alternative: digitally issue and anchor halal
                certifications on-chain, so any party can verify validity in
                real time without contacting your office. We're looking for our
                first institutional pilot partner.
              </p>
              <ul className="role-features">
                <li>On-chain certificate issuance</li>
                <li>Digital signature verification</li>
                <li>Real-time certificate validity checks</li>
                <li>Structural defense against certificate fraud</li>
              </ul>
            </div>
            <div className="role-card">
              <div className="role-icon">
                <Bird size={24} />
              </div>
              <h3>Poultry Farmers</h3>
              <p>
                You can't always verify what's in the feed bags you buy. With
                TrueFlock, a simple QR scan on a registered feed bag reveals the
                full ingredient and certification history — so you can buy with
                confidence and prove compliance to your own customers
                downstream.
              </p>
              <ul className="role-features">
                <li>QR-based batch tracing (roadmap)</li>
                <li>Feed compliance visibility</li>
                <li>Farm audit documentation support</li>
                <li>Differentiate with verified halal feed</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ─── FAQ ─── */}
      <section id="faq" style={{ paddingTop: 0 }}>
        <div className="lp-container">
          <div className="section-title reveal" ref={addRevealRef}>
            <div className="section-label">FAQ</div>
            <h2>Honest Answers</h2>
            <p>
              We're a startup. Here's what we can and can't do right now — and
              where we're headed.
            </p>
          </div>
          <div className="faq-grid reveal" ref={addRevealRef}>
            <div className="faq-item">
              <h4>Why Solana and not Ethereum?</h4>
              <p>
                Solana's ~400ms block finality and sub-$0.001 transaction fees
                make it practical for supply chain applications where many
                records are written daily. Ethereum's gas costs would make
                per-ingredient recording economically unviable for the small
                margins typical in feed manufacturing.
              </p>
            </div>
            <div className="faq-item">
              <h4>Is TrueFlock officially accepted by halal authorities?</h4>
              <p>
                Not yet — we're an early-stage platform actively seeking our
                first institutional pilot. TrueFlock records certifications
                issued by recognized bodies like JAKIM and MUIS. We do not issue
                halal certificates ourselves; that authority stays with the
                institutions.
              </p>
            </div>
            <div className="faq-item">
              <h4>Do I need a crypto wallet to use TrueFlock?</h4>
              <p>
                Writing to the blockchain requires a Solana wallet (e.g.
                Phantom). However, reading and verifying any record is
                permissionless — auditors and consumers can check any batch
                without a wallet or an account, which is by design.
              </p>
            </div>
            <div className="faq-item">
              <h4>How is sensitive business data protected?</h4>
              <p>
                We only store verification hashes and compliance status
                on-chain. Proprietary formulation details live off-chain with
                cryptographic references anchored to Solana — so you get
                provability without exposing trade secrets publicly.
              </p>
            </div>
            <div className="faq-item">
              <h4>Is TrueFlock production-ready?</h4>
              <p>
                Not yet. We're currently deployed on Solana Devnet and in early
                testing. Our smart contract architecture is solid, but we want
                to complete a real-world pilot before moving to Mainnet. If
                you're interested in being that pilot partner, reach out.
              </p>
            </div>
            <div className="faq-item">
              <h4>Is the code open source?</h4>
              <p>
                Yes. TrueFlock started as a Computer Engineering research
                project, and both the smart contract programs and the frontend
                are publicly available for community review. We believe open
                code is especially important for a trust-focused platform.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── CTA ─── */}
      <section className="cta-section">
        <div className="lp-container reveal" ref={addRevealRef}>
          <div
            className="lp-badge"
            style={{ margin: "auto auto 28px", display: "inline-flex" }}
          >
            <Rocket size={13} />
            Early Access · Devnet Demo Live
          </div>
          <h2>
            We're Just Getting Started —<br />
            <span>Come Build With Us</span>
          </h2>
          <p>
            TrueFlock is open source, early-stage, and actively looking for
            pilot partners, collaborators, and contributors who care about halal
            supply chain integrity.
          </p>
          <div className="cta-row-center">
            <button className="primary-btn" onClick={goToApp}>
              Try the Demo
            </button>
            <button className="outline-btn">Get in Touch →</button>
          </div>
        </div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer>
        <div className="lp-container">
          <div className="footer-top">
            <div className="footer-brand">
              <div className="lp-brand" style={{ textDecoration: "none" }}>
                <div className="lp-app-brand-logo"><img src={chickenLogo} alt="TF" /></div>
                TrueFlock
              </div>
              <p>
                A Decentralized Application working toward transparent,
                verifiable halal compliance in poultry feed supply chains. Born
                from Computer Engineering research, built in the open.
              </p>
            </div>
            <div>
              <h5>Platform</h5>
              <ul className="footer-links">
                <li>
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      goToApp();
                    }}
                  >
                    Try the Demo
                  </a>
                </li>
                <li>
                  <a href="#">Trace a Sample Batch</a>
                </li>
                <li>
                  <a href="#">Become a Pilot Partner</a>
                </li>
                <li>
                  <a href="#">Certifier Interest Form</a>
                </li>
              </ul>
            </div>
            <div>
              <h5>Developers</h5>
              <ul className="footer-links">
                <li>
                  <a href="#">Documentation</a>
                </li>
                <li>
                  <a href="#">Smart Contract</a>
                </li>
                <li>
                  <a href="#">GitHub</a>
                </li>
                <li>
                  <a href="#">API Reference</a>
                </li>
              </ul>
            </div>
            <div>
              <h5>Project</h5>
              <ul className="footer-links">
                <li>
                  <a href="#">About</a>
                </li>
                <li>
                  <a href="#">Research Paper</a>
                </li>
                <li>
                  <a href="#">Lead: Yzer De Boda</a>
                </li>
                <li>
                  <a href="#">Contact</a>
                </li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <span>
              © 2026 TrueFlock · Thesis Project · Computer
              Engineering
            </span>
            <div className="solana-badge">
              <div className="solana-dot" />
              Live on Solana Devnet
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
