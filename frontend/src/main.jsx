import React, {
  createContext, useCallback, useContext, useEffect, useState
} from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { AIProvider, AIPopup, AIPage, TopbarAIButton } from "./ai/AIAssistant";

/* ============================================================
   API LAYER
   ============================================================ */
const API = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api";

async function apiFetch(path, opts = {}) {
  const token = localStorage.getItem("to.access");
  const headers = { "Content-Type": "application/json", ...(opts.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, { ...opts, headers });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || JSON.stringify(data) || "Request failed");
  return data;
}

function list(payload) {
  if (Array.isArray(payload)) return payload;
  return payload?.results || [];
}

/* ============================================================
   CONTEXTS
   ============================================================ */
const ThemeCtx = createContext(null);
const AuthCtx  = createContext(null);
const ToastCtx = createContext(null);

/* ---- Theme ---- */
function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(
    () => localStorage.getItem("to.theme") || "dark"
  );
  const toggle = useCallback(() => {
    setTheme(prev => {
      const next = prev === "dark" ? "light" : "dark";
      localStorage.setItem("to.theme", next);
      document.documentElement.setAttribute("data-theme", next);
      return next;
    });
  }, []);
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);
  return (
    <ThemeCtx.Provider value={{ theme, toggle }}>
      {children}
    </ThemeCtx.Provider>
  );
}
function useTheme() { return useContext(ThemeCtx); }

/* ---- Toast ---- */
function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const add = useCallback((msg, type = "info") => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4500);
  }, []);
  const icons = { success: "✅", error: "❌", info: "ℹ️" };
  return (
    <ToastCtx.Provider value={add}>
      {children}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.type}`}>
            <span>{icons[t.type]}</span>
            <span>{t.msg}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
function useToast() { return useContext(ToastCtx); }

/* ============================================================
   HASH ROUTER — simple, no library
   ============================================================ */
function useRoute() {
  const parseHash = () => {
    const raw = window.location.hash.replace("#", "") || "/";
    const normalized = raw.startsWith("/") ? raw : `/${raw}`;
    const [pathPart, queryPart = ""] = normalized.split("?");
    return {
      route: pathPart || "/",
      query: new URLSearchParams(queryPart),
      fullHash: normalized,
    };
  };
  const [state, setState] = useState(parseHash);
  useEffect(() => {
    const handler = () => setState(parseHash());
    window.addEventListener("hashchange", handler);
    return () => window.removeEventListener("hashchange", handler);
  }, []);
  const navigate = useCallback((path) => {
    window.location.hash = path;
  }, []);
  return { route: state.route, query: state.query, fullHash: state.fullHash, navigate };
}

/* ============================================================
   ROOT APP
   ============================================================ */
function App() {
  const { route, query, fullHash, navigate } = useRoute();
  const [user, setUser]     = useState(null);
  const [booting, setBooting] = useState(true);

  /* restore session on page load */
  useEffect(() => {
    const token = localStorage.getItem("to.access");
    if (!token) { setBooting(false); return; }
    apiFetch("/auth/me/")
      .then(u => { setUser(u); setBooting(false); })
      .catch(() => {
        localStorage.removeItem("to.access");
        localStorage.removeItem("to.refresh");
        setBooting(false);
      });
  }, []);

  function handleLogin(tokenPayload) {
    localStorage.setItem("to.access", tokenPayload.access);
    localStorage.setItem("to.refresh", tokenPayload.refresh);
    apiFetch("/auth/me/").then(u => {
      setUser(u);
      navigate("/dashboard");
    });
  }

  function handleLogout() {
    localStorage.removeItem("to.access");
    localStorage.removeItem("to.refresh");
    setUser(null);
    navigate("/");
  }

  if (booting) {
    return (
      <div className="boot-screen">
        <div className="boot-logo">TransitOps</div>
        <div className="spin" />
      </div>
    );
  }

  /* ---- PUBLIC AREA ---- */
  if (!user) {
    const publicMap = {
      "/about":    <AboutPage />,
      "/services": <ServicesPage />,
      "/login":    <LoginPage onLogin={handleLogin} />,
    };
    const content = publicMap[route] || <HomePage navigate={navigate} />;
    if (route === "/login") return content;
    return <PublicLayout route={route}>{content}</PublicLayout>;
  }

  /* ---- AUTHENTICATED AREA ---- */
  return (
    <AuthCtx.Provider value={{ user, setUser }}>
      <AIProvider user={user} apiFetch={apiFetch} navigate={navigate}>
        <AppShell route={route} query={query} fullHash={fullHash} navigate={navigate} onLogout={handleLogout} />
      </AIProvider>
    </AuthCtx.Provider>
  );
}

/* ============================================================
   PUBLIC NAV LAYOUT
   ============================================================ */
function PublicLayout({ route, children }) {
  const { theme, toggle } = useTheme();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const links = [
    { path: "/",         label: "Home" },
    { path: "/about",    label: "About" },
    { path: "/services", label: "Pricing" },
  ];

  return (
    <>
      <nav className="public-nav">
        <a href="#/" className="logo-text">TransitOps</a>

        {/* desktop links — hidden on mobile via CSS */}
        <div className={`public-nav-links${mobileNavOpen ? " open" : ""}`}>
          {links.map(l => (
            <a
              key={l.path}
              href={`#${l.path}`}
              className={route === l.path ? "active" : ""}
              onClick={() => setMobileNavOpen(false)}
            >
              {l.label}
            </a>
          ))}
          <a href="#/login" className="btn btn-primary btn-sm"
             onClick={() => setMobileNavOpen(false)}>
            Sign In
          </a>
        </div>

        {/* right-side controls: ONE theme toggle + hamburger */}
        <div className="nav-controls">
          <button
            className="btn btn-ghost btn-icon"
            onClick={toggle}
            title="Toggle theme"
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
          <button
            className="nav-mobile-toggle"
            onClick={() => setMobileNavOpen(o => !o)}
            aria-label="Toggle navigation"
          >
            {mobileNavOpen ? "✕" : "☰"}
          </button>
        </div>
      </nav>

      <main>{children}</main>

      <footer className="pub-footer">
        <p>© 2026 TransitOps · Smart Transport Operations Platform</p>
      </footer>
    </>
  );
}

/* ============================================================
   HOME PAGE
   ============================================================ */
