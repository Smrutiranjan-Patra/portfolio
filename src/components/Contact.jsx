import "./Contact.css";
import { useRef, useState } from "react";
import emailjs from "@emailjs/browser";
import { FiCornerDownLeft } from "react-icons/fi";
import { portfolio } from "../data/portfolio";
import { config, isEmailConfigured } from "../config";
import { SectionHead } from "./SectionHead";
import { TerminalWindow } from "./TerminalWindow";
import { Reveal } from "./Reveal";

const STATUS_TONE = { sending: "pending", sent: "ok", error: "error", unconfigured: "error" };

const jsonKey = (label) => label.toLowerCase().replace(/[^a-z0-9]+/g, "_");

export const Contact = () => {
  const { contact, sections } = portfolio;
  const formRef = useRef(null);
  const [status, setStatus] = useState("idle");

  const messages = {
    sending: contact.form.sendingMessage,
    sent: contact.form.successMessage,
    error: contact.form.errorMessage,
    unconfigured: contact.form.notConfiguredMessage,
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!isEmailConfigured()) {
      setStatus("unconfigured");
      return;
    }
    setStatus("sending");
    try {
      await emailjs.sendForm(config.emailjs.serviceId, config.emailjs.templateId, formRef.current, {
        publicKey: config.emailjs.publicKey,
      });
      formRef.current.reset();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };

  // contact.json: the direct links rendered as a JSON document.
  const entries = [
    ...contact.links.map((link) => ({
      key: link.href.startsWith("mailto:") ? "email" : link.href.startsWith("tel:") ? "phone" : "location",
      value: link.label,
      href: link.href,
      external: link.external,
    })),
    { key: jsonKey(contact.noteTitle), value: contact.note },
  ];

  return (
    <section id={sections.contact.id} className="section container" aria-labelledby="contact-title">
      <SectionHead id="contact-title" command={sections.contact.command} title={contact.headline} lede={contact.subheadline} />

      <div className="contact-grid">
        <Reveal>
          <TerminalWindow title="contact.sh — interactive" className="contact-term">
            <form ref={formRef} className="contact-form" onSubmit={onSubmit}>
              <label className="field">
                <span className="field-label">
                  <span className="accent">?</span> {contact.form.nameLabel.toLowerCase()}:
                </span>
                <input type="text" name="user_name" autoComplete="name" required placeholder={contact.form.namePlaceholder} />
              </label>
              <label className="field">
                <span className="field-label">
                  <span className="accent">?</span> {contact.form.emailLabel.toLowerCase()}:
                </span>
                <input type="email" name="user_email" autoComplete="email" required placeholder={contact.form.emailPlaceholder} />
              </label>
              <label className="field">
                <span className="field-label">
                  <span className="accent">?</span> {contact.form.messageLabel.toLowerCase()}:
                </span>
                <textarea name="message" rows={5} required placeholder={contact.form.messagePlaceholder} />
              </label>

              <div className="contact-submit">
                <button type="submit" className="btn btn-primary" disabled={status === "sending"}>
                  {contact.form.submitLabel.toLowerCase().replace(/\s+/g, "-")}
                  <FiCornerDownLeft aria-hidden="true" />
                </button>
              </div>

              <p className={`contact-status contact-status--${STATUS_TONE[status] ?? "idle"}`} role="status" aria-live="polite">
                {status !== "idle" && (
                  <>
                    <span aria-hidden="true">
                      {status === "sending" ? "[ .. ] " : status === "sent" ? "[ OK ] " : "[FAIL] "}
                    </span>
                    {messages[status]}
                  </>
                )}
              </p>
            </form>
          </TerminalWindow>
        </Reveal>

        <Reveal delay={120}>
          <TerminalWindow title={contact.directTitle} className="contact-json">
            <pre className="json">
              <span className="json-punct">{"{"}</span>
              {entries.map((entry, index) => (
                <span className="json-line" key={entry.key}>
                  {"\n  "}
                  <span className="json-key">&quot;{entry.key}&quot;</span>
                  <span className="json-punct">: </span>
                  {entry.href ? (
                    <a
                      className="json-string json-link"
                      href={entry.href}
                      {...(entry.external ? { target: "_blank", rel: "noreferrer noopener" } : {})}
                    >
                      &quot;{entry.value}&quot;
                    </a>
                  ) : (
                    <span className="json-string">&quot;{entry.value}&quot;</span>
                  )}
                  {index < entries.length - 1 && <span className="json-punct">,</span>}
                </span>
              ))}
              {"\n"}
              <span className="json-punct">{"}"}</span>
            </pre>
          </TerminalWindow>
        </Reveal>
      </div>
    </section>
  );
};
