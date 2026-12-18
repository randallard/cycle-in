// Story O14 (ADR-0048): changing an item's category, and bringing the time it logged along.
import type { ItemState, State } from "./types";

type MoveInput =
  | { kind: "item-recategorized"; itemId: string; category: string; subCategory?: string }
  | { kind: "log-corrected"; targetEntryId: string; patch: { category: string } };

/** What the item logged that's still in its category: what "bring it along" would move. Removed
 * entries are included, so putting one back later finds it beside the rest. */
export function entriesToMove(state: Pick<State, "logEntries" | "removedEntries">, item: ItemState): string[] {
  return [...state.logEntries, ...state.removedEntries]
    .filter((e) => e.itemId === item.id && e.category === item.category)
    .map((e) => e.id);
}

/** The events that put `item` in `category`, keeping its sub-category. None when it's there. */
export function moveItem(
  state: Pick<State, "logEntries" | "removedEntries">,
  item: ItemState,
  category: string,
  bringTime: boolean
): MoveInput[] {
  if (category === item.category) return [];
  return [
    {
      kind: "item-recategorized",
      itemId: item.id,
      category,
      ...(item.subCategory !== undefined && item.subCategory !== category ? { subCategory: item.subCategory } : {}),
    },
    ...(bringTime
      ? entriesToMove(state, item).map((targetEntryId): MoveInput => ({ kind: "log-corrected", targetEntryId, patch: { category } }))
      : []),
  ];
}
