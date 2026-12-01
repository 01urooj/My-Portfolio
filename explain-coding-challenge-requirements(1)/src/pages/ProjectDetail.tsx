import { Link, Navigate, useParams } from "react-router";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Globe } from "lucide-react";
import { Github } from "../components/BrandIcons";
import { projects } from "../data/portfolio";

export default function ProjectDetailPage() {
  const { slug } = useParams();
  const index = projects.findIndex((project) => project.slug === slug);
  if (index < 0) return <Navigate to="/projects" replace />;
  const project = projects[index];
  const next = projects[(index + 1) % projects.length];

  return (
    <div className="content-page detail" style={{ ["--accent" as string]: project.accent }}>
      <Link to="/projects" className="back-link reveal"><ArrowLeft size={15} /> All projects</Link>

      <header className="detail-header reveal">
        <div className="eyebrow"><span className="eyebrow-line" />Mission {String(index + 1).padStart(2, "0")} <i>/</i> {project.category}</div>
        <h1>{project.title}</h1>
        <p className="detail-name">{project.name}</p>
        <div className="detail-actions">
          {project.live && <a href={project.live} target="_blank" rel="noreferrer" className="btn btn-primary"><Globe size={17} /> Open live demo</a>}
          <a href={project.repo} target="_blank" rel="noreferrer" className={`btn ${project.live ? "btn-ghost" : "btn-primary"}`}><Github size={17} /> View source code</a>
        </div>
      </header>

      <figure className="detail-shot reveal delay-1">
        <div className="browser-bar"><span /><span /><span /><em>{project.live ? project.live.replace(/^https:\/\//, "").replace(/\/$/, "") : project.repo.replace("https://", "")}</em></div>
        <img src={project.image} alt={`${project.title} main screen`} />
      </figure>

      <div className="detail-grid">
        <section className="glass detail-overview reveal delay-2">
          <h2>Overview</h2>
          <p>{project.description}</p>
          <h3>Highlights</h3>
          <ul className="check-list">{project.highlights.map((item) => <li key={item}><Check size={15} />{item}</li>)}</ul>
        </section>
        <aside className="glass detail-side reveal delay-3">
          <h2>Built with</h2>
          <ul className="tag-list large">{project.stack.map((tag) => <li key={tag}>{tag}</li>)}</ul>
          <div className="detail-links">
            {project.live && <a href={project.live} target="_blank" rel="noreferrer">Live demo <ArrowUpRight size={15} /></a>}
            <a href={project.repo} target="_blank" rel="noreferrer">GitHub repository <ArrowUpRight size={15} /></a>
          </div>
        </aside>
      </div>

      {project.gallery && (
        <section className="gallery reveal delay-3">
          {project.gallery.map((item) => (
            <figure key={item.caption}><img src={item.src} alt={item.caption} loading="lazy" /><figcaption>{item.caption}</figcaption></figure>
          ))}
        </section>
      )}

      <Link to={`/projects/${next.slug}`} className="next-project glass">
        <span>Next mission</span>
        <strong>{next.title}</strong>
        <ArrowRight size={20} />
      </Link>
    </div>
  );
}
