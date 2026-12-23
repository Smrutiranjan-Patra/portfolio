import "./ChatWidget.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiCornerDownLeft, FiSquare, FiTrash2, FiX, FiRotateCw } from "react-icons/fi";
import { portfolio } from "../data/portfolio";
import { askChatbot, ChatError, chatMode } from "./chatClient";

const MAX_INPUT = 500;
let nextId = 0;
const makeId = () => `m${(nextId += 1)}`;

const ChatLine = ({ message, botName, onRetry }) => {
  const isUser = message.role === "user";
  const streaming = message.status === "streaming";
  return (
    <div
      className={`chat-line chat-line--${message.role} ${message.status === "error" ? "is-error" : ""}`}
      aria-busy={streaming || undefined}
    >
      <span className="chat-who" aria-hidden="true">
        {isUser ? "you@visitor:~$" : `${botName} ›`}
      </span>
      <span className="visually-hidden">{isUser ? "You:" : `${botName}:`}</span>
      <p className="chat-text">
        {message.content}
        {streaming && !message.content && (
          <span className="chat-thinking">
            thinking<span className="chat-thinking-dots" aria-hidden="true" />
          </span>
        )}
        {streaming && message.content && <span className="caret" aria-hidden="true" />}
      </p>
      {message.status === "error" && (
        <button type="button" className="chat-retry" onClick={() => onRetry(message)}>
          <FiRotateCw aria-hidden="true" /> retry
        </button>
      )}
    </div>
  );
};

/**
 * The chat window. Rendered only when REACT_APP_CHATBOT_ENABLED=true (see
 * App.jsx), and loaded as its own chunk so it costs nothing otherwise.
 */
const ChatWidget = () => {
  const { chat } = portfolio;
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  const abortRef = useRef(null);
  const logRef = useRef(null);
  const inputRef = useRef(null);
  const launcherRef = useRef(null);

  const close = useCallback(() => {
    setOpen(false);
    launcherRef.current?.focus();
  }, []);

  // Focus the prompt on open; cancel any in-flight answer on unmount.
  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);
  useEffect(() => () => abortRef.current?.abort(), []);

  // Keep the newest line in view.
  useEffect(() => {
    const log = logRef.current;
    if (log) {
      log.scrollTop = log.scrollHeight;
    }
  }, [messages]);

  const update = (id, patch) =>
    setMessages((list) => list.map((message) => (message.id === id ? { ...message, ...patch } : message)));

  const clear = () => {
    abortRef.current?.abort();
    setMessages([]);
    setInput("");
    inputRef.current?.focus();
  };

  const send = async (raw, previous = messages) => {
    const question = raw.trim().slice(0, MAX_INPUT);
    if (!question || busy) {
      return;
    }
    if (question === "/clear") {
      clear();
      return;
    }

    const user = { id: makeId(), role: "user", content: question, status: "done" };
    const bot = { id: makeId(), role: "assistant", content: "", status: "streaming", question };
    // Failed turns are not sent back to the model as context.
    const history = [...previous.filter((m) => m.status === "done"), user];

    setMessages([...previous, user, bot]);
    setInput("");
    setBusy(true);

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const reply = await askChatbot({
        messages: history,
        signal: controller.signal,
        onToken: (text) => update(bot.id, { content: text }),
      });
      update(bot.id, { content: reply, status: "done" });
    } catch (error) {
      if (error.name === "AbortError") {
        update(bot.id, { status: "done" });
      } else {
        update(bot.id, {
          status: "error",
          // The backend's own reason (e.g. "Rusty could not answer right now") when it
          // gave one; otherwise the request never got an answer at all.
          content:
            (error instanceof ChatError && error.userMessage) ||
            "Couldn't reach the chat service. Check your connection and try again.",
        });
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setBusy(false);
    }
  };

  // Retry: drop the failed exchange and ask the same question again.
  const retry = (failed) => {
    const index = messages.findIndex((m) => m.id === failed.id);
    send(failed.question, messages.slice(0, Math.max(index - 1, 0)));
  };

  const onKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send(input);
    }
  };

  return (
    <div className="chat">
      <section
        id="chat-panel"
        className="chat-panel term glass"
        role="dialog"
        aria-labelledby="chat-title"
        hidden={!open}
        onKeyDown={(event) => event.key === "Escape" && close()}
      >
        <div className="term-bar">
          <span className="term-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <h2 id="chat-title" className="term-title">
            {chat.botName}
            <span className={`chat-mode chat-mode--${chatMode}`}>{chatMode === "live" ? "online" : "local mode"}</span>
          </h2>
          <span className="term-actions">
            <button type="button" className="chat-icon-btn" onClick={clear} aria-label="Clear conversation" title="Clear (/clear)">
              <FiTrash2 aria-hidden="true" />
            </button>
            <button type="button" className="chat-icon-btn" onClick={close} aria-label="Close chat">
              <FiX aria-hidden="true" />
            </button>
          </span>
        </div>

        <div ref={logRef} className="chat-log" role="log" aria-live="polite" aria-label="Conversation">
          <ChatLine message={{ role: "assistant", content: chat.welcome, status: "done" }} botName={chat.botName} />

          {messages.length === 0 && (
            <div className="chat-suggestions">
              <p className="comment"># try asking</p>
              {chat.suggestions.map((suggestion) => (
                <button key={suggestion} type="button" className="chat-suggestion" onClick={() => send(suggestion)}>
                  <span className="accent" aria-hidden="true">
                    $
                  </span>{" "}
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          {messages.map((message) => (
            <ChatLine key={message.id} message={message} botName={chat.botName} onRetry={retry} />
          ))}
        </div>

        <form
          className="chat-form"
          onSubmit={(event) => {
            event.preventDefault();
            send(input);
          }}
        >
          <span className="chat-ps1" aria-hidden="true">
            ❯
          </span>
          <label htmlFor="chat-input" className="visually-hidden">
            {chat.inputPlaceholder}
          </label>
          <textarea
            id="chat-input"
            ref={inputRef}
            rows={1}
            value={input}
            maxLength={MAX_INPUT}
            placeholder={chat.inputPlaceholder}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={onKeyDown}
          />
          {busy ? (
            <button type="button" className="chat-send" onClick={() => abortRef.current?.abort()} aria-label="Stop answering">
              <FiSquare aria-hidden="true" />
            </button>
          ) : (
            <button type="submit" className="chat-send" disabled={!input.trim()} aria-label="Send">
              <FiCornerDownLeft aria-hidden="true" />
            </button>
          )}
        </form>
        <p className="chat-disclaimer">{chat.disclaimer}</p>
      </section>

      <button
        ref={launcherRef}
        type="button"
        className="chat-launcher glass"
        // The visible text is hidden on small screens, so name the button here.
        aria-label={open ? "Close chat" : chat.launcherLabel}
        aria-expanded={open}
        aria-controls="chat-panel"
        onClick={() => (open ? close() : setOpen(true))}
      >
        {open ? (
          <FiX aria-hidden="true" className="chat-launcher-icon" />
        ) : (
          <span className="chat-launcher-glyph" aria-hidden="true">
            &gt;_
          </span>
        )}
        <span className="chat-launcher-text">{open ? "close" : chat.launcherLabel}</span>
        {!open && <span className="chat-launcher-ping" aria-hidden="true" />}
      </button>
    </div>
  );
};

export default ChatWidget;
