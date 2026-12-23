import "./Projects.css";
import { FiArrowUpRight, FiGithub, FiChevronRight } from "react-icons/fi";
import { portfolio } from "../data/portfolio";
import { SectionHead } from "./SectionHead";
import { TerminalWindow } from "./TerminalWindow";
import { Reveal } from "./Reveal";

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export const Projects = () => {
  const { projects, projectsSection, sections } = portfolio;

  return (
    <section id={sections.projects.id} className="section container" aria-labelledby="projects-title">
      <SectionHead
        id="projects-title"
        command={sections.projects.command}
        title={projectsSection.headline}
        lede={projectsSection.subheadline}
      />

      <ul className="projects">
        {projects.map((project, index) => (
          <Reveal as="li" key={project.name} delay={index * 120}>
            <TerminalWindow
              as="article"
              tilt
              title={`~/projects/${slug(project.name)}`}
              className="project"
              aria-labelledby={`project-${slug(project.name)}`}
            >
              <div className="project-media">
                {/* 16:9 to match .project-media; CSS sizes it, these only reserve the box. */}
                <img
                  src={project.image}
                  alt={project.imageAlt}
                  width="1600"
                  height="900"
                  loading="lazy"
                  decoding="async"
                />
                <div className="project-badges">
                  <span className="tag">{project.label || projectsSection.label}</span>
                  {project.status && <span className="tag tag--plain">{project.status}</span>}
                </div>
              </div>

              <div className="project-content">
                <p className="project-type comment">{`// ${project.type} · ${project.role}`}</p>
                <h3 id={`project-${slug(project.name)}`}>{project.name}</h3>
                <p className="project-outcome">{project.outcome}</p>

                <ul className="project-tech" aria-label="Built with">
                  {project.tech.map((tech) => (
                    <li key={tech} className="tag tag--plain">
                      {tech}
                    </li>
                  ))}
                </ul>

                <details className="project-more">
                  <summary>
                    <FiChevronRight aria-hidden="true" />
                    {projectsSection.detailLabel}
                  </summary>
                  <p className="muted">{project.description}</p>
                  <ul className="project-features">
                    {project.features.map((feature) => (
                      <li key={feature}>{feature}</li>
                    ))}
                  </ul>
                </details>

                <div className="project-links">
                  {project.live && (
                    <a className="btn btn-primary" href={project.live} target="_blank" rel="noreferrer noopener">
                      {projectsSection.liveLabel}
                      <FiArrowUpRight aria-hidden="true" />
                      <span className="visually-hidden">(opens in a new tab)</span>
                    </a>
                  )}
                  {project.repo && (
                    <a className="btn btn-ghost" href={project.repo} target="_blank" rel="noreferrer noopener">
                      <FiGithub aria-hidden="true" />
                      {projectsSection.repoLabel}
                      <span className="visually-hidden">(opens in a new tab)</span>
                    </a>
                  )}
                </div>
              </div>
            </TerminalWindow>
          </Reveal>
        ))}
      </ul>
    </section>
  );
};
