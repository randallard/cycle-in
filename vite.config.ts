import { defineConfig } from "vite";
import { contentSecurityPolicy } from "./csp.ts";

export default defineConfig({
  // Project Pages site (https://randallard.github.io/cycle-in/) — every
  // asset path needs this prefix, or the deployed build 404s on everything
  // but index.html.
  base: "/cycle-in/",
  plugins: [contentSecurityPolicy()],
  // Let the dev server answer on the tailnet name (tailscale serve fronts
  // :5173), so Ryan can check a change from his phone.
  server: { allowedHosts: [".ts.net"] },
});
