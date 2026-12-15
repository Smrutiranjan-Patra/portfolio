import { useEffect, useRef } from "react";

/**
 * Pointer-driven 3D tilt. Writes --rx / --ry (degrees) and --gx / --gy (glare
 * position, %) onto the element; the CSS decides what to do with them.
 *
 * Skipped for touch pointers and reduced motion, where tilting is either
 * impossible or unwelcome.
 */
export const useTilt = ({ max = 6 } = {}) => {
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) {
      return undefined;
    }
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!finePointer || reduce) {
      return undefined;
    }

    let frame = 0;
    const onMove = (event) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = node.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width;
        const y = (event.clientY - box.top) / box.height;
        node.style.setProperty("--ry", `${((x - 0.5) * 2 * max).toFixed(2)}deg`);
        node.style.setProperty("--rx", `${((0.5 - y) * 2 * max).toFixed(2)}deg`);
        node.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
        node.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
        node.dataset.tilting = "true";
      });
    };
    const onLeave = () => {
      cancelAnimationFrame(frame);
      node.style.setProperty("--rx", "0deg");
      node.style.setProperty("--ry", "0deg");
      delete node.dataset.tilting;
    };

    node.addEventListener("pointermove", onMove);
    node.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      node.removeEventListener("pointermove", onMove);
      node.removeEventListener("pointerleave", onLeave);
    };
  }, [max]);

  return ref;
};
