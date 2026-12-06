import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

// base precisa ser o nome do repositório no GitHub Pages (projeto).
export default defineConfig({
  base: "/Get-Quality/",
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") }
  }
});
