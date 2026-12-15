import "./PromptLine.css";
import { portfolio } from "../data/portfolio";
import { useInView } from "../hooks/useInView";
import { useTypewriter } from "../hooks/useTypewriter";

/**
 * `smrutiranjan@portfolio:~$ <command>`, typed out the first time it scrolls
 * into view. The full command is always in the accessible name, so screen
 * readers don't get the letter-by-letter version.
 */
export const PromptLine = ({ command, path = "~", start, className = "" }) => {
  const [ref, inView] = useInView();
  const { text, done } = useTypewriter(command, { start: start ?? inView, delay: 250 });
  const { user, host } = portfolio.shell;

  return (
    <p ref={ref} className={`prompt ${className}`.trim()}>
      <span className="visually-hidden">{`$ ${command}`}</span>
      <span aria-hidden="true">
        <span className="prompt-user">{`${user}@${host}`}</span>
        <span className="prompt-sep">:</span>
        <span className="prompt-path">{path}</span>
        <span className="prompt-sep">$ </span>
        <span className="prompt-cmd">{text}</span>
        {!done && <span className="caret" />}
      </span>
    </p>
  );
};
