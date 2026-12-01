import { useCallback, useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Database, FlaskConical, Home, Map, Menu, Route, Satellite, X } from "lucide-react";
import { BrowserRouter, Link, Navigate, NavLink, Route as PageRoute, Routes, useLocation, useNavigate } from "react-router";
import MarsMap from "./MarsMap";
import type { WorkspaceView } from "./MarsMap";

const navigation = [
  { id: "map", label: "Mission map", icon: Map },
  { id: "route", label: "Route planner", icon: Route },
  { id: "science", label: "Science sites", icon: FlaskConical },
  { id: "sources", label: "Data sources", icon: Database },
] as const;

function BrandMark() {
  return <svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><circle cx="20" cy="20" r="12.5" stroke="currentColor" strokeWidth="1.5" /><ellipse cx="20" cy="20" rx="17.5" ry="6.4" transform="rotate(-34 20 20)" stroke="currentColor" strokeWidth="1.4" /><circle cx="29" cy="9.5" r="2.3" fill="currentColor" /></svg>;
}

function Landing() {
  return (
    <main className="landing">
      <div className="landing-image" aria-hidden="true" />
      <div className="landing-shade" aria-hidden="true" />
      <header className="landing-header">
        <Link className="landing-brand" to="/" aria-label="Mars Walk home"><span className="brand-mark"><BrandMark /></span><span>MARS<span className="brand-slash">/</span>WALK<small>SURFACE EXPLORATION</small></span></Link>
        <Link className="landing-header-link" to="/workspace/map">Open workspace <ArrowUpRight size={15} /></Link>
      </header>
      <div className="landing-content">
        <div className="landing-copy">
          <div className="landing-eyebrow"><span /> THE MARTIAN MAP</div>
          <h1>MARS<span>/</span>WALK<span className="landing-period">.</span></h1>
          <h2>Explore beyond the familiar.</h2>
          <p>Explore Jezero Crater with real mission data, terrain intelligence and a map built for discovery.</p>
          <Link className="landing-action" to="/workspace/map">Enter mission control <ArrowRight size={18} /></Link>
        </div>
      </div>
      <a className="landing-credit" href="https://www.pexels.com/photo/planet-in-cosmos-20337601/" target="_blank" rel="noreferrer">MARS IMAGE / ZELCH CSABA, PEXELS</a>
    </main>
  );
}

function Workspace() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const segment = pathname.split("/").filter(Boolean)[1];
  const item = navigation.find((entry) => entry.id === segment);
  const view = item?.id;

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setSidebarOpen(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sidebarOpen]);

  const afterNavigation = useCallback((next: WorkspaceView) => {
    setSidebarOpen(false);
    if (next !== "map" && window.matchMedia("(max-width: 800px)").matches) {
      window.setTimeout(() => document.querySelector(".map-panel")?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    }
  }, []);
  const openView = useCallback((next: WorkspaceView) => {
    navigate(`/workspace/${next}`);
    afterNavigation(next);
  }, [navigate, afterNavigation]);

  if (!view) return <Navigate to="/workspace/map" replace />;

  return (
    <div className="app-layout">
      {sidebarOpen && <button type="button" className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} aria-label="Close navigation" />}
      <aside id="workspace-sidebar" className={`app-sidebar ${sidebarOpen ? "is-open" : ""}`} aria-label="Main navigation">
        <div className="sidebar-brand-row"><Link className="app-brand" to="/"><span className="brand-mark"><BrandMark /></span><span>MARS<span className="brand-slash">/</span>WALK<small>SURFACE EXPLORATION</small></span></Link><button type="button" className="sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Close navigation"><X size={19} /></button></div>
        <div className="nav-caption">EXPLORE</div>
        <nav className="side-nav" aria-label="Workspace pages">
          <Link to="/" onClick={() => setSidebarOpen(false)}><Home size={17} strokeWidth={1.7} /><span>Website home</span></Link>
          {navigation.map(({ id, label, icon: Icon }) => <NavLink key={id} to={`/workspace/${id}`} className={({ isActive }) => isActive ? "active" : ""} onClick={() => afterNavigation(id)}><Icon size={17} strokeWidth={1.7} /><span>{label}</span><span className="active-nav-dot" /></NavLink>)}
        </nav>
        <div className="sidebar-mission">
          <div className="sidebar-rule" />
          <div className="nav-caption">ACTIVE REGION</div>
          <div className="sidebar-region"><span className="region-icon"><Satellite size={17} /></span><span><strong>Jezero Crater</strong><small>MARS 2020 / MARS</small></span></div>
          <a href="https://science.nasa.gov/mission/mars-2020-perseverance/location-map/" target="_blank" rel="noreferrer">Mission overview <ArrowUpRight size={13} /></a>
        </div>
        <div className="sidebar-footer"><span className="sidebar-status-dot" /> INDEPENDENT PROJECT <small>NASA / USGS OPEN DATA</small></div>
      </aside>

      <main className="app-main">
        <header className="workspace-header">
          <Link className="mobile-brand" to="/"><span className="brand-mark"><BrandMark /></span><span>MARS<span className="brand-slash">/</span>WALK</span></Link>
          <button type="button" className="mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Open navigation" aria-controls="workspace-sidebar" aria-expanded={sidebarOpen}><Menu size={20} /></button>
          <div className="workspace-title"><div className="workspace-breadcrumb">MISSIONS <span>/</span> MARS 2020 <span>/</span> {item.label.toUpperCase()}</div><h1>{view === "map" ? "Jezero Crater" : item.label} <span className="title-divider" /> <small>{view === "map" ? "Mars" : "Jezero Crater"}</small></h1></div>
          <div className="header-actions"><div className="header-data"><span /> NASA + USGS DATA</div></div>
        </header>
        <MarsMap view={view} onViewChange={openView} />
      </main>
    </div>
  );
}

export default function App() {
  return <BrowserRouter><Routes><PageRoute path="/" element={<Landing />} /><PageRoute path="/workspace/*" element={<Workspace />} /><PageRoute path="*" element={<Navigate to="/" replace />} /></Routes></BrowserRouter>;
}