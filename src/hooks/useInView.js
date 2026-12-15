import { useEffect, useRef, useState } from "react";

/**
 * Report when an element scrolls into view. With `once`, it stays true after
 * the first time, which is what entrance animations want.
 */
export const useInView = ({ once = true, rootMargin = "0px 0px -12% 0px", threshold = 0.12 } = {}) => {
  const ref = useRef(null);
  // Without IntersectionObserver there is nothing to wait for: show it.
  const [inView, setInView] = useState(() => typeof IntersectionObserver === "undefined");

  useEffect(() => {
    const node = ref.current;
    if (!node) {
      return undefined;
    }
    if (typeof IntersectionObserver === "undefined") {
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          if (once) {
            observer.disconnect();
          }
        } else if (!once) {
          setInView(false);
        }
      },
      { rootMargin, threshold }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [once, rootMargin, threshold]);

  return [ref, inView];
};
