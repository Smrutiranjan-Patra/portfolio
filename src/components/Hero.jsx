import "./Hero.css";
import { FiArrowDown, FiFileText } from "react-icons/fi";
import { portfolio } from "../data/portfolio";
import { TerminalWindow } from "./TerminalWindow";
import { PromptLine } from "./PromptLine";
import { useRotatingTypewriter } from "../hooks/useTypewriter";

// "SP" in the ANSI Shadow figlet font, for the neofetch panel.
const LOGO = [
  "███████╗██████╗ ",
  "██╔════╝██╔══██╗",
  "███████╗██████╔╝",
  "╚════██║██╔═══╝ ",
  "███████║██║     ",
  "╚══════╝╚═╝     ",
].join("\n");

const PALETTE = ["#ff5f57", "#febc2e", "#28c840", "#00e5ff", "#a78bfa", "#ff6b9a", "#e6edf3", "#7f8b99"];

const FOCUS = portfolio.hero.focusItems.map((item) => item.label);

export const Hero = ({ onResumeOpen }) => {
  const { hero, name, shell } = portfolio;
  const focus = useRotatingTypewriter(FOCUS);
  const availability = hero.focusItems[focus.index]?.availability ?? hero.availability;

  return (
    <section id="home" className="hero container" aria-labelledby="hero-title">
      <TerminalWindow title={`zsh — ${shell.user}@${shell.host}`} className="hero-term" tilt>
        <PromptLine command="whoami" start />

        <h1 id="hero-title" className="hero-name">
          <span className="gradient-text">{name}</span>
        </h1>
        <p className="hero-role">
          <span className="comment">{"// "}</span>
          {hero.eyebrow} <span className="comment">·</span> {hero.location}
        </p>

        <p className="hero-headline">{hero.headline}</p>

        <p className="hero-focus">
          <span className="comment">$ echo $FOCUS</span>
          <br />
          <span className="accent" aria-hidden="true">
            {focus.text}
            <span className="caret" />
          </span>
          <span className="visually-hidden">{FOCUS.join(", ")}</span>
        </p>

        <div className="hero-actions">
          <a className="btn btn-primary" href={`#${portfolio.sections.projects.id}`}>
            ./view-projects
            <FiArrowDown aria-hidden="true" />
          </a>
          <button type="button" className="btn btn-ghost" onClick={onResumeOpen}>
            <FiFileText aria-hidden="true" />
            cat resume.pdf
          </button>
        </div>

        <ul className="hero-flags" aria-label="Profiles">
          {hero.socialLinks.map((link) => {
            const external = link.href.startsWith("http");
            return (
              <li key={link.label}>
                <a
                  href={link.href}
                  {...(external ? { target: "_blank", rel: "noreferrer noopener" } : {})}
                >
                  --{link.label.toLowerCase()}
                </a>
              </li>
            );
          })}
        </ul>
      </TerminalWindow>

      <TerminalWindow title="neofetch" className="hero-fetch" tilt>
        <div className="fetch">
          <pre className="fetch-logo" aria-hidden="true">
            {LOGO}
          </pre>
          <dl className="fetch-info">
            <div className="fetch-head">
              <dt className="visually-hidden">user</dt>
              <dd>
                <span className="accent">{shell.user}</span>@<span className="accent">{shell.host}</span>
              </dd>
            </div>
            <div className="fetch-rule" aria-hidden="true" />
            {hero.fetch.map((row) => (
              <div className="fetch-row" key={row.key}>
                <dt>{row.key}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
            <div className="fetch-row">
              <dt>status</dt>
              <dd className="fetch-status">
                <span className="status-dot" aria-hidden="true" />
                {availability}
              </dd>
            </div>
          </dl>
        </div>

        <ul className="fetch-stats">
          {hero.stats.map((stat) => (
            <li key={stat.label}>
              <strong className="accent">{stat.value}</strong>
              <span>{stat.label}</span>
            </li>
          ))}
        </ul>

        <div className="fetch-palette" aria-hidden="true">
          {PALETTE.map((color) => (
            <span key={color} style={{ background: color }} />
          ))}
          <span style={{ background: "var(--accent)" }} />
        </div>
      </TerminalWindow>

      <a className="hero-scroll" href={`#${portfolio.sections.about.id}`} aria-label="Scroll to about">
        <span aria-hidden="true">scroll</span>
        <FiArrowDown aria-hidden="true" />
      </a>
    </section>
  );
};
