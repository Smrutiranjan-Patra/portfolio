import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

/**
 * Type `text` out one character at a time once `start` is true.
 * Reduced motion skips straight to the full text.
 */
export const useTypewriter = (text, { start = true, speed = 38, delay = 0 } = {}) => {
  const reduce = usePrefersReducedMotion();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!start || reduce) {
      return undefined;
    }
    let index = 0;
    let timer = window.setTimeout(function tick() {
      index += 1;
      setCount(index);
      if (index < text.length) {
        timer = window.setTimeout(tick, speed);
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [text, start, speed, delay, reduce]);

  const shown = reduce ? text.length : count;
  return { text: text.slice(0, shown), done: shown >= text.length };
};

/**
 * Type each phrase, hold it, erase it, and move on to the next, forever.
 * Reduced motion shows the first phrase and stays put.
 */
export const useRotatingTypewriter = (phrases, { typeSpeed = 42, eraseSpeed = 22, hold = 2200 } = {}) => {
  const reduce = usePrefersReducedMotion();
  const [state, setState] = useState({ index: 0, length: 0, erasing: false });

  useEffect(() => {
    if (reduce || phrases.length === 0) {
      return undefined;
    }
    const phrase = phrases[state.index];
    let wait = state.erasing ? eraseSpeed : typeSpeed;
    let next;

    if (!state.erasing && state.length < phrase.length) {
      next = { ...state, length: state.length + 1 };
    } else if (!state.erasing) {
      wait = hold;
      next = { ...state, erasing: true };
    } else if (state.length > 0) {
      next = { ...state, length: state.length - 1 };
    } else {
      wait = 320;
      next = { index: (state.index + 1) % phrases.length, length: 0, erasing: false };
    }

    const timer = window.setTimeout(() => setState(next), wait);
    return () => window.clearTimeout(timer);
  }, [state, phrases, reduce, typeSpeed, eraseSpeed, hold]);

  if (reduce || phrases.length === 0) {
    return { index: 0, text: phrases[0] || "" };
  }
  return { index: state.index, text: phrases[state.index].slice(0, state.length) };
};
