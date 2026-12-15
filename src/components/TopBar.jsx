import "./TopBar.css";
import { useEffect, useState } from "react";
import { FiMenu, FiX } from "react-icons/fi";
import { portfolio } from "../data/portfolio";
import { ACCENTS } from "../lib/accent";
import { useActiveSection } from "../hooks/useActiveSection";

const NAV = Object.values(portfolio.sections);

export const TopBar = ({ accent, onAccentChange, onResumeOpen }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const active = useActiveSection(NAV.map((item) => item.id));
  const { user } = portfolio.shell;

  // Close the mobile menu with Escape, like any other popover.
  useEffect(() => {
    if (!menuOpen) {
      return undefined;
    }
    const onKey = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <header className="topbar">
      <nav className="topbar-inner glass" aria-label="Primary">
        <a className="topbar-brand" href="#home" aria-label={`${portfolio.name}, back to top`}>
          <span className="topbar-brand-glyph" aria-hidden="true">
            &gt;_
          </span>
          <span className="topbar-brand-text">
            ~/<span className="accent">{user}</span>
          </span>
        </a>

        <ul id="primary-nav" className={`topbar-links ${menuOpen ? "is-open" : ""}`}>
          {NAV.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                aria-current={active === item.id ? "location" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                <span className="topbar-link-prefix" aria-hidden="true">
                  ./
                </span>
                {item.nav}
              </a>
            </li>
          ))}
        </ul>

        <div className="topbar-tools">
          <div className="accent-picker" role="group" aria-label="Colour scheme">
            {Object.entries(ACCENTS).map(([name, scheme]) => (
              <button
                key={name}
                type="button"
                className="accent-swatch"
                style={{ "--swatch": scheme.primary }}
                aria-label={scheme.label}
                aria-pressed={accent === name}
                title={scheme.label}
                onClick={() => onAccentChange(name)}
              />
            ))}
          </div>

          <button type="button" className="btn btn-ghost topbar-resume" onClick={onResumeOpen}>
            resume.pdf
          </button>

          <button
            type="button"
            className="topbar-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="primary-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <FiX aria-hidden="true" /> : <FiMenu aria-hidden="true" />}
          </button>
        </div>
      </nav>
    </header>
  );
};
