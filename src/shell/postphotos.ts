/** Story W13 (ADR-0050): the photos of the post being written, already cleaned, so they're still
 * there if the phone drops the page. A database of their own, never in the log or a backup. */
export interface PostPhotoStore {
  put(id: string, blob: Blob): Promise<void>;
  get(id: string): Promise<Blob | undefined>;
  /** Remove every photo but these. */
  keepOnly(ids: ReadonlySet<string>): Promise<void>;
}

const STORE = "photos";

const done = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    r.onsuccess = () => {
      resolve(r.result);
    };
    r.onerror = () => {
      reject(r.error ?? new Error("IndexedDB request failed"));
    };
  });

export async function openPostPhotoStore(dbName = "cycle-in-post-photos"): Promise<PostPhotoStore> {
  const open = indexedDB.open(dbName, 1);
  open.onupgradeneeded = () => {
    open.result.createObjectStore(STORE);
  };
  const db = await done(open);
  const tx = (mode: IDBTransactionMode): IDBObjectStore => db.transaction(STORE, mode).objectStore(STORE);
  return {
    put: async (id, blob) => {
      await done(tx("readwrite").put(blob, id));
    },
    get: async (id) => {
      const v: unknown = await done(tx("readonly").get(id));
      return v instanceof Blob ? v : undefined;
    },
    keepOnly: async (ids) => {
      for (const k of await done(tx("readonly").getAllKeys())) {
        if (typeof k !== "string" || !ids.has(k)) await done(tx("readwrite").delete(k));
      }
    },
  };
}