function HomePage({ navigate }) {
  const features = [
    { icon: "🚛", title: "Fleet Registry",     desc: "Track every vehicle — status, odometer, capacity, region — with full lifecycle control." },
    { icon: "👤", title: "Driver Compliance",  desc: "Manage licenses, safety scores, and suspensions. Expired drivers are blocked automatically." },
    { icon: "📋", title: "Smart Dispatch",     desc: "Real-time validation prevents double-booking, overloading, and non-compliant assignments." },
    { icon: "🔧", title: "Maintenance Tracking", desc: "Vehicles in-shop are instantly removed from dispatch options until the work is closed." },
    { icon: "💰", title: "Cost Analytics",     desc: "Auto-capture fuel, maintenance, and operational costs. Get ROI and efficiency metrics." },
    { icon: "📊", title: "Live Dashboard",     desc: "KPIs for utilization, active trips, drivers on duty, and compliance — all in one view." },
  ];

  return (
    <>
      {/* HERO */}
      <section className="hero">
        <div className="hero-badge">🚀 Smart SaaS for Transport Companies</div>
        <h1>Operate Your Fleet<br />Without the Chaos</h1>
        <p>
          TransitOps replaces spreadsheets, paper logs, and phone calls with one
          intelligent platform for dispatch, compliance, maintenance, and cost management.
        </p>
        <div className="hero-cta">
          <a href="#/login"    className="btn btn-primary"    style={{ fontSize: 16, padding: "13px 28px" }}>🚀 Get Started Free</a>
          <a href="#/services" className="btn btn-secondary"  style={{ fontSize: 16, padding: "13px 28px" }}>See Pricing</a>
        </div>
      </section>

      {/* FEATURES */}
      <section className="features-section">
        <div className="section-label">
          <div className="eyebrow">Platform Features</div>
          <h2>Everything to Run Your Fleet</h2>
          <p>One platform covering the entire cycle — registration, dispatch, maintenance, and finance.</p>
        </div>
        <div className="features-grid">
          {features.map(f => (
            <div key={f.title} className="feature-card">
              <div className="feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA BAND */}
      <section className="cta-section">
        <div className="section-label" style={{ marginBottom: 28 }}>
          <div className="eyebrow">Ready to Start?</div>
          <h2>Join 500+ Fleet Companies Already Using TransitOps</h2>
          <p>Set up in minutes. No credit card required for the free trial.</p>
        </div>
        <div className="hero-cta">
          <a href="#/login"    className="btn btn-primary"   style={{ fontSize: 16, padding: "13px 28px" }}>Start Free Trial</a>
          <a href="#/about"    className="btn btn-secondary" style={{ fontSize: 16, padding: "13px 28px" }}>Learn More</a>
        </div>
      </section>
    </>
  );
}

/* ============================================================
   ABOUT PAGE
   ============================================================ */
function AboutPage() {
  const team = [
    { name: "Priya Sharma",  role: "CEO & Co-founder",    emoji: "👩‍💼" },
    { name: "Arjun Mehta",   role: "CTO & Co-founder",    emoji: "👨‍💻" },
    { name: "Kavita Nair",   role: "Head of Product",     emoji: "🎯" },
    { name: "Rohit Das",     role: "Lead Engineer",       emoji: "⚙️" },
  ];
  return (
    <>
      <div className="page-hero">
        <div className="eyebrow" style={{ color: "var(--primary)", fontWeight: 700, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 12 }}>About Us</div>
        <h1>Built for Logistics, By People Who Know It</h1>
        <p>We started TransitOps after watching transport companies struggle with spreadsheet chaos.</p>
      </div>
      <div className="page-section">
        <div className="two-col" style={{ marginBottom: 64 }}>
          <div>
            <h2 style={{ fontSize: 28, fontWeight: 800, marginBottom: 16 }}>Our Mission</h2>
            <p style={{ color: "var(--text-muted)", lineHeight: 1.8, fontSize: 16, marginBottom: 16 }}>
              TransitOps gives every transport company — from 5 trucks to 5,000 — the same
              operational intelligence that previously only the largest enterprises could afford.
            </p>
            <p style={{ color: "var(--text-muted)", lineHeight: 1.8, fontSize: 16 }}>
              We believe the key to safe, profitable fleet operations is{" "}
              <strong style={{ color: "var(--text)" }}>rule-enforced workflows</strong> — where
              the software prevents wrong decisions before they happen.
            </p>
          </div>
          <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: 32 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 28 }}>
              {[["500+","Fleet Companies"], ["50K+","Trips Managed"], ["₹12Cr+","Cost Savings"], ["99.9%","Uptime"]].map(([v, l]) => (
                <div key={l}>
                  <div style={{ fontSize: 32, fontWeight: 900, color: "var(--primary)" }}>{v}</div>
                  <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 4 }}>{l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="section-label" style={{ marginBottom: 36 }}>
          <div className="eyebrow">Team</div>
          <h2>The People Behind TransitOps</h2>
        </div>
        <div className="features-grid">
          {team.map(t => (
            <div key={t.name} className="feature-card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>{t.emoji}</div>
              <h3>{t.name}</h3>
              <p>{t.role}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/* ============================================================
   SERVICES / PRICING PAGE
   ============================================================ */
function ServicesPage() {
  const plans = [
    {
      name: "Starter", price: "₹2,999", period: "/month",
      features: ["Up to 20 vehicles", "3 user accounts", "Trip dispatch & tracking", "Basic reports", "Email support"],
      featured: false,
    },
    {
      name: "Professional", price: "₹7,999", period: "/month",
      features: ["Up to 100 vehicles", "15 user accounts", "All 4 roles", "Full compliance suite", "Advanced analytics", "CSV exports", "Priority support"],
      featured: true,
    },
    {
      name: "Enterprise", price: "Custom", period: "",
      features: ["Unlimited vehicles", "Unlimited users", "Custom integrations", "Dedicated account manager", "SLA guarantee", "On-premise option"],
      featured: false,
    },
  ];
  const services = [
    { icon: "🎓", title: "Onboarding & Training",   desc: "Live training sessions + documentation to get your team running in 48 hours." },
    { icon: "🔗", title: "ERP Integration",         desc: "Connect TransitOps with your existing ERP or accounting software via API." },
    { icon: "📱", title: "Driver Mobile App",       desc: "Coming soon — drivers receive assignments and submit trip updates on the go." },
    { icon: "📞", title: "24/7 Support",            desc: "Round-the-clock support for Professional and Enterprise customers." },
  ];
  return (
    <>
      <div className="page-hero">
        <div className="eyebrow" style={{ color: "var(--primary)", fontWeight: 700, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 12 }}>
          Pricing & Services
        </div>
        <h1>Simple, Transparent Pricing</h1>
        <p>All plans include a 14-day free trial. No credit card required.</p>
      </div>
      <div className="page-section">
        <div className="pricing-grid">
          {plans.map(p => (
            <div key={p.name} className={`pricing-card${p.featured ? " featured" : ""}`}>
              {p.featured && (
                <div className="badge badge-green" style={{ marginBottom: 8, width: "fit-content" }}>
                  Most Popular
                </div>
              )}
              <div className="pricing-plan-name">{p.name}</div>
              <div className="pricing-price">{p.price}<span>{p.period}</span></div>
              <ul className="pricing-features">
                {p.features.map(f => <li key={f}>{f}</li>)}
              </ul>
              <a href="#/login" className={`btn ${p.featured ? "btn-primary" : "btn-secondary"}`}>
                {p.price === "Custom" ? "Contact Sales" : "Start Free Trial"}
              </a>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 80 }}>
          <div className="section-label" style={{ marginBottom: 40 }}>
            <div className="eyebrow">What We Offer</div>
            <h2>More Than Just Software</h2>
          </div>
          <div className="features-grid">
            {services.map(s => (
              <div key={s.title} className="feature-card">
                <div className="feature-icon">{s.icon}</div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

/* ============================================================
   LOGIN PAGE
   ============================================================ */
function LoginPage({ onLogin }) {
  const { theme, toggle } = useTheme();
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);

  async function submit(e) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const data = await apiFetch("/auth/token/", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      onLogin(data);
    } catch (err) {
      setError(err.message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      {/* top bar with ONE theme toggle + back link */}
      <div className="login-topbar">
        <button className="btn btn-ghost btn-icon" onClick={toggle} title="Toggle theme">
          {theme === "dark" ? "☀️" : "🌙"}
        </button>
        <a href="#/" className="btn btn-ghost btn-sm">← Back to Home</a>
      </div>

      <div className="login-card">
        <div className="login-card-header">
          <div className="login-logo">TransitOps</div>
          <h1>Welcome back</h1>
          <p>Sign in to your operations workspace</p>
        </div>
        <form onSubmit={submit} className="login-form">
          <div className="form-group">
            <label>Email address</label>
            <input
              type="email" value={email} required autoFocus
              placeholder="you@company.com"
              onChange={e => setEmail(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              type="password" value={password} required
              placeholder="••••••••"
              onChange={e => setPassword(e.target.value)}
            />
          </div>
          {error && (
            <div className="login-error">❌ {error}</div>
          )}
          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", justifyContent: "center" }}
            disabled={loading}
          >
            {loading ? <><span className="spin" style={{ width: 16, height: 16 }} /> Signing in…</> : "Sign In →"}
          </button>
        </form>
        <p className="login-footer-text">
          Don't have an account?{" "}
          <a href="#/services" style={{ color: "var(--primary)" }}>View pricing</a>
        </p>
      </div>
    </div>
  );
}

/* ============================================================
   APP SHELL — authenticated multi-page layout
   ============================================================ */
function AppShell({ route, query, fullHash, navigate, onLogout }) {
  const { user }        = useContext(AuthCtx);
  const { theme, toggle } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAdmin = Boolean(user?.is_superuser);
  const role = user?.role || (isAdmin ? "Admin" : "Member");

  /* nav items filtered by role */
  const allNavItems = [
    { path: "/dashboard",   icon: "📊", label: "Dashboard",        roles: null },
    { path: "/ai",          icon: "✨", label: "AI Assistant",     roles: ["Fleet Manager"] },
    { section: "Operations" },
    { path: "/fleet",       icon: "🚛", label: "Fleet",            roles: ["Fleet Manager"] },
    { path: "/drivers",     icon: "👤", label: "Drivers",          roles: ["Safety Officer", "Fleet Manager"] },
    { path: "/trips",       icon: "🗺️",  label: "Trips",            roles: null },
    { path: "/maintenance", icon: "🔧", label: "Maintenance",      roles: ["Fleet Manager"] },
    { section: "Finance" },
    { path: "/finance",     icon: "💰", label: "Fuel & Expenses",  roles: ["Financial Analyst", "Fleet Manager"] },
    { path: "/reports",     icon: "📈", label: "Reports",          roles: ["Financial Analyst", "Fleet Manager"] },
  ];

  /* null roles = visible to all; superuser (isAdmin) sees everything */
  const navItems = allNavItems.filter(item => {
    if (item.section) return true;
    if (item.roles === null) return true;           // all roles
    if (isAdmin) return true;                       // superuser / Admin
    return item.roles.includes(role);
  });

  const pageTitles = {
    "/dashboard":   "Dashboard",
    "/ai":          "AI Operations Assistant",
    "/fleet":       "Fleet Registry",
    "/drivers":     "Driver Management",
    "/trips":       "Trip Dispatch",
    "/maintenance": "Maintenance",
    "/finance":     "Fuel & Expenses",
    "/reports":     "Reports",
    "/profile":     "My Profile",
  };

  const closeSidebar = () => setSidebarOpen(false);
  const navTo = (path) => { navigate(path); closeSidebar(); };

  const initial = (user?.full_name || user?.email || "U")[0].toUpperCase();

  /* which page to render */
  function renderPage() {
    switch (route) {
      case "/ai":          return <AIPage theme={theme} />;
      case "/fleet":       return <FleetPage query={query} />;
      case "/drivers":     return <DriversPage query={query} />;
      case "/trips":       return <TripsPage query={query} />;
      case "/maintenance": return <MaintenancePage />;
      case "/finance":     return <FinancePage />;
      case "/reports":     return <ReportsPage />;
      case "/profile":     return <ProfilePage />;
      default:             return <DashboardPage />;
    }
  }

  return (
    <div className="app-shell">
      {/* ---- Sidebar overlay (mobile tap-outside-to-close) ---- */}
      {sidebarOpen && (
        <div className="sidebar-overlay open" onClick={closeSidebar} />
      )}

      {/* ---- Sidebar ---- */}
      <aside className={`sidebar${sidebarOpen ? " open" : ""}`}>
        <div className="sidebar-brand">
          <div className="logo">TransitOps</div>
          <div className="tagline">Smart Transport Platform</div>
        </div>

        <div className="sidebar-user">
          <div className="user-avatar">{initial}</div>
          <div className="sidebar-user-info">
            <div className="name">{user?.full_name || user?.email}</div>
            <div className="role">{role}</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item, i) => {
            if (item.section) {
              return <div key={`sec-${i}`} className="nav-section-title">{item.section}</div>;
            }
            return (
              <button
                key={item.path}
                className={`nav-item${route === item.path ? " active" : ""}`}
                onClick={() => navTo(item.path)}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <button
            className={`nav-item${route === "/profile" ? " active" : ""}`}
            onClick={() => navTo("/profile")}
          >
            <span className="nav-icon">👤</span>My Profile
          </button>
          <div className="separator" />
          {/* ONE theme toggle — in the sidebar */}
          <button className="nav-item" onClick={toggle}>
            <span className="nav-icon">{theme === "dark" ? "☀️" : "🌙"}</span>
            {theme === "dark" ? "Light Mode" : "Dark Mode"}
          </button>
          <button className="nav-item" style={{ color: "var(--danger)" }} onClick={onLogout}>
            <span className="nav-icon">🚪</span>Sign Out
          </button>
        </div>
      </aside>

      {/* ---- Main content ---- */}
      <div className="main-content">
        {/* Topbar — NO duplicate theme button here */}
        <header className="topbar">
          <div className="topbar-left">
            {/* Hamburger: only visible ≤ 1024px via CSS */}
            <button
              className="hamburger-btn btn btn-ghost btn-icon"
              onClick={() => setSidebarOpen(o => !o)}
              aria-label="Open menu"
            >
              ☰
            </button>
            <span className="topbar-title">{pageTitles[route] || "Dashboard"}</span>
          </div>
          <div className="topbar-right">
            {/* Top-right AI symbol (only shown to Admin & Fleet Manager) */}
            <TopbarAIButton />
            {/* Profile avatar link */}
            <button
              className="btn btn-ghost btn-icon"
              onClick={() => navTo("/profile")}
              title="My Profile"
              style={{ padding: 4 }}
            >
              <div className="user-avatar" style={{ width: 32, height: 32, fontSize: 13 }}>
                {initial}
              </div>
            </button>
          </div>
        </header>

        {/* Page — key=fullHash forces full remount on navigation/filter change */}
        <div className="page" key={fullHash}>
          {renderPage()}
        </div>
      </div>

      {/* Floating AI Assistant Popup (only shown to Admin & Fleet Manager) */}
      <AIPopup theme={theme} />
    </div>
  );
}

/* ============================================================
   DASHBOARD PAGE
   ============================================================ */
function DashboardPage() {
  const toast = useToast();
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/dashboard/")
      .then(d => { setData(d); setLoading(false); })
      .catch(e => { toast(e.message, "error"); setLoading(false); });
  }, []);

  if (loading) return <PageLoader />;

  const stats = [
    { label: "Available Vehicles", value: data?.available_vehicles ?? 0,          color: "var(--primary)" },
    { label: "On Trip",            value: data?.active_vehicles ?? 0,              color: "var(--info)" },
    { label: "In Maintenance",     value: data?.vehicles_in_maintenance ?? 0,      color: "var(--warning)" },
    { label: "Active Trips",       value: data?.active_trips ?? 0,                 color: "var(--info)" },
    { label: "Pending Trips",      value: data?.pending_trips ?? 0,                color: "var(--warning)" },
    { label: "Drivers On Duty",    value: data?.drivers_on_duty ?? 0,              color: "var(--primary)" },
    { label: "Fleet Utilization",  value: data ? `${data.fleet_utilization_percent}%` : "—", color: "var(--primary)" },
  ];

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Operations Dashboard</h1>
          <p className="text-muted" style={{ marginTop: 4, fontSize: 14 }}>
            Live fleet, driver, and dispatch status
          </p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => window.location.reload()}>
          🔄 Refresh
        </button>
      </div>

      <div className="stats-grid">
        {stats.map(s => (
          <div key={s.label} className="stat-card">
            <div className="stat-label">{s.label}</div>
            <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {data?.license_expiry_warnings?.length > 0 && (
        <div className="card" style={{ borderColor: "var(--warning)", marginBottom: 20 }}>
          <div className="card-header">
            <div><h2>⚠️ License Expiry Warnings</h2><div className="sub">Drivers needing attention soon</div></div>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Driver</th><th>License No.</th><th>Expiry Date</th></tr></thead>
              <tbody>
                {data.license_expiry_warnings.map(w => (
                  <tr key={w.id}>
                    <td>{w.full_name}</td>
                    <td>{w.license_number}</td>
                    <td><span className="badge badge-yellow">{w.license_expiry_date}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
        <SummaryCard title="🚛 Fleet Status" items={[
          { label: "Available",    value: data?.available_vehicles ?? 0,        badge: "badge-green" },
          { label: "On Trip",      value: data?.active_vehicles ?? 0,           badge: "badge-blue" },
          { label: "In Shop",      value: data?.vehicles_in_maintenance ?? 0,   badge: "badge-yellow" },
        ]} />
        <SummaryCard title="📋 Trip Status" items={[
          { label: "Active Trips",    value: data?.active_trips ?? 0,   badge: "badge-blue" },
          { label: "Pending Trips",   value: data?.pending_trips ?? 0,  badge: "badge-yellow" },
          { label: "Drivers On Duty", value: data?.drivers_on_duty ?? 0, badge: "badge-green" },
        ]} />
      </div>
    </>
  );
}

function SummaryCard({ title, items }) {
  return (
    <div className="card">
      <div className="card-header"><h2>{title}</h2></div>
      {items.map(item => (
        <div key={item.label} className="summary-row">
          <span className="text-muted" style={{ fontSize: 14 }}>{item.label}</span>
          <span className={`badge ${item.badge}`}>{item.value}</span>
        </div>
      ))}
    </div>
  );
}

/* ============================================================
   FLEET PAGE
   ============================================================ */
function FleetPage({ query }) {
  const { user } = useContext(AuthCtx);
  const toast    = useToast();
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving]     = useState(false);
  const blank = { registration_number: "", name: "", vehicle_type: "cargo_van", max_load_capacity_kg: "", acquisition_cost: "", region: "" };
  const [form, setForm] = useState(blank);

  const statusFilter = query?.get("status") || "";
  const highlightId = Number(query?.get("highlight") || 0);
  const canWrite = Boolean(user?.is_superuser) || user?.role === "Fleet Manager";

  const load = useCallback(() => {
    setLoading(true);
    const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : "";
    apiFetch(`/vehicles/${qs}`)
      .then(d => { setVehicles(list(d)); setLoading(false); })
      .catch(e => { toast(e.message, "error"); setLoading(false); });
  }, [statusFilter]);

  useEffect(load, [load]);

  async function save(e) {
    e.preventDefault(); setSaving(true);
    try {
      await apiFetch("/vehicles/", { method: "POST", body: JSON.stringify(form) });
      toast("Vehicle added!", "success");
      setShowModal(false); setForm(blank); load();
    } catch (err) { toast(err.message, "error"); }
    finally { setSaving(false); }
  }

  async function retire(id) {
    if (!window.confirm("Retire this vehicle? Cannot be undone.")) return;
    try { await apiFetch(`/vehicles/${id}/retire/`, { method: "POST", body: "{}" }); toast("Vehicle retired.", "info"); load(); }
    catch (err) { toast(err.message, "error"); }
  }

  const statusBadge = { available: "badge-green", on_trip: "badge-blue", in_shop: "badge-yellow", retired: "badge-gray" };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Fleet Registry</h1>
          <p className="text-muted" style={{ marginTop: 4, fontSize: 14 }}>Manage vehicles, monitor availability and status</p>
        </div>
        {canWrite && (
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Vehicle</button>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div><h2>All Vehicles</h2><div className="sub">{vehicles.length} in fleet</div></div>
        </div>
        {loading ? <PageLoader /> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Registration</th><th>Model</th><th>Type</th>
                  <th>Capacity</th><th>Odometer</th><th>Region</th><th>Status</th>
                  {canWrite && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {vehicles.length === 0
                  ? <tr><td colSpan={8}><EmptyState icon="🚛" text="No vehicles yet. Add your first vehicle!" /></td></tr>
                  : vehicles.map(v => (
                    <tr key={v.id} className={highlightId === v.id ? "ai-row-highlight" : ""}>
                      <td><strong>{v.registration_number}</strong></td>
                      <td>{v.name}</td>
                      <td style={{ textTransform: "capitalize" }}>{v.vehicle_type?.replace(/_/g, " ")}</td>
                      <td>{v.max_load_capacity_kg} kg</td>
                      <td>{v.current_odometer_km} km</td>
                      <td>{v.region}</td>
                      <td><span className={`badge ${statusBadge[v.status] || "badge-gray"}`}>{v.status?.replace(/_/g, " ")}</span></td>
                      {canWrite && (
                        <td>
                          {v.status !== "retired" && (
                            <button className="btn btn-danger btn-sm" onClick={() => retire(v.id)}>Retire</button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <Modal title="Add New Vehicle" onClose={() => setShowModal(false)}>
          <form onSubmit={save}>
            <div className="modal-body">
              <div className="form-grid">
                <Field label="Registration No. *" value={form.registration_number} placeholder="GJ01AB1234"
                  onChange={v => setForm({ ...form, registration_number: v })} required />
                <Field label="Model / Name *" value={form.name} placeholder="Tata Ace"
                  onChange={v => setForm({ ...form, name: v })} required />
                <div className="form-group">
                  <label>Vehicle Type</label>
                  <select value={form.vehicle_type} onChange={e => setForm({ ...form, vehicle_type: e.target.value })}>
                    {["heavy_truck", "cargo_van", "pickup", "motorcycle", "trailer"].map(t => (
                      <option key={t} value={t}>{t.replace(/_/g, " ")}</option>
                    ))}
                  </select>
                </div>
                <Field label="Capacity (kg) *" type="number" value={form.max_load_capacity_kg} placeholder="1000"
                  onChange={v => setForm({ ...form, max_load_capacity_kg: v })} required />
                <Field label="Acquisition Cost (₹)" type="number" value={form.acquisition_cost} placeholder="500000"
                  onChange={v => setForm({ ...form, acquisition_cost: v })} />
                <Field label="Region *" value={form.region} placeholder="North"
                  onChange={v => setForm({ ...form, region: v })} required />
              </div>
            </div>
            <ModalFooter onClose={() => setShowModal(false)} saving={saving} label="Add Vehicle" />
          </form>
        </Modal>
      )}
    </>
  );
}

/* ============================================================
   DRIVERS PAGE
   ============================================================ */
function DriversPage({ query }) {
  const { user } = useContext(AuthCtx);
  const toast    = useToast();
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const blank = { full_name: "", license_number: "", license_category: "B", license_expiry_date: "", contact_number: "" };
  const [form, setForm] = useState(blank);

  const statusFilter = query?.get("status") || "";
  const highlightId = Number(query?.get("highlight") || 0);
  const canWrite = Boolean(user?.is_superuser) || user?.role === "Safety Officer";

  const load = useCallback(() => {
    setLoading(true);
    const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : "";
    apiFetch(`/drivers/${qs}`)
      .then(d => { setDrivers(list(d)); setLoading(false); })
      .catch(e => { toast(e.message, "error"); setLoading(false); });
  }, [statusFilter]);

  useEffect(load, [load]);

  async function save(e) {
    e.preventDefault(); setSaving(true);
    try {
      await apiFetch("/drivers/", { method: "POST", body: JSON.stringify(form) });
      toast("Driver registered!", "success");
      setShowModal(false); setForm(blank); load();
    } catch (err) { toast(err.message, "error"); }
    finally { setSaving(false); }
  }

  async function doAction(id, action) {
    try {
      await apiFetch(`/drivers/${id}/${action}/`, { method: "POST", body: "{}" });
      toast(`Driver ${action}d.`, "info"); load();
    } catch (err) { toast(err.message, "error"); }
  }

  const statusBadge = { available: "badge-green", on_trip: "badge-blue", suspended: "badge-red" };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Driver Management</h1>
          <p className="text-muted" style={{ marginTop: 4, fontSize: 14 }}>Compliance, license tracking, and status control</p>
        </div>
        {canWrite && (
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Driver</button>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div><h2>All Drivers</h2><div className="sub">{drivers.length} registered</div></div>
        </div>
        {loading ? <PageLoader /> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th><th>License No.</th><th>Category</th>
                  <th>Expiry</th><th>Safety Score</th><th>Status</th>
                  {canWrite && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {drivers.length === 0
                  ? <tr><td colSpan={7}><EmptyState icon="👤" text="No drivers registered yet." /></td></tr>
                  : drivers.map(d => (
                    <tr key={d.id} className={highlightId === d.id ? "ai-row-highlight" : ""}>
                      <td><strong>{d.full_name}</strong></td>
                      <td>{d.license_number}</td>
                      <td>{d.license_category}</td>
                      <td>
                        <span className={`badge ${d.is_dispatch_eligible ? "badge-green" : "badge-red"}`}>
                          {d.license_expiry_date}
                        </span>
                      </td>
                      <td>{d.safety_score}/10</td>
                      <td><span className={`badge ${statusBadge[d.status] || "badge-gray"}`}>{d.status}</span></td>
                      {canWrite && (
                        <td>
                          <div className="action-row">
                            {d.status !== "suspended"
                              ? <button className="btn btn-danger btn-sm" onClick={() => doAction(d.id, "suspend")}>Suspend</button>
                              : <button className="btn btn-secondary btn-sm" onClick={() => doAction(d.id, "reinstate")}>Reinstate</button>
                            }
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <Modal title="Register New Driver" onClose={() => setShowModal(false)}>
          <form onSubmit={save}>
            <div className="modal-body">
              <div className="form-grid">
                <Field label="Full Name *" value={form.full_name} placeholder="Ramesh Kumar"
                  onChange={v => setForm({ ...form, full_name: v })} required />
                <Field label="License Number *" value={form.license_number} placeholder="GJ1234567890"
                  onChange={v => setForm({ ...form, license_number: v })} required />
                <div className="form-group">
                  <label>License Category</label>
                  <select value={form.license_category} onChange={e => setForm({ ...form, license_category: e.target.value })}>
                    {["A", "B", "C", "D", "E"].map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <Field label="License Expiry Date *" type="date" value={form.license_expiry_date}
                  onChange={v => setForm({ ...form, license_expiry_date: v })} required />
                <Field label="Contact Number" value={form.contact_number} placeholder="+91 98765 43210"
                  onChange={v => setForm({ ...form, contact_number: v })} />
              </div>
            </div>
            <ModalFooter onClose={() => setShowModal(false)} saving={saving} label="Register Driver" />
          </form>
        </Modal>
      )}
    </>
  );
}

/* ============================================================
   TRIPS PAGE
   ============================================================ */
function TripsPage({ query }) {
  const { user }  = useContext(AuthCtx);
  const toast     = useToast();
  const [trips, setTrips]           = useState([]);
  const [vehicles, setVehicles]     = useState([]);
  const [drivers, setDrivers]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [completeId, setCompleteId] = useState(null);
  const [saving, setSaving]         = useState(false);
  const blankTrip = { vehicle: "", driver: "", source: "", destination: "", cargo_weight_kg: "", planned_distance_km: "" };
  const [form, setForm] = useState(blankTrip);
  const [cForm, setCForm] = useState({ final_odometer_km: "", fuel_consumed_liters: "", fuel_cost: "" });

  const statusFilter = query?.get("status") || "";
  const highlightId = Number(query?.get("highlight") || 0);
  const canDispatch = Boolean(user?.is_superuser) || user?.role === "Fleet Manager";

  const load = useCallback(async () => {
    setLoading(true);
    const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : "";
    try {
      const [t, v, d] = await Promise.all([
        apiFetch(`/trips/${qs}`),
        apiFetch("/vehicles/?status=available"),
        apiFetch("/drivers/?status=available"),
      ]);
      setTrips(list(t));
      setVehicles(list(v));
      setDrivers(list(d).filter(x => x.is_dispatch_eligible));
    } catch (e) { toast(e.message, "error"); }
    finally { setLoading(false); }
  }, [statusFilter]);

  useEffect(() => { load(); }, [load]);

  async function createTrip(e) {
    e.preventDefault(); setSaving(true);
    try {
      await apiFetch("/trips/", { method: "POST", body: JSON.stringify(form) });
      toast("Trip created!", "success");
      setShowCreate(false); setForm(blankTrip); load();
    } catch (err) { toast(err.message, "error"); }
    finally { setSaving(false); }
  }

  async function doAction(id, action, body = {}) {
    try {
      await apiFetch(`/trips/${id}/${action}/`, { method: "POST", body: JSON.stringify(body) });
      const labels = { dispatch: "dispatched", complete: "completed", cancel: "cancelled" };
      toast(`Trip ${labels[action] || action}!`, "success");
      setCompleteId(null); load();
    } catch (err) { toast(err.message, "error"); }
  }

  async function completeTrip(e) {
    e.preventDefault();
    doAction(completeId, "complete", cForm);
  }

  const statusBadge = { draft: "badge-gray", dispatched: "badge-blue", completed: "badge-green", cancelled: "badge-red" };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Trip Dispatch</h1>
          <p className="text-muted" style={{ marginTop: 4, fontSize: 14 }}>Create, dispatch, and complete trips with full validation</p>
        </div>
        {canDispatch && (
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Trip</button>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div><h2>All Trips</h2><div className="sub">{trips.length} total</div></div>
        </div>
        {loading ? <PageLoader /> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Trip ID</th><th>Vehicle</th><th>Driver</th>
                  <th>Route</th><th>Cargo</th><th>Status</th>
                  {canDispatch && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {trips.length === 0
                  ? <tr><td colSpan={7}><EmptyState icon="🗺️" text="No trips yet. Create your first trip!" /></td></tr>
                  : trips.map(t => (
                    <tr key={t.id} className={highlightId === t.id ? "ai-row-highlight" : ""}>
                      <td><code style={{ fontSize: 12 }}>{t.trip_id}</code></td>
                      <td>{t.vehicle_label}</td>
                      <td>{t.driver_name}</td>
                      <td style={{ fontSize: 13 }}>{t.source} → {t.destination}</td>
                      <td>{t.cargo_weight_kg} kg</td>
                      <td><span className={`badge ${statusBadge[t.status] || "badge-gray"}`}>{t.status}</span></td>
                      {canDispatch && (
                        <td>
                          <div className="action-row">
                            {t.status === "draft" && (
                              <button className="btn btn-primary btn-sm" onClick={() => doAction(t.id, "dispatch")}>🚀 Dispatch</button>
                            )}
                            {t.status === "dispatched" && <>
                              <button className="btn btn-secondary btn-sm"
                                onClick={() => { setCompleteId(t.id); setCForm({ final_odometer_km: "", fuel_consumed_liters: "", fuel_cost: "" }); }}>
                                ✅ Complete
                              </button>
                              <button className="btn btn-danger btn-sm" onClick={() => doAction(t.id, "cancel")}>✖ Cancel</button>
                            </>}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Trip Modal */}
      {showCreate && (
        <Modal title="Create New Trip" onClose={() => setShowCreate(false)}>
          <form onSubmit={createTrip}>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label>Vehicle *</label>
                  <select value={form.vehicle} onChange={e => setForm({ ...form, vehicle: e.target.value })} required>
                    <option value="">Select available vehicle…</option>
                    {vehicles.map(v => <option key={v.id} value={v.id}>{v.registration_number} — {v.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Driver *</label>
                  <select value={form.driver} onChange={e => setForm({ ...form, driver: e.target.value })} required>
                    <option value="">Select eligible driver…</option>
                    {drivers.map(d => <option key={d.id} value={d.id}>{d.full_name}</option>)}
                  </select>
                </div>
                <Field label="Source *" value={form.source} placeholder="Warehouse A, Mumbai"
                  onChange={v => setForm({ ...form, source: v })} required />
                <Field label="Destination *" value={form.destination} placeholder="Customer Hub, Pune"
                  onChange={v => setForm({ ...form, destination: v })} required />
                <Field label="Cargo (kg) *" type="number" value={form.cargo_weight_kg} placeholder="500"
                  onChange={v => setForm({ ...form, cargo_weight_kg: v })} required />
                <Field label="Distance (km)" type="number" value={form.planned_distance_km} placeholder="120"
                  onChange={v => setForm({ ...form, planned_distance_km: v })} />
              </div>
            </div>
            <ModalFooter onClose={() => setShowCreate(false)} saving={saving} label="Create Trip" />
          </form>
        </Modal>
      )}

      {/* Complete Trip Modal */}
      {completeId && (
        <Modal title="Complete Trip" onClose={() => setCompleteId(null)}>
          <form onSubmit={completeTrip}>
            <div className="modal-body">
              <p className="text-muted" style={{ fontSize: 14, marginBottom: 8 }}>
                Enter final details to close this trip. Vehicle odometer and fuel log will be updated automatically.
              </p>
              <Field label="Final Odometer (km) *" type="number" value={cForm.final_odometer_km} placeholder="15000"
                onChange={v => setCForm({ ...cForm, final_odometer_km: v })} required />
              <Field label="Fuel Consumed (liters) *" type="number" step="0.1" value={cForm.fuel_consumed_liters} placeholder="35.5"
                onChange={v => setCForm({ ...cForm, fuel_consumed_liters: v })} required />
              <Field label="Fuel Cost (₹) *" type="number" value={cForm.fuel_cost} placeholder="3800"
                onChange={v => setCForm({ ...cForm, fuel_cost: v })} required />
            </div>
            <ModalFooter onClose={() => setCompleteId(null)} saving={false} label="Mark Complete" />
          </form>
        </Modal>
      )}
    </>
  );
}

/* ============================================================
   MAINTENANCE PAGE
   ============================================================ */
function MaintenancePage() {
  const { user } = useContext(AuthCtx);
  const toast    = useToast();
  const [logs, setLogs]         = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving]     = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const blank = { vehicle: "", service_date: today, description: "", total_cost: "0" };
  const [form, setForm] = useState(blank);

  const canWrite = Boolean(user?.is_superuser) || user?.role === "Fleet Manager";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [l, v] = await Promise.all([apiFetch("/maintenance/"), apiFetch("/vehicles/?status=available")]);
      setLogs(list(l)); setVehicles(list(v));
    } catch (e) { toast(e.message, "error"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function save(e) {
    e.preventDefault(); setSaving(true);
    try {
      await apiFetch("/maintenance/", { method: "POST", body: JSON.stringify(form) });
      toast("Maintenance opened. Vehicle moved to In Shop.", "success");
      setShowModal(false); setForm(blank); load();
    } catch (err) { toast(err.message, "error"); }
    finally { setSaving(false); }
  }

  async function close(id) {
    try {
      await apiFetch(`/maintenance/${id}/close/`, { method: "POST", body: "{}" });
      toast("Maintenance closed. Vehicle is now available.", "success"); load();
    } catch (err) { toast(err.message, "error"); }
  }

  const statusBadge = { open: "badge-yellow", closed: "badge-green" };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Maintenance</h1>
          <p className="text-muted" style={{ marginTop: 4, fontSize: 14 }}>
            Open maintenance removes vehicles from dispatch
          </p>
        </div>
        {canWrite && (
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Open Maintenance</button>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <div><h2>Maintenance Logs</h2><div className="sub">{logs.length} records</div></div>
        </div>
        {loading ? <PageLoader /> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Vehicle</th><th>Date</th><th>Description</th><th>Cost (₹)</th><th>Status</th>{canWrite && <th>Actions</th>}</tr>
              </thead>
              <tbody>
                {logs.length === 0
                  ? <tr><td colSpan={6}><EmptyState icon="🔧" text="No maintenance records yet." /></td></tr>
                  : logs.map(l => (
                    <tr key={l.id}>
                      <td><strong>{l.vehicle_label}</strong></td>
                      <td>{l.service_date}</td>
                      <td>{l.description}</td>
                      <td>₹{Number(l.total_cost).toLocaleString()}</td>
                      <td><span className={`badge ${statusBadge[l.status] || "badge-gray"}`}>{l.status}</span></td>
                      {canWrite && (
                        <td>
                          {l.status === "open" && (
                            <button className="btn btn-secondary btn-sm" onClick={() => close(l.id)}>✅ Close</button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <Modal title="Open Maintenance Log" onClose={() => setShowModal(false)}>
          <form onSubmit={save}>
            <div className="modal-body">
              <div className="form-group">
                <label>Vehicle *</label>
                <select value={form.vehicle} onChange={e => setForm({ ...form, vehicle: e.target.value })} required>
                  <option value="">Select available vehicle…</option>
                  {vehicles.map(v => <option key={v.id} value={v.id}>{v.registration_number} — {v.name}</option>)}
                </select>
              </div>
              <Field label="Service Date" type="date" value={form.service_date}
                onChange={v => setForm({ ...form, service_date: v })} />
              <div className="form-group">
                <label>Description *</label>
                <textarea
                  value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  rows={3} placeholder="Routine oil change, brake inspection…" required
                  style={{ resize: "vertical" }}
                />
              </div>
              <Field label="Estimated Cost (₹)" type="number" value={form.total_cost} placeholder="5000"
                onChange={v => setForm({ ...form, total_cost: v })} />
            </div>
            <ModalFooter onClose={() => setShowModal(false)} saving={saving} label="Open Maintenance" />
          </form>
        </Modal>
      )}
    </>
  );
}

/* ============================================================
   FINANCE PAGE
   ============================================================ */
function FinancePage() {
  const toast = useToast();
  const [fuelLogs,    setFuelLogs]    = useState([]);
  const [expenseLogs, setExpenseLogs] = useState([]);
  const [loading, setLoading]         = useState(true);

  useEffect(() => {
    Promise.all([apiFetch("/fuel-logs/"), apiFetch("/expense-logs/")])
      .then(([f, e]) => {
        setFuelLogs(list(f));
        setExpenseLogs(list(e));
        setLoading(false);
      })
      .catch(err => {
        toast(err.message, "error");
        setLoading(false);
      });
  }, []);

  const totalFuel    = fuelLogs.reduce((s, l) => s + Number(l.cost    || 0), 0);
  const totalExpense = expenseLogs.reduce((s, l) => s + Number(l.amount || 0), 0);

  if (loading) return <PageLoader />;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Fuel &amp; Expenses</h1>
          <p className="text-muted" style={{ marginTop: 4, fontSize: 14 }}>All operational cost records from trips and vehicles</p>
        </div>
      </div>

      <div className="stats-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px,1fr))", marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-label">Total Fuel Cost</div>
          <div className="stat-value" style={{ color: "var(--warning)" }}>₹{totalFuel.toLocaleString()}</div>
          <div className="stat-sub">{fuelLogs.length} records</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Other Expenses</div>
          <div className="stat-value" style={{ color: "var(--danger)" }}>₹{totalExpense.toLocaleString()}</div>
          <div className="stat-sub">{expenseLogs.length} records</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Operational</div>
          <div className="stat-value" style={{ color: "var(--primary)" }}>₹{(totalFuel + totalExpense).toLocaleString()}</div>
          <div className="stat-sub">combined</div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div className="card">
          <div className="card-header">
            <div><h2>⛽ Fuel Logs</h2><div className="sub">Auto-created on trip completion</div></div>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Vehicle</th><th>Liters</th><th>Cost (₹)</th><th>Date</th></tr></thead>
              <tbody>
                {fuelLogs.length === 0
                  ? <tr><td colSpan={4}><EmptyState icon="⛽" text="No fuel logs yet. Complete a trip to generate one." /></td></tr>
                  : fuelLogs.map(f => (
                    <tr key={f.id}>
                      <td>{f.vehicle_label}</td>
                      <td>{f.liters} L</td>
                      <td>₹{Number(f.cost).toLocaleString()}</td>
                      <td>{f.date}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div><h2>💸 Other Expenses</h2><div className="sub">Tolls, fines, parking, and other charges</div></div>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Vehicle</th><th>Type</th><th>Amount (₹)</th><th>Notes</th><th>Date</th></tr></thead>
              <tbody>
                {expenseLogs.length === 0
                  ? <tr><td colSpan={5}><EmptyState icon="💸" text="No expense records yet." /></td></tr>
                  : expenseLogs.map(e => (
                    <tr key={e.id}>
                      <td>{e.vehicle_label}</td>
                      <td><span className="badge badge-gray">{e.expense_type}</span></td>
                      <td>₹{Number(e.amount).toLocaleString()}</td>
                      <td>{e.notes || "—"}</td>
                      <td>{e.date}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}

/* ============================================================
   REPORTS PAGE
   ============================================================ */
function ReportsPage() {
  const toast = useToast();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/reports/vehicles/")
      .then(d => { setReports(list(d)); setLoading(false); })
      .catch(err => { toast(err.message, "error"); setLoading(false); });
  }, []);

  function downloadCSV() {
    if (!reports.length) return;
    const headers = ["Registration", "Status", "Fuel Cost (₹)", "Maintenance Cost (₹)", "Expense Cost (₹)", "Total (₹)", "Efficiency (km/L)"];
    const rows = reports.map(r => [
      r.registration_number, r.status,
      r.fuel_cost, r.maintenance_cost, r.expense_cost, r.operational_cost, r.fuel_efficiency,
    ]);
    const csv = [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url; a.download = "transitops-report.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) return <PageLoader />;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Vehicle Reports</h1>
          <p className="text-muted" style={{ marginTop: 4, fontSize: 14 }}>Aggregated cost, efficiency, and utilization per vehicle</p>
        </div>
        <button className="btn btn-secondary" onClick={downloadCSV} disabled={!reports.length}>
          ⬇ Export CSV
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <div><h2>Per-Vehicle Summary</h2><div className="sub">{reports.length} vehicles</div></div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Vehicle</th><th>Status</th><th>Fuel Cost</th>
                <th>Maintenance</th><th>Other</th><th>Total Cost</th><th>Efficiency</th>
              </tr>
            </thead>
            <tbody>
              {reports.length === 0
                ? <tr><td colSpan={7}><EmptyState icon="📈" text="No report data yet. Complete some trips first." /></td></tr>
                : reports.map(r => (
                  <tr key={r.id}>
                    <td><strong>{r.registration_number}</strong></td>
                    <td>
                      <span className={`badge ${r.status === "available" ? "badge-green" : r.status === "on_trip" ? "badge-blue" : "badge-yellow"}`}>
                        {r.status?.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td>₹{Number(r.fuel_cost || 0).toLocaleString()}</td>
                    <td>₹{Number(r.maintenance_cost || 0).toLocaleString()}</td>
                    <td>₹{Number(r.expense_cost || 0).toLocaleString()}</td>
                    <td><strong>₹{Number(r.operational_cost || 0).toLocaleString()}</strong></td>
                    <td>{r.fuel_efficiency ? `${Number(r.fuel_efficiency).toFixed(1)} km/L` : "—"}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

/* ============================================================
   PROFILE PAGE
   ============================================================ */
function ProfilePage() {
  const { user, setUser } = useContext(AuthCtx);
  const toast = useToast();
  const [form, setForm] = useState({
    first_name:   user?.first_name   || "",
    last_name:    user?.last_name    || "",
    phone_number: user?.phone_number || "",
  });
  const [saving, setSaving] = useState(false);

  async function save(e) {
    e.preventDefault(); setSaving(true);
    try {
      const updated = await apiFetch("/auth/me/", {
        method: "PATCH",
        body: JSON.stringify(form),
      });
      setUser(updated);
      toast("Profile updated!", "success");
    } catch (err) { toast(err.message, "error"); }
    finally { setSaving(false); }
  }

  const initial = (user?.full_name || user?.email || "U")[0].toUpperCase();

  return (
    <>
      <div className="page-header">
        <div>
          <h1>My Profile</h1>
          <p className="text-muted" style={{ marginTop: 4, fontSize: 14 }}>
            Manage your personal information and account details
          </p>
        </div>
      </div>

      <div className="profile-layout">
        {/* Left card — avatar + summary */}
        <div className="profile-sidebar-card">
          <div className="profile-avatar">{initial}</div>
          <div className="profile-name">{user?.full_name || "—"}</div>
          <div className="profile-email">{user?.email}</div>
          <span className="badge badge-green" style={{ marginTop: 4 }}>
            {user?.role || "Administrator"}
          </span>

          <div className="separator" style={{ width: "100%", margin: "16px 0 8px" }} />

          <div style={{ width: "100%", fontSize: 14, display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span>📧</span>
              <span className="text-muted">{user?.email}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span>📱</span>
              <span className="text-muted">{user?.phone_number || "Not set"}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span>🔐</span>
              <span className="text-muted">{user?.role || "Administrator"}</span>
            </div>
          </div>
        </div>

        {/* Right card — edit form */}
        <div className="card">
          <div className="card-header">
            <div><h2>Edit Profile</h2><div className="sub">Update your name and contact details</div></div>
          </div>
          <form onSubmit={save} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div className="form-grid">
              <Field label="First Name" value={form.first_name} placeholder="Prathik"
                onChange={v => setForm({ ...form, first_name: v })} />
              <Field label="Last Name" value={form.last_name} placeholder="Patel"
                onChange={v => setForm({ ...form, last_name: v })} />
            </div>

            <div className="form-group">
              <label>Email Address</label>
              <input value={user?.email || ""} disabled
                style={{ opacity: 0.55, cursor: "not-allowed" }} />
              <span style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>
                Email cannot be changed here. Contact your administrator.
              </span>
            </div>

            <Field label="Phone Number" value={form.phone_number} placeholder="+91 98765 43210"
              onChange={v => setForm({ ...form, phone_number: v })} />

            <div style={{ background: "var(--surface2)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)", padding: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>Account Info</div>
              <div style={{ fontSize: 13, color: "var(--text-muted)", display: "flex", flexDirection: "column", gap: 6 }}>
                <span>Role: <strong style={{ color: "var(--text)" }}>{user?.role || "Administrator"}</strong></span>
                <span>Status: <span className="badge badge-green">Active</span></span>
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? <><span className="spin" style={{ width: 16, height: 16 }} /> Saving…</> : "💾 Save Changes"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

/* ============================================================
   SHARED / UTILITY COMPONENTS
   ============================================================ */

/* Loading indicator — clearly visible on dark backgrounds */
function PageLoader() {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "64px 0", gap: 14 }}>
      <div className="spin" />
      <p style={{ color: "var(--text-muted)", fontSize: 14 }}>Loading…</p>
    </div>
  );
}

function EmptyState({ icon, text }) {
  return (
    <div className="empty-state">
      <div className="icon">{icon}</div>
      <p>{text}</p>
    </div>
  );
}

/* Reusable form field */
function Field({ label, value, onChange, type = "text", placeholder, required, step }) {
  return (
    <div className="form-group">
      <label>{label}</label>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        required={required}
        step={step}
        onChange={e => onChange(e.target.value)}
      />
    </div>
  );
}

/* Modal wrapper */
function Modal({ title, onClose, children }) {
  useEffect(() => {
    const handler = e => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ModalFooter({ onClose, saving, label }) {
  return (
    <div className="modal-footer">
      <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
      <button type="submit" className="btn btn-primary" disabled={saving}>
        {saving ? <><span className="spin" style={{ width: 16, height: 16 }} /> Saving…</> : label}
      </button>
    </div>
  );
}

/* ============================================================
   BOOTSTRAP
   ============================================================ */
createRoot(document.getElementById("root")).render(
  <ThemeProvider>
    <ToastProvider>
      <App />
    </ToastProvider>
  </ThemeProvider>
);
