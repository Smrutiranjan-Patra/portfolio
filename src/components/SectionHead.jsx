import { PromptLine } from "./PromptLine";

/**
 * A section's opening: the command that "opens" it, then its headline. It sits
 * on its own glass panel, because the 3D scene passes behind it.
 */
export const SectionHead = ({ command, title, lede, id }) => (
  <header className="section-head glass">
    <PromptLine command={command} />
    <h2 id={id} className="gradient-text">
      {title}
    </h2>
    {lede && <p className="lede">{lede}</p>}
  </header>
);
