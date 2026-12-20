/// <reference types="node" />
// ADR-0053: the copy left at an old address is the ordinary build with one tag added, naming the new
// one. `MOVED_TO=https://… pnpm build` makes it; without MOVED_TO the build has no tag and no notice.
// On the dev server, /cycle-in/?moved shows it.
import type { Plugin } from "vite";

const EXAMPLE = "https://ab-cycle-in.github.io/cycle-in/";

export const movedNotice = (): Plugin => ({
  name: "cycle-in-moved-notice",
  transformIndexHtml: (_html, { server, originalUrl }) => {
    const env = process.env["MOVED_TO"];
    const to = server === undefined ? env : originalUrl?.endsWith("?moved") === true ? (env ?? EXAMPLE) : undefined;
    if (to === undefined || to === "") return [];
    if (!to.startsWith("https://")) throw new Error(`MOVED_TO must be an https:// address, not ${to}`);
    return [{ tag: "meta", attrs: { name: "cycle-in-moved", content: to }, injectTo: "head" }];
  },
});
