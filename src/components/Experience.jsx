import "./Experience.css";
import { FiChevronRight } from "react-icons/fi";
import { portfolio } from "../data/portfolio";
import { SectionHead } from "./SectionHead";
import { TerminalWindow } from "./TerminalWindow";
import { Reveal } from "./Reveal";
import { shortHash } from "../lib/shortHash";

// git-style ref labels per kind of entry.
const refsFor = (entry) => {
  if (entry.current) return [{ text: "HEAD -> main", tone: "head" }];
  if (entry.kind === "ahead") return [{ text: "origin/feature/mca-ai-ml", tone: "branch" }];
  if (entry.kind === "origin") return [{ text: "tag: v0.1.0", tone: "tag" }];
  return [];
};

export const Experience = () => {
  const { journey, journeySection, achievements, achievementsSection, sections } = portfolio;
  // git log reads newest first.
  const commits = [...journey].reverse();

  return (
    <section id={sections.experience.id} className="section container" aria-labelledby="experience-title">
      <SectionHead
        id="experience-title"
        command={sections.experience.command}
        title={journeySection.headline}
        lede={journeySection.subheadline}
      />

      <ol className="gitlog">
        {commits.map((entry, index) => {
          const hash = shortHash(`${entry.title}${entry.period}`);
          const refs = refsFor(entry);
          return (
            <Reveal as="li" key={hash} delay={index * 60} className={`commit commit--${entry.kind}`}>
              <span className="commit-node" aria-hidden="true" />
              <article className="commit-card glass">
                <header className="commit-head">
                  <p className="commit-meta">
                    <span className="commit-hash">{hash}</span>
                    {refs.map((ref) => (
                      <span key={ref.text} className={`commit-ref commit-ref--${ref.tone}`}>
                        ({ref.text})
                      </span>
                    ))}
                    <span className="commit-date">{entry.period}</span>
                  </p>
                  <h3>{entry.title}</h3>
                  <p className="commit-place">{entry.place}</p>
                </header>

                <p className="commit-body">{entry.narrative}</p>

                {entry.points.length > 0 && (
                  <details className="commit-diff" open={entry.current}>
                    <summary>
                      <FiChevronRight aria-hidden="true" />
                      <span>
                        git show --stat <span className="comment">({entry.points.length} changes)</span>
                      </span>
                    </summary>
                    <ul>
                      {entry.points.map((point) => (
                        <li key={point}>
                          <span className="diff-plus" aria-hidden="true">
                            +
                          </span>
                          {point}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </article>
            </Reveal>
          );
        })}
      </ol>

      <Reveal>
        <TerminalWindow title="achievements.log" className="achievements">
          <p className="ach-title">
            <span className="comment"># </span>
            {achievementsSection.headline}
            <span className="comment"> — {achievementsSection.subheadline}</span>
          </p>
          <ul>
            {achievements.map((line) => (
              <li key={line}>
                <span className="ach-ok">[ OK ]</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </TerminalWindow>
      </Reveal>
    </section>
  );
};
