import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { createInMemoryPhotoStore, openIndexedDbPhotoStore } from "./photos";
import type { PhotoStore, StoredPhoto } from "./photos";
import { openIndexedDbStore } from "./storage";

let n = 0;
const fresh = (): string => `cycle-in-photos-test-${String(++n)}`;

const photo = (id: string, x = 0.5): StoredPhoto => ({
  id,
  addedAt: `2026-12-13T10:0${String(id.length)}:00.000Z`,
  link: `https://example.test/${id}.jpg`,
  width: 2000,
  height: 1333,
  subject: { x, y: 0.4 },
  tone: { light: [250, 240, 230], dark: [10, 20, 30] },
});

async function contract(store: PhotoStore): Promise<void> {
  expect(await store.all()).toEqual([]);
  await store.put(photo("a"));
  await store.put(photo("bb"));
  expect((await store.all()).map((p) => p.id).sort()).toEqual(["a", "bb"]);
  // The subject is changed in place.
  await store.put(photo("a", 0.2));
  expect((await store.all()).find((p) => p.id === "a")?.subject).toEqual({ x: 0.2, y: 0.4 });
  expect(await store.all()).toHaveLength(2);
  await store.remove("a");
  expect((await store.all()).map((p) => p.id)).toEqual(["bb"]);
  await store.remove("missing"); // harmless
}

describe("photo store (ADR-0031)", () => {
  it("in memory keeps the contract", async () => {
    await contract(createInMemoryPhotoStore());
  });
  it("IndexedDB keeps the contract", async () => {
    await contract(await openIndexedDbPhotoStore(fresh()));
  });
  it("survives a reopen", async () => {
    const name = fresh();
    await (await openIndexedDbPhotoStore(name)).put(photo("keep"));
    expect((await (await openIndexedDbPhotoStore(name)).all()).map((p) => p.id)).toEqual(["keep"]);
  });
  it("is a database of its own: the event store never sees a photo", async () => {
    const photos = await openIndexedDbPhotoStore("cycle-in-photos");
    await photos.put(photo("p"));
    const events = await openIndexedDbStore("cycle-in");
    expect(await events.all()).toEqual([]);
  });
});
