import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
// GitHub Pages project URL: https://<user>.github.io/<repo>/
export default defineConfig(({ mode }) => ({
  base: process.env.VERCEL ? "/" : mode === "production" ? "/fmp-reconhece/" : "/",
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "modern-face-api": path.resolve(__dirname, "./node_modules/modern-face-api/build/commonjs/index.js"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
}));
