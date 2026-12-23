import { config } from "../config";
import { localReply } from "./localResponder";

/** Only the last few turns are sent, to keep requests small. */
const MAX_HISTORY = 12;

/** "live" talks to REACT_APP_CHATBOT_API_URL; "local" answers from site content. */
export const chatMode = config.chatbot.apiUrl ? "live" : "local";

/**
 * A failure the chat window can explain. `userMessage`, when set, is shown to
 * the visitor in place of the generic "couldn't reach" line.
 */
export class ChatError extends Error {
  constructor(message, { status, userMessage } = {}) {
    super(message);
    this.name = "ChatError";
    this.status = status;
    this.userMessage = userMessage;
  }
}

/** Longest error text from the backend that is shown as is. */
const MAX_ERROR_LENGTH = 300;

/**
 * The backend's own explanation of a failed request, if it gave one:
 * FastAPI's { "detail": "..." }, { "error": "..." } / { "message": "..." },
 * or a short plain-text body. Validation errors (a list) and HTML error pages
 * are not shown.
 */
const readErrorMessage = async (response) => {
  try {
    const type = response.headers.get("content-type") || "";
    let message = "";
    if (type.includes("application/json")) {
      const data = await response.json();
      message = [data?.detail, data?.error, data?.message].find((value) => typeof value === "string") || "";
    } else if (type.includes("text/plain")) {
      message = await response.text();
    }
    message = message.trim();
    return message && message.length <= MAX_ERROR_LENGTH ? message : undefined;
  } catch {
    return undefined;
  }
};

const abortError = () => new DOMException("The request was aborted.", "AbortError");

const wait = (ms, signal) =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(abortError());
      },
      { once: true }
    );
  });

/** Typing speed: characters shown per animation frame (~60 a second), so 2 is ~120 chars/s. */
const CHARS_PER_FRAME = 2;
/** When the stream gets ahead, show the backlog within about this many frames (~0.75 s). */
const CATCH_UP_FRAMES = 45;

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Show text as if it is being typed. `push(textSoFar)` sets what has arrived;
 * the display follows it a few characters per frame, faster when it falls
 * behind, so it never lags far behind the stream. `finish(fullText)` resolves
 * once everything is on screen. Reduced motion shows text as soon as it arrives.
 */
const createTypewriter = (onToken, signal) => {
  const instant = prefersReducedMotion();
  let target = "";
  let shown = 0;
  let finished = false;
  let frame = 0;
  let resolveDone;
  let rejectDone;
  const done = new Promise((resolve, reject) => {
    resolveDone = resolve;
    rejectDone = reject;
  });
  done.catch(() => {}); // a cancelled reply that nobody awaited is not an error

  const tick = () => {
    frame = 0;
    const backlog = target.length - shown;
    if (backlog > 0) {
      shown += instant ? backlog : Math.min(backlog, Math.max(CHARS_PER_FRAME, Math.ceil(backlog / CATCH_UP_FRAMES)));
      // Don't stop between the two halves of an emoji.
      const code = target.charCodeAt(shown - 1);
      if (code >= 0xd800 && code <= 0xdbff && shown < target.length) {
        shown += 1;
      }
      onToken?.(target.slice(0, shown));
    }
    if (shown < target.length) {
      frame = requestAnimationFrame(tick);
    } else if (finished) {
      resolveDone(target);
    }
  };
  const schedule = () => {
    if (!frame) {
      frame = requestAnimationFrame(tick);
    }
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  signal?.addEventListener(
    "abort",
    () => {
      stop();
      rejectDone(abortError());
    },
    { once: true }
  );

  return {
    push(text) {
      target = text;
      schedule();
    },
    finish(text = target) {
      target = text;
      finished = true;
      schedule();
      return done;
    },
    /** Stop typing for good, e.g. because the request failed and an error is shown instead. */
    cancel: stop,
  };
};

/**
 * Send the conversation and resolve with the assistant's full reply.
 *
 * Backend contract (see README.md, "Chatbot"):
 *   POST REACT_APP_CHATBOT_API_URL
 *   body: { "messages": [{ "role": "user" | "assistant", "content": "..." }] }
 *   200 with either
 *     - Content-Type: application/json  →  { "reply": "..." }
 *     - any text type                   →  the reply as a (optionally streamed) text body
 *
 * However it arrives, the reply is typed out on screen. `onToken(textSoFar)` is
 * called as each character appears; `signal` cancels.
 */
export const askChatbot = async ({ messages, signal, onToken }) => {
  const history = messages.slice(-MAX_HISTORY).map(({ role, content }) => ({ role, content }));
  const typewriter = createTypewriter(onToken, signal);

  try {
    if (chatMode === "local") {
      await wait(450, signal);
      return await typewriter.finish(localReply(history[history.length - 1]?.content ?? ""));
    }

    const response = await fetch(config.chatbot.apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "text/plain, application/json" },
      body: JSON.stringify({ messages: history }),
      signal,
    });

    if (!response.ok) {
      throw new ChatError(`The chat service answered ${response.status}.`, {
        status: response.status,
        userMessage: await readErrorMessage(response),
      });
    }

    const type = response.headers.get("content-type") || "";
    if (type.includes("application/json")) {
      const data = await response.json();
      if (typeof data?.reply !== "string" || !data.reply.trim()) {
        throw new ChatError("The chat service sent an empty reply.", {
          userMessage: "The chat service sent an empty reply. Please try again.",
        });
      }
      return await typewriter.finish(data.reply);
    }

    // Plain text, read as a stream so the answer starts appearing while it is written.
    if (!response.body) {
      return await typewriter.finish(await response.text());
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let text = "";
    for (;;) {
      let chunk;
      try {
        chunk = await reader.read();
      } catch (error) {
        // The connection dropped part-way: the backend failed while writing.
        if (error.name === "AbortError" || !text) {
          throw error;
        }
        throw new ChatError("The reply stream broke off.", {
          userMessage: "The answer was cut off part-way. Please try again.",
        });
      }
      const { done, value } = chunk;
      if (done) {
        break;
      }
      text += decoder.decode(value, { stream: true });
      typewriter.push(text);
    }
    text += decoder.decode();
    if (!text.trim()) {
      throw new ChatError("The chat service sent an empty reply.", {
          userMessage: "The chat service sent an empty reply. Please try again.",
        });
    }
    return await typewriter.finish(text);
  } catch (error) {
    typewriter.cancel();
    throw error;
  }
};
