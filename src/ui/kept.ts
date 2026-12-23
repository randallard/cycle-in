// Story O15: the page that says where your things are kept, and, just as plainly, what leaves this
// device and when. Opened from the QuickStart's welcome and every page's footer.
import { esc } from "./format";

/** Every file that reaches the network, and what for. A test reads the source and fails when a new
 * one appears, so this page can't fall behind the code. */
export const KEPT_NETWORK: readonly { readonly file: string; readonly what: string }[] = [
  {
    file: "src/shell/github.ts",
    what: "<b>GitHub</b>, only if you've given this device a key for your public site: to publish a post you've previewed, to check the key when you add it, and to ask how a published post's build went. If you share items with someone, also the private repo you chose for that: it gets those items with their how-tos, and what you do on them, and a category's name if you share all of it, and nothing else. Everyone who can open that repo can read them, and GitHub keeps a copy.",
  },
  {
    file: "src/shell/openverse.ts",
    what: "<b>Openverse</b>, when you search for a background photo: it gets the words you search for.",
  },
  {
    file: "src/shell/images.ts",
    what: "<b>The address you paste</b>, when you add a background photo from the web: cycle-in fetches that one picture.",
  },
  {
    file: "src/ui/backdrop.ts",
    what: "<b>cycle-in's own address</b>, for its example background photos. Nothing of yours is sent.",
  },
];

export function keptHtml(dateStr: string): string {
  return `
      <div class="board kept">
        <div class="top">
          <h1><a href="#">cycle-in</a></h1>
          <span class="date">${esc(dateStr)} · where it's kept</span>
          <nav><a href="#" data-kept-back>← back</a></nav>
        </div>
        <section class="panel" aria-labelledby="kept-title">
          <header><h2 id="kept-title">Where your things are kept</h2></header>
          <p><b>Everything you put in cycle-in stays in this browser, on this device.</b> Your items, check-ins, times, notes and photos are never sent to cycle-in or anyone else. There's no cycle-in account and no cycle-in server: the app is a web page, and it keeps your things in this browser's own storage.</p>
          <h3>Your backups are yours</h3>
          <p>A backup is a file you make, and it goes only where you send it: your email, a folder you choose, another device. Moving to another device is importing that file there. Nobody else holds a copy.</p>
          <p class="sub">Clearing this browser's data for this site, or losing the device, loses what's here. That's why cycle-in reminds you to back up.</p>
          <h3>What does leave this device, and only when you ask</h3>
          <ul class="kept-list">
            <li><b>A post you publish</b> goes to your public site, where anyone can read it. You see exactly what it holds before anything goes, and nothing else from cycle-in goes with it.</li>
            ${KEPT_NETWORK.map((n) => `<li>${n.what}</li>`).join("\n            ")}
            <li><b>A backup you send</b> goes through your phone's share sheet or your own mail app, only to where you send it.</li>
          </ul>
          <p class="sub">A key you give this device for publishing stays on this device only: it's never in your backups or your posts.</p>
        </section>
      </div>`;
}
