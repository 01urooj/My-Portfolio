import { Link } from "react-router";
import { ArrowRight, ArrowUpRight, Brain, Cpu, Globe, Layers, Rocket, ScanFace } from "lucide-react";
import { profile, projects, skillGroups, toolbox } from "../data/portfolio";
import TechIcon from "../components/TechIcon";

const values = [
  { icon: Layers, title: "Full stack thinking", text: "I plan the interface, the API and the data together, so every part of an application fits." },
  { icon: Brain, title: "Curious about AI", text: "I enjoy exploring computer vision and voice technology through practical projects." },
  { icon: Rocket, title: "Shipping real projects", text: "I deploy my work so people can open it, use it and see it running." },
];

const areas = [
  { icon: Globe, title: "Web applications", text: "Booking platforms with sign-in, search and seat selection.", category: "Web App" },
  { icon: ScanFace, title: "AI & computer vision", text: "Face recognition and emotion detection from photos.", category: "AI & Vision" },
  { icon: Cpu, title: "Desktop AI", text: "A voice assistant that controls the PC and speaks back.", category: "Desktop AI" },
];

const toolkit = ["HTML", "CSS", "JavaScript", "Python", "Flask", "OpenCV", "NumPy", "Pandas", "Git", "VS Code"];

export default function AboutPage() {
  const liveCount = projects.filter((project) => project.live).length;
  const coreSkills = skillGroups.reduce((total, group) => total + group.skills.length, 0);
  const stats = [
    { value: projects.length, label: "Projects built" },
    { value: liveCount, label: "Live demos" },
    { value: coreSkills, label: "Core skills" },
    { value: toolbox.length, label: "Extended tools" },
  ];

  return (
    <div className="content-page about-page">
      <section className="about-intro">
        <div className="about-intro-copy reveal">
          <div className="eyebrow"><span className="eyebrow-line" />02 <i>/</i> About</div>
          <h1>The developer <br /><span className="gradient-text">behind the code.</span></h1>
          <p className="lead">I&apos;m {profile.name}, a full stack developer exploring Python, full stack development and AI. I enjoy turning ideas into complete, working applications.</p>
          <div className="about-intro-actions">
            <Link to="/skills" className="btn btn-primary">View my skills <ArrowRight size={17} /></Link>
          </div>
        </div>
      </section>

      <dl className="about-stats reveal delay-2">
        {stats.map((stat) => (
          <div key={stat.label}><dt>{String(stat.value).padStart(2, "0")}</dt><dd>{stat.label}</dd></div>
        ))}
      </dl>

      <section className="about-story-block">
        <div className="story-head">
          <div className="eyebrow"><span className="eyebrow-line" />My story</div>
          <h2 className="section-title">Building across the full stack</h2>
        </div>
        <div className="story-body">
          <p>I build complete applications: responsive interfaces with HTML, CSS and JavaScript, and backends with Python and Flask that handle REST APIs, authentication and database design.</p>
          <blockquote>I like seeing an idea become something people can actually open, use and rely on.</blockquote>
          <p>My projects range from seat reservation systems for airplanes and buses to AI tools that recognise cricket players, detect human emotions and respond to voice commands. My final year project, <Link to="/projects/face-emotion-detection">FaceIQ</Link>, detects emotions from single faces and group photos.</p>
        </div>
      </section>

      <section className="home-section">
        <div className="section-head">
          <div className="eyebrow"><span className="eyebrow-line" />What I&apos;ve built</div>
          <h2 className="section-title">Areas I work in</h2>
        </div>
        <div className="area-grid">
          {areas.map(({ icon: Icon, title, text, category }) => {
            const list = projects.filter((project) => project.category === category);
            return (
              <article className="glass area-card" key={title}>
                <div className="area-top"><span className="icon-orb"><Icon size={19} /></span><span className="area-count">{list.length} {list.length === 1 ? "project" : "projects"}</span></div>
                <h3>{title}</h3>
                <p>{text}</p>
                <ul className="area-projects">
                  {list.map((project) => (
                    <li key={project.slug}><Link to={`/projects/${project.slug}`}><span style={{ background: project.accent }} />{project.title}<ArrowUpRight size={14} /></Link></li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </section>

      <section className="home-section">
        <div className="section-head">
          <div className="eyebrow"><span className="eyebrow-line" />What I bring</div>
          <h2 className="section-title">How I approach my work</h2>
        </div>
        <div className="values-grid">
          {values.map(({ icon: Icon, title, text }, i) => (
            <article className="glass value-card" key={title}>
              <div className="area-top"><span className="icon-orb"><Icon size={19} /></span><span className="area-count">0{i + 1}</span></div>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="glass toolkit-panel home-section">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" />Toolkit</div>
          <h2>Technologies I use</h2>
        </div>
        <ul className="toolkit-list">
          {toolkit.map((name) => <li key={name} title={name}><TechIcon name={name} size="lg" /><span>{name}</span></li>)}
        </ul>
        <Link to="/skills" className="text-link">Explore all skills <ArrowUpRight size={15} /></Link>
      </section>
    </div>
  );
}
