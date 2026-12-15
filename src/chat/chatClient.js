import { config } from "../config";
import { localReply } from "./localResponder";

/** Only the last few turns are sent, to keep requests small. */
const MAX_HISTORY = 12;

/** "live" talks to REACT_APP_CHATBOT_API_URL; "local" answers from site content. */
export const chatMode = config.chatbot.apiUrl ? "live" : "local";

export class ChatError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ChatError";
    this.status = status;
  }
}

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

/** Local mode: reveal the canned answer a few words at a time, like a stream. */
const streamLocal = async (reply, { signal, onToken }) => {
  await wait(450, signal);
  const words = reply.split(/(\s+)/);
  let text = "";
  for (const word of words) {
    text += word;
    onToken?.(text);
    if (word.trim()) {
      await wait(16, signal);
    }
  }
  return text;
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
 * `onToken(textSoFar)` is called as text arrives; `signal` cancels.
 */
export const askChatbot = async ({ messages, signal, onToken }) => {
  const history = messages.slice(-MAX_HISTORY).map(({ role, content }) => ({ role, content }));

  if (chatMode === "local") {
    return streamLocal(localReply(history[history.length - 1]?.content ?? ""), { signal, onToken });
  }

  const response = await fetch(config.chatbot.apiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/plain" },
    body: JSON.stringify({ messages: history }),
    signal,
  });

  if (!response.ok) {
    throw new ChatError(`The chat service answered ${response.status}.`, response.status);
  }

  const type = response.headers.get("content-type") || "";
  if (type.includes("application/json")) {
    const data = await response.json();
    if (typeof data?.reply !== "string" || !data.reply.trim()) {
      throw new ChatError("The chat service sent an empty reply.");
    }
    onToken?.(data.reply);
    return data.reply;
  }

  // Plain text, read as a stream so long answers appear as they are written.
  if (!response.body) {
    const text = await response.text();
    onToken?.(text);
    return text;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    text += decoder.decode(value, { stream: true });
    onToken?.(text);
  }
  text += decoder.decode();
  if (!text.trim()) {
    throw new ChatError("The chat service sent an empty reply.");
  }
  return text;
};
