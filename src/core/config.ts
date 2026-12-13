import type { Weekday } from "./time";

/**
 * User-tunable preferences, in one place so a fork can change them easily
 * (the fork-and-configure goal, 2026-07-10). Everything downstream takes
 * these as parameters — nothing in the core reads a global.
 */
export interface CycleConfig {
  /** Maximum entries on the choices list (Ryan: config value, default 10). */
  maxOptions: number;
  /** First day of the week for weekly cadences and rollups.
   * 0 = Sunday … 6 = Saturday. Default Monday (Ryan's pick, 2026-07-08). */
  weekStartsOn: Weekday;
  /** branching-video's player page, which a video practised in the QuickStart (story O3) opens
   * through its `?v=` link. A fork that hosts its own branching-video points this at it. */
  playerBase: string;
  /** How many days before its due date a dated one-off comes to the front of the board, when the
   * item doesn't set its own (story B3, ADR-0027). 0 means only on the day itself. */
  dueSoonDays: number;
}

export const DEFAULT_CONFIG: CycleConfig = {
  maxOptions: 10,
  weekStartsOn: 1,
  playerBase: "https://randallard.github.io/branching-video/player.html",
  dueSoonDays: 3,
};
