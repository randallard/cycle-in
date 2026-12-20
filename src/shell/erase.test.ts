import "fake-indexeddb/auto";
import { afterEach, expect, it, vi } from "vitest";
import { eraseCycleIn } from "./erase";
import { openPostPhotoStore } from "./postphotos";
import { openIndexedDbStore } from "./storage";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("clears cycle-in's log and settings, even while open, and leaves another site's alone", async () => {
  const settings: Record<string, string> = { "cycle-in.backup": "x", "cycle-in.what-next": "y", "other-site": "z" };
  Object.defineProperty(settings, "removeItem", {
    value: (k: string) => {
      Reflect.deleteProperty(settings, k);
    },
  });
  vi.stubGlobal("localStorage", settings);
  const store = await openIndexedDbStore();
  await store.append({ id: "e1", at: "2026-12-20T10:00:00.000Z", v: 1, kind: "site-set", repo: "https://github.com/a/b" });
  const other = await openIndexedDbStore("other-site");
  await other.append({ id: "e2", at: "2026-12-20T10:00:00.000Z", v: 1, kind: "site-set", repo: "https://github.com/a/b" });

  await eraseCycleIn();
  expect(await store.all()).toEqual([]);
  expect(await other.all()).toHaveLength(1);
  expect(Object.keys(settings)).toEqual(["other-site"]);
  // The post photos' database wasn't there before, and still opens as new.
  expect(await (await openPostPhotoStore()).ids()).toEqual([]);
});
