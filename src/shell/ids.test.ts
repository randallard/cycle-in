import { afterEach, describe, expect, it, vi } from "vitest";
import { newId } from "./ids";

const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("newId", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is a version-4 UUID in a secure context", () => {
    vi.stubGlobal("isSecureContext", true);
    expect(newId()).toMatch(V4);
  });

  it("is still a version-4 UUID, and unique, where randomUUID isn't available (plain http)", () => {
    vi.stubGlobal("isSecureContext", false);
    const ids = Array.from({ length: 2000 }, () => newId());
    for (const id of ids) expect(id).toMatch(V4);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
