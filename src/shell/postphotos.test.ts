import "fake-indexeddb/auto";
import { expect, it } from "vitest";
import { openPostPhotoStore } from "./postphotos";

it("keeps a post's photos across a reopen, and lets go of those removed", async () => {
  const a = await openPostPhotoStore("pp-test");
  await a.put("one", new Blob(["1"]));
  await a.put("two", new Blob(["2"]));
  const b = await openPostPhotoStore("pp-test");
  expect(await (await b.get("one"))?.text()).toBe("1");
  expect(await b.ids()).toEqual(["one", "two"]);
  await b.remove(["one", "never there"]);
  expect(await b.ids()).toEqual(["two"]);
  expect(await b.get("one")).toBeUndefined();
  expect(await (await b.get("two"))?.text()).toBe("2");
});
