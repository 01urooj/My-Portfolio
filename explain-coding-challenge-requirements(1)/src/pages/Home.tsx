import { Link } from "react-router";
import { ArrowRight, ArrowUpRight, Code2, Database, Mail, Radio, ScanFace } from "lucide-react";
import { profile, projects, skillGroups } from "../data/portfolio";
import AnimatedName from "../components/AnimatedName";
import TechIcon from "../components/TechIcon";
import { Github, Linkedin } from "../components/BrandIcons";

const stack = ["HTML", "CSS", "JavaScript", "Python", "Flask", "OpenCV", "NumPy", "Pandas", "Git", "VS Code"];

const services = [
  { icon: Code2, title: "Frontend development", text: "Responsive, accessible interfaces built with clean HTML, CSS and JavaScript.", skills: skillGroups[0].skills },
  { icon: Database, title: "Backend & APIs", text: "Python and Flask applications with REST APIs, secure login and well-structured databases.", skills: skillGroups[1].skills },
  { icon: ScanFace, title: "AI & computer vision", text: "Recognition and emotion detection tools that turn images into useful results.", skills: ["OpenCV", "NumPy", "Pandas", "face-api.js"] },
];

const process = [
  { step: "01", title: "Understand", text: "Clarify the goal, the users and the features that matter most." },
  { step: "02", title: "Design & build", text: "Create the interface and the backend together so every part fits." },
  { step: "03", title: "Ship & refine", text: "Deploy the project, test it in the browser and keep improving it." },
];

export default function HomePage() {
  const live = projects.filter((project) => project.live);
  const featured = projects.find((project) => project.slug === "face-emotion-detection")!;

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-copy reveal">
          <div className="status-pill"><span className="pulse" /> Full Stack Developer</div>
          <p className="hero-hello">Hello, I&apos;m</p>
          <AnimatedName />
          <p className="hero-role">Building web experiences, Python backends <br className="desktop-break" />and AI vision tools.</p>
          <p className="hero-text">I design and develop complete applications, from responsive interfaces to the Flask APIs and databases behind them.</p>
          <div className="hero-actions">
            <Link to="/projects" className="btn btn-primary">Explore my projects <ArrowRight size={17} /></Link>
            <Link to="/contact" className="btn btn-ghost">Get in touch</Link>
          </div>
          <div className="hero-meta">
            <dl className="hero-stats">
              <div><dt>{projects.length}</dt><dd>Projects</dd></div>
              <div><dt>{live.length}</dt><dd>Live demos</dd></div>
              <div><dt>Web + AI</dt><dd>Focus</dd></div>
            </dl>
            <div className="hero-socials" aria-label="Profiles">
              <a href={profile.github} target="_blank" rel="noreferrer" aria-label="GitHub"><Github size={17} /></a>
              <a href={profile.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin size={17} /></a>
              <a href={`mailto:${profile.email}`} aria-label="Email"><Mail size={17} /></a>
            </div>
          </div>
        </div>
        <a href="#work" className="scroll-cue" aria-label="Scroll to my work"><span /></a>
      </section>

      <section className="stack-strip reveal delay-2" aria-label="Technologies I work with">
        <p>Technologies I work with</p>
        <div className="marquee">
          <div className="marquee-track">
            {[...stack, ...stack].map((name, i) => (
              <span className="marquee-item" key={`${name}-${i}`} aria-hidden={i >= stack.length}>
                <TechIcon name={name} />{name}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="home-section" id="work">
        <div className="section-head">
          <div className="eyebrow"><span className="eyebrow-line" />What I do</div>
          <h2 className="section-title">From interface to intelligence</h2>
          <p>I work across the full stack, so the design, the logic and the data are built to work together.</p>
        </div>
        <div className="service-grid">
          {services.map(({ icon: Icon, title, text, skills }, i) => (
            <article className="glass service-card" key={title}>
              <div className="service-top"><span className="icon-orb"><Icon size={19} /></span><span className="service-num">0{i + 1}</span></div>
              <h3>{title}</h3>
              <p>{text}</p>
              <ul className="mini-tags">{skills.map((skill) => <li key={skill}>{skill}</li>)}</ul>
            </article>
          ))}
        </div>
      </section>

      <section className="home-section">
        <div className="section-head row">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" />Selected work</div>
            <h2 className="section-title">Projects I&apos;ve built</h2>
          </div>
          <Link to="/projects" className="btn btn-ghost small">View all projects <ArrowRight size={16} /></Link>
        </div>

        <Link to={`/projects/${featured.slug}`} className="featured-card" style={{ ["--accent" as string]: featured.accent }}>
          <div className="featured-shot"><img src={featured.image} alt={`${featured.title} screenshot`} loading="lazy" /></div>
          <div className="featured-body">
            <span className="featured-label">Final year project · {featured.category}</span>
            <h3>{featured.title}</h3>
            <p className="featured-name">{featured.name}</p>
            <p>{featured.summary}</p>
            <ul className="mini-tags">{featured.stack.map((tag) => <li key={tag}>{tag}</li>)}</ul>
            <span className="text-link">Read case study <ArrowUpRight size={15} /></span>
          </div>
        </Link>

        <div className="mission-strip">
          {live.map((project) => (
            <Link key={project.slug} to={`/projects/${project.slug}`} className="mission-card" style={{ ["--accent" as string]: project.accent }}>
              <div className="mission-shot">
                <img src={project.image} alt={`${project.title} screenshot`} loading="lazy" />
                <span className="project-status live"><Radio size={12} /> Live demo</span>
              </div>
              <div className="mission-meta">
                <span>{project.category}</span>
                <strong>{project.title}</strong>
                <small>{project.summary}</small>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-section">
        <div className="section-head">
          <div className="eyebrow"><span className="eyebrow-line" />How I work</div>
          <h2 className="section-title">A simple, focused process</h2>
        </div>
        <ol className="process">
          {process.map((item) => (
            <li key={item.step}><span>{item.step}</span><h3>{item.title}</h3><p>{item.text}</p></li>
          ))}
        </ol>
      </section>
    </div>
  );
}
