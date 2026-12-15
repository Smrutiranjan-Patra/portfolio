import "./TerminalWindow.css";
import { useTilt } from "../hooks/useTilt";

/**
 * The core visual primitive: a frosted-glass terminal window with a title bar.
 *
 * `tilt` gives it a subtle pointer-driven 3D tilt; `as` sets the outer element
 * so a window can be an <article>, <section> or <form> where that is the
 * right semantic.
 */
export const TerminalWindow = ({
  title,
  as: Tag = "div",
  tilt = false,
  className = "",
  bodyClassName = "",
  actions = null,
  children,
  ...rest
}) => {
  const tiltRef = useTilt({ max: 5 });

  return (
    <Tag
      ref={tilt ? tiltRef : undefined}
      className={`term glass ${tilt ? "term--tilt" : ""} ${className}`.trim()}
      {...rest}
    >
      <div className="term-bar">
        <span className="term-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        {title && <span className="term-title">{title}</span>}
        {actions && <span className="term-actions">{actions}</span>}
      </div>
      <div className={`term-body ${bodyClassName}`.trim()}>{children}</div>
      {tilt && <span className="term-glare" aria-hidden="true" />}
    </Tag>
  );
};
