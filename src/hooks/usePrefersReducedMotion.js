import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

const subscribe = (callback) => {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
};

const getSnapshot = () => window.matchMedia(QUERY).matches;

/** True when the visitor has asked the OS for less motion. Live-updating. */
export const usePrefersReducedMotion = () => useSyncExternalStore(subscribe, getSnapshot, () => false);
