import "./Footer.css";
import { portfolio } from "../data/portfolio";

/** A vim / tmux style status line. */
export const Footer = () => (
  <footer className="statusline container">
    <div className="statusline-inner glass">
      <span className="sl-mode">NORMAL</span>
      <span className="sl-branch">git:main</span>
      <span className="sl-file">© {new Date().getFullYear()} {portfolio.name}</span>
      <span className="sl-right">
        <span>react · three.js</span>
        <span>utf-8</span>
        <a href="#home">↑ top</a>
      </span>
    </div>
  </footer>
);
