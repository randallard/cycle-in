import "./ui/style.css";
import { createInMemoryPhotoStore, openIndexedDbPhotoStore } from "./shell/photos";
import { createInMemoryStore, openIndexedDbStore } from "./shell/storage";
import { startApp } from "./ui/app";
import { startBackdrop } from "./ui/backdrop";

async function main(): Promise<void> {
  // Real IndexedDB store (persists across reloads); in-memory only where
  // IndexedDB doesn't exist. First run shows the empty state — no demo
  // seeding anymore now that items can be added in the UI.
  const idb = typeof indexedDB !== "undefined";
  const store = idb ? await openIndexedDbStore() : createInMemoryStore();
  // Story M1: photos keep a database of their own (ADR-0031).
  const photos = idb ? await openIndexedDbPhotoStore() : createInMemoryPhotoStore();
  const backdrop = await startBackdrop(photos);
  const app = document.querySelector<HTMLDivElement>("#app");
  if (app) await startApp(store, app, backdrop);
}

void main();
