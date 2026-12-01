import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { BrowserRouter, Link, NavLink, Navigate, Outlet, Route, Routes, useLocation } from "react-router";
import { Atom, Folder, Home as HomeIcon, Mail, Sparkles, User } from "lucide-react";
import { Github, Linkedin } from "./components/BrandIcons";
import { profile } from "./data/portfolio";
import MusicToggle from "./components/MusicToggle";
import HomePage from "./pages/Home";
import AboutPage from "./pages/About";
import SkillsPage from "./pages/Skills";
import ProjectsPage from "./pages/Projects";
import ProjectDetailPage from "./pages/ProjectDetail";
import ContactPage from "./pages/Contact";

const SpaceScene = lazy(() => import("./components/SpaceScene"));

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

// If 3D rendering fails, the rest of the portfolio keeps working with the CSS space backdrop.
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

const nav = [
  { to: "/", label: "Home", icon: HomeIcon },
  { to: "/about", label: "About", icon: User },
  { to: "/skills", label: "Skills", icon: Atom },
  { to: "/projects", label: "Projects", icon: Folder },
  { to: "/contact", label: "Contact", icon: Mail },
];

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

function sectionFor(pathname: string) {
  const first = pathname.split("/").filter(Boolean)[0];
  return first && ["about", "skills", "projects", "contact"].includes(first) ? first : "home";
}

function Layout() {
  const { pathname } = useLocation();
  const reduced = useReducedMotion();
  const [warp, setWarp] = useState(false);
  const [webgl] = useState(supportsWebGL);
  const section = sectionFor(pathname);
  const index = Math.max(0, nav.findIndex((item) => (item.to === "/" ? section === "home" : item.to.slice(1) === section)));

  const navRef = useRef<HTMLElement>(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false });
  const [scrolled, setScrolled] = useState(false);

  const measure = useCallback(() => {
    const active = navRef.current?.querySelector<HTMLAnchorElement>("a.active");
    if (active) setIndicator({ left: active.offsetLeft, width: active.offsetWidth, ready: true });
  }, []);

  useLayoutEffect(() => { measure(); }, [pathname, measure]);
  useEffect(() => {
    const onResize = () => measure();
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.fonts?.ready.then(measure);
    return () => { window.removeEventListener("resize", onResize); window.removeEventListener("scroll", onScroll); };
  }, [measure]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    setWarp(true);
    const timer = window.setTimeout(() => setWarp(false), 850);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return (
    <div className="site">
      <div className="nebula" aria-hidden="true" />
      {webgl ? <SceneBoundary><Suspense fallback={null}><SpaceScene section={section} warp={warp} reduced={reduced} /></Suspense></SceneBoundary> : <div className="css-stars" aria-hidden="true" />}
      <div className={`warp-flash ${warp && !reduced ? "is-active" : ""}`} aria-hidden="true" />

      <header className={`topbar ${scrolled ? "is-scrolled" : ""}`}>
        <Link to="/" className="logo" aria-label={`${profile.name}, home`}>
          <span className="logo-orb"><span>UA</span></span>
          <span className="logo-text">Urooj Ahmad<small>Full Stack Developer</small></span>
        </Link>
        <nav className="orbit-nav" aria-label="Main navigation" ref={navRef}>
          <span className={`nav-indicator ${indicator.ready ? "is-ready" : ""}`} style={{ transform: `translateX(${indicator.left}px)`, width: indicator.width }} aria-hidden="true"><i /></span>
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => (isActive || (to === "/projects" && section === "projects") ? "active" : "")}>
              <Icon size={15} strokeWidth={2} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="topbar-actions">
          <MusicToggle />
          <Link to="/contact" state={{ focusForm: true }} className="topbar-cta"><Sparkles size={15} /> Let&apos;s talk</Link>
        </div>
        <div className="mobile-music"><MusicToggle compact /></div>
      </header>

      <div className="sector-indicator" aria-hidden="true">
        <span>SECTOR</span><strong>0{index + 1}</strong><i style={{ height: `${((index + 1) / nav.length) * 100}%` }} />
        <span>0{nav.length}</span>
      </div>

      <main className="page" key={pathname}>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <span className="logo-orb"><span>UA</span></span>
            <div><strong>{profile.name}</strong><small>{profile.role}</small></div>
          </div>
          <div className="footer-social">
            <a href={profile.github} target="_blank" rel="noreferrer" aria-label="GitHub"><Github size={17} /></a>
            <a href={profile.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin size={17} /></a>
            <a href={`mailto:${profile.email}`} aria-label="Email"><Mail size={17} /></a>
          </div>
        </div>
      </footer>

      <nav className="dock" aria-label="Mobile navigation">
        {nav.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => (isActive || (to === "/projects" && section === "projects") ? "active" : "")}>
            <Icon size={18} /><span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="skills" element={<SkillsPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="projects/:slug" element={<ProjectDetailPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
