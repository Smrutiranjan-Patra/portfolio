import { useInView } from "../hooks/useInView";

/** Wraps content in the shared rise-in entrance animation (see .reveal). */
export const Reveal = ({ as: Tag = "div", delay = 0, className = "", style, children, ...rest }) => {
  const [ref, inView] = useInView();
  return (
    <Tag
      ref={ref}
      className={`reveal ${className}`.trim()}
      data-visible={inView}
      style={{ ...style, "--delay": `${delay}ms` }}
      {...rest}
    >
      {children}
    </Tag>
  );
};
