/// <reference types="node" />
import { defineConfig, devices } from "@playwright/test";

// ADR-0019: against the built site (`pnpm e2e` builds first), Chromium only. A spare port, so a
// local run never touches Ryan's dev server and gets its own IndexedDB origin.
const PORT = Number(process.env["E2E_PORT"] ?? 4318);
const CI = Boolean(process.env["CI"]);

export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.e2e.ts",
  fullyParallel: true,
  forbidOnly: CI,
  // No retries: a flaky test is a bug in the test, and a retry would hide it.
  retries: 0,
  reporter: CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://127.0.0.1:${String(PORT)}/cycle-in/`,
    trace: "retain-on-failure",
    // Story M6's fade redraws the whole screen behind blurred panels, which is slow with no graphics
    // chip and timed out other tests. The fade's own test turns motion back on.
    contextOptions: { reducedMotion: "reduce" },
  },
  // The app is dark-first and follows the OS theme, so every check runs in both.
  projects: [
    { name: "light", use: { colorScheme: "light" } },
    { name: "dark", use: { colorScheme: "dark" } },
    // Android Chrome's engine at a phone's size and density, with touch. On an iPhone every
    // browser is WebKit, so this is where Android's layout gets checked. GPU compositing (on
    // SwiftShader) as a real phone has: headless Chromium's software path drops backdrop-filter at
    // any density above 1, which loses ADR-0032's frosting where no real phone would.
    {
      name: "pixel",
      use: {
        ...devices["Pixel 7"],
        colorScheme: "light",
        launchOptions: { args: ["--enable-gpu", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
      },
    },
  ],
  webServer: {
    command: `pnpm exec vite preview --port ${String(PORT)} --strictPort --host 127.0.0.1`,
    url: `http://127.0.0.1:${String(PORT)}/cycle-in/`,
    reuseExistingServer: !CI,
  },
});
