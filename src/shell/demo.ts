// Story J2 (ADR-0081): whether this device is in demo mode. A setting of this browser, never in the log.
const DEMO_KEY = "cycle-in.demo";

export function isDemo(): boolean {
  try {
    return localStorage.getItem(DEMO_KEY) === "on";
  } catch {
    return false;
  }
}

/** Whether it took: a browser that keeps nothing can't be in demo mode, and has to say so. */
export function setDemo(on: boolean): boolean {
  try {
    if (on) localStorage.setItem(DEMO_KEY, "on");
    else localStorage.removeItem(DEMO_KEY);
  } catch {
    return false;
  }
  return isDemo() === on;
}

/** Another tab turned it on or off: this one follows at once, so none is left showing everything. */
export function onDemoChange(then: () => void): void {
  window.addEventListener("storage", (e) => {
    if (e.key === DEMO_KEY || e.key === null) then();
  });
}
