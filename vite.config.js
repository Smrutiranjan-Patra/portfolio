import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // Keep the existing REACT_APP_* variable names working in .env and on the host.
  envPrefix: ["VITE_", "REACT_APP_"],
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
    }),
  ],
  build: {
    // Same output folder as Create React App, so deploy settings stay valid.
    outDir: "build",
    // Don't publish source maps of the site's code.
    sourcemap: false,
  },
});
