import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// Keep the existing REACT_APP_* variable names working in .env and on the host.
const ENV_PREFIXES = ["VITE_", "REACT_APP_"];

export default defineConfig(({ mode }) => {
  // .env files plus real environment variables (e.g. set on the host).
  const env = loadEnv(mode, process.cwd(), ENV_PREFIXES);

  return {
    envPrefix: ENV_PREFIXES,
    define: {
      // A true compile-time constant, so `__CHATBOT_ENABLED__ ? … : null` is
      // folded away and a disabled chatbot leaves no code in the build.
      __CHATBOT_ENABLED__: JSON.stringify(env.REACT_APP_CHATBOT_ENABLED === "true"),
    },
    plugins: [
      react(),
      VitePWA({
        strategies: "injectManifest",
        srcDir: "src",
        filename: "service-worker.js",
        // public/manifest.json is served as-is and registration is done in
        // src/serviceWorkerRegistration.js, so the plugin does neither.
        manifest: false,
        injectRegister: false,
        injectManifest: {
          // Lazy chunks only some visitors need: the 3D scene (skipped on
          // low-power devices), the chatbot, and pdf.js (only when the resume
          // is opened). src/service-worker.js caches them at runtime instead
          // of everyone pre-downloading them.
          globIgnores: ["**/gridScene-*.js", "**/ChatWidget-*", "**/pdf-*.js", "**/pdf.worker*"],
        },
      }),
    ],
    build: {
      // Same output folder as Create React App, so deploy settings stay valid.
      outDir: "build",
      // Don't publish source maps of the site's code.
      sourcemap: false,
    },
  };
});
