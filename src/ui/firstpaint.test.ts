// Story M6: index.html paints the ground colour before any file has loaded. It can't read the
// stylesheet's variables that early, so this holds the two in step.
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), "utf8");

it("index.html's first colours are the stylesheet's grounds, dark then light", () => {
  const first = [...read("../../index.html").matchAll(/html \{ background: (#[0-9a-f]{6}); \}/g)].map((m) => m[1]);
  const grounds = [...read("./style.css").matchAll(/--ground: (#[0-9a-f]{6});/g)].map((m) => m[1]);
  expect(first).toHaveLength(2);
  expect(first).toEqual(grounds);
});
