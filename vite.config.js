import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import devFunctions from "./netlify/devFunctions.js";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), devFunctions()],
  build: {
    rollupOptions: {
      output: {
        // Split heavy vendors into their own long-cached chunks
        manualChunks: {
          react: ["react", "react-dom", "react-dom/client", "react-router-dom"],
          motion: ["framer-motion"],
          gsap: ["gsap"],
        },
      },
    },
  },
});
