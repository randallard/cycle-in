// ADR-0052: what the built page may run, show and connect to. GitHub Pages can't send it as a
// header, so it goes in a <meta> tag, first in the head. The dev server has none: Vite's reloading
// needs inline code.
import type { Plugin } from "vite";

export const POLICY = [
  "default-src 'none'",
  // Only our own script files: nothing inline, nothing from another address.
  "script-src 'self'",
  // Category colours and bar widths are style attributes.
  "style-src 'self' 'unsafe-inline'",
  // A background can be a pasted link or a search result, from any site.
  "img-src 'self' blob: https:",
  "connect-src 'self' https:",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

export const contentSecurityPolicy = (): Plugin => ({
  name: "cycle-in-content-security-policy",
  apply: "build",
  transformIndexHtml: () => [
    { tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: POLICY }, injectTo: "head-prepend" },
  ],
});
