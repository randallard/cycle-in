// Story W15 (ADR-0053): what's left to do at an old address before its data can be cleared. Pure.

/** The new address from the page's tag, or undefined where there's none, or it isn't an https: one. */
export function movedAddress(content: string | null | undefined): string | undefined {
  if (content === null || content === undefined) return undefined;
  try {
    const u = new URL(content);
    return u.protocol === "https:" ? u.href : undefined;
  } catch {
    return undefined;
  }
}

/** The photos' backup: still being read, none to back up, some not in a backup, or all in one. */
export type PhotosBackup = "loading" | "none" | "due" | "done";

export interface MoveFacts {
  /** Events a person made (`changeCount`). */
  changes: number;
  /** How many of them aren't in a backup. */
  notBackedUp: number;
  photos: PhotosBackup;
  /** A post is being written: it's in neither backup until it's saved or published. */
  unfinishedPost: boolean;
}

export interface Move {
  /** Nothing of the person's is here. */
  empty: boolean;
  dataDone: boolean;
  /** Everything here is in a backup, so this copy may be cleared. */
  canClear: boolean;
}

export function moveState(f: MoveFacts): Move {
  const dataDone = f.notBackedUp === 0;
  const empty = f.changes === 0 && f.photos === "none" && !f.unfinishedPost;
  return { empty, dataDone, canClear: !empty && dataDone && !f.unfinishedPost && (f.photos === "none" || f.photos === "done") };
}
