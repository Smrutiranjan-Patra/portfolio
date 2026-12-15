/**
 * Build-time configuration, read once from environment variables.
 *
 * Everything here is inlined into the client bundle by Vite, so it is public.
 * Never put secrets (API keys, tokens) in a REACT_APP_ or VITE_ variable.
 */
const env = import.meta.env;

export const config = {
  emailjs: {
    serviceId: env.REACT_APP_EMAILJS_SERVICE_ID,
    templateId: env.REACT_APP_EMAILJS_TEMPLATE_ID,
    publicKey: env.REACT_APP_EMAILJS_PUBLIC_KEY,
  },
  chatbot: {
    // Set in vite.config.js from REACT_APP_CHATBOT_ENABLED. A compile-time
    // constant: when false, the chat code is dropped from the build entirely.
    enabled: __CHATBOT_ENABLED__,
    // Your backend endpoint. Empty means "local mode": answers come from the
    // site's own content, which is handy for demos and UI work.
    apiUrl: (env.REACT_APP_CHATBOT_API_URL || "").trim(),
  },
};

export const isEmailConfigured = () =>
  Boolean(config.emailjs.serviceId && config.emailjs.templateId && config.emailjs.publicKey);
