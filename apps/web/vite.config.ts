import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5180,
  },
  // workspace 包直接指向 TS 源码，交给 Vite 处理
  optimizeDeps: {
    exclude: ["@maguanovel/core", "@maguanovel/ui"],
  },
});
