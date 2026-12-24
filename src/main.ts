import "./ui/style.css";
import { createInMemoryPhotoStore, openIndexedDbPhotoStore } from "./shell/photos";
import { openPostPhotoStore } from "./shell/postphotos";
import { isDemo, onDemoChange } from "./shell/demo";
import { createInMemoryStore, openIndexedDbStore } from "./shell/storage";
import { startApp } from "./ui/app";
import { startBackdrop } from "./ui/backdrop";
import { DEMO_BAR } from "./ui/demo";

async function main(): Promise<void> {
  // Real IndexedDB store (persists across reloads); in-memory only where
  // IndexedDB doesn't exist. First run shows the empty state — no demo
  // seeding anymore now that items can be added in the UI.
  const idb = typeof indexedDB !== "undefined";
  // Story J2 (ADR-0081): read once, before anything is drawn. Switching it loads the page again.
  const demo = isDemo();
  onDemoChange(() => {
    location.reload();
  });
  if (demo) {
    const bar = document.createElement("aside");
    bar.className = "demo-bar";
    bar.setAttribute("aria-label", "Demo mode");
    bar.innerHTML = DEMO_BAR;
    document.body.prepend(bar);
  }
  // Story M1: photos keep a database of their own (ADR-0031). Story M6: the board doesn't wait for them.
  const backdrop = startBackdrop(idb ? openIndexedDbPhotoStore() : Promise.resolve(createInMemoryPhotoStore()), demo);
  const store = idb ? await openIndexedDbStore() : createInMemoryStore();
  const app = document.querySelector<HTMLDivElement>("#app");
  if (app) await startApp(store, app, backdrop, idb ? openPostPhotoStore().catch(() => undefined) : undefined, demo);
}

void main();
