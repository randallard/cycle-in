import "fake-indexeddb/auto";
import { expect, it } from "vitest";
import { openPostPhotoStore } from "./postphotos";

it("keeps a post's photos across a reopen, and only those asked for", async () => {
  const a = await openPostPhotoStore("pp-test");
  await a.put("one", new Blob(["1"]));
  await a.put("two", new Blob(["2"]));
  const b = await openPostPhotoStore("pp-test");
  expect(await (await b.get("one"))?.text()).toBe("1");
  await b.keepOnly(new Set(["two"]));
  expect(await b.get("one")).toBeUndefined();
  expect(await (await b.get("two"))?.text()).toBe("2");
});
