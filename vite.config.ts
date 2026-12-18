import { defineConfig } from "vite";

export default defineConfig({
  base: process.env.VINTAGE_BASE || "/",
});
