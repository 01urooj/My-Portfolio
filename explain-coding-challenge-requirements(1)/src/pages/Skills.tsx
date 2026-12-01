import { useState } from "react";
import { Monitor, Server } from "lucide-react";
import PageHeader from "../components/PageHeader";
import TechIcon from "../components/TechIcon";
import { skillGroups, toolbox } from "../data/portfolio";
import type { ToolCategory } from "../data/portfolio";

const filters: ("All" | ToolCategory)[] = ["All", "Frontend", "Backend", "Data", "AI / Vision", "Tooling"];
const icons = { frontend: Monitor, backend: Server };

export default function SkillsPage() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const tools = filter === "All" ? toolbox : toolbox.filter((tool) => tool.category === filter);

  return (
    <div className="content-page">
      <PageHeader index="03" label="Skills" title={<>My <span className="gradient-text">tech universe.</span></>}>
        The languages, frameworks and tools I use to build from the interface to the database.
      </PageHeader>

      <div className="skill-groups">
        {skillGroups.map((group, i) => {
          const Icon = icons[group.id as keyof typeof icons];
          return (
            <section className={`glass skill-group reveal delay-${i + 1}`} key={group.id}>
              <div className="skill-group-head">
                <span className="icon-orb"><Icon size={19} /></span>
                <div><h2>{group.title}</h2><p>{group.note}</p></div>
                <span className="count">{String(group.skills.length).padStart(2, "0")}</span>
              </div>
              <ul className="skill-orbit">
                {group.skills.map((skill, n) => (
                  <li key={skill} style={{ animationDelay: `${n * 70}ms` }}><TechIcon name={skill} />{skill}</li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <section className="toolbox reveal delay-3">
        <div className="section-row">
          <div><div className="eyebrow"><span className="eyebrow-line" />Extended toolbox</div><h2 className="section-title">More tools I work with</h2></div>
        </div>
        <div className="filter-row" role="group" aria-label="Filter tools">
          {filters.map((item) => (
            <button key={item} type="button" className={filter === item ? "active" : ""} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>
          ))}
        </div>
        <div className="tool-grid">
          {tools.map((tool) => (
            <article className="tool-card" key={tool.name}>
              <TechIcon name={tool.name} size="lg" />
              <div><strong>{tool.name}</strong><small>{tool.category}</small></div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
