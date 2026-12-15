import "./About.css";
import { FiCheck } from "react-icons/fi";
import { portfolio } from "../data/portfolio";
import { SectionHead } from "./SectionHead";
import { TerminalWindow } from "./TerminalWindow";
import { Reveal } from "./Reveal";

const STAGES = ["model", "build", "offload", "ship"];

export const About = () => {
  const { about, sections } = portfolio;

  return (
    <section id={sections.about.id} className="section container" aria-labelledby="about-title">
      <SectionHead id="about-title" command={sections.about.command} title={about.headline} lede={about.subheadline} />

      <div className="about-grid">
        <Reveal>
          <TerminalWindow title="about.md" className="about-doc">
            <p className="md-heading">
              <span className="comment"># </span>whoami --verbose
            </p>
            <p className="about-text">{about.description}</p>
          </TerminalWindow>
        </Reveal>

        <ul className="about-metrics">
          {about.metrics.map((metric, index) => (
            <Reveal as="li" key={metric.label} delay={index * 80} className="metric glass">
              <strong>{metric.value}</strong>
              <span>{metric.label}</span>
            </Reveal>
          ))}
        </ul>
      </div>

      <ul className="about-highlights">
        {about.highlights.map((item, index) => (
          <Reveal as="li" key={item.title} delay={index * 90}>
            <TerminalWindow
              as="article"
              tilt
              title={`${item.number}_${item.title.toLowerCase().replace(/[^a-z0-9]+/g, "_")}.md`}
              className="highlight"
            >
              <h3>
                <span className="accent">{item.number}</span> {item.title}
              </h3>
              <p className="muted">{item.description}</p>
            </TerminalWindow>
          </Reveal>
        ))}
      </ul>

      <Reveal>
        <TerminalWindow title=".github/workflows/how-i-work.yml" className="pipeline">
          <ol className="pipeline-stages">
            {about.workflow.map((step, index) => (
              <li key={step.title} className="stage">
                <div className="stage-head">
                  <span className="stage-check" aria-hidden="true">
                    <FiCheck />
                  </span>
                  <span className="stage-name">
                    <span className="comment">job:</span> {STAGES[index] ?? `step-${index + 1}`}
                  </span>
                </div>
                <h3>{step.title}</h3>
                <p className="muted">{step.description}</p>
              </li>
            ))}
          </ol>
        </TerminalWindow>
      </Reveal>
    </section>
  );
};
