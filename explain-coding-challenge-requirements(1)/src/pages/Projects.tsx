import { useState } from "react";
import { Link } from "react-router";
import { ArrowUpRight, Radio } from "lucide-react";
import { Github } from "../components/BrandIcons";
import PageHeader from "../components/PageHeader";
import { projects } from "../data/portfolio";

const filters = ["All", "Web App", "AI & Vision", "Desktop AI"] as const;

export default function ProjectsPage() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const visible = filter === "All" ? projects : projects.filter((project) => project.category === filter);

  return (
    <div className="content-page">
      <PageHeader index="04" label="Projects" title={<>Missions I&apos;ve <span className="gradient-text">launched.</span></>}>
        Real projects with live demos and source code. Select a project to explore it in detail.
      </PageHeader>

      <div className="filter-row reveal delay-1" role="group" aria-label="Filter projects">
        {filters.map((item) => (
          <button key={item} type="button" className={filter === item ? "active" : ""} aria-pressed={filter === item} onClick={() => setFilter(item)}>
            {item}<span>{item === "All" ? projects.length : projects.filter((p) => p.category === item).length}</span>
          </button>
        ))}
      </div>

      <div className="project-grid">
        {visible.map((project, i) => (
          <article className="project-card reveal" style={{ ["--accent" as string]: project.accent, animationDelay: `${120 + i * 80}ms` }} key={project.slug}>
            <Link to={`/projects/${project.slug}`} className="project-shot" aria-label={`Open ${project.title} details`}>
              <img src={project.image} alt={`${project.title} screenshot`} loading="lazy" />
              <span className={`project-status ${project.live ? "live" : ""}`}>{project.live ? <><Radio size={12} /> Live demo</> : <><Github size={12} /> Source code</>}</span>
            </Link>
            <div className="project-body">
              <div className="project-kicker"><span>{String(projects.indexOf(project) + 1).padStart(2, "0")}</span>{project.category}</div>
              <h2><Link to={`/projects/${project.slug}`}>{project.title}</Link></h2>
              <p className="project-name">{project.name}</p>
              <p>{project.summary}</p>
              <ul className="tag-list">{project.stack.slice(0, 4).map((tag) => <li key={tag}>{tag}</li>)}</ul>
              <div className="project-links">
                <Link to={`/projects/${project.slug}`} className="text-link">View details <ArrowUpRight size={15} /></Link>
                {project.live && <a href={project.live} target="_blank" rel="noreferrer" className="text-link muted">Live demo <ArrowUpRight size={15} /></a>}
                <a href={project.repo} target="_blank" rel="noreferrer" className="text-link muted">Code <ArrowUpRight size={15} /></a>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
