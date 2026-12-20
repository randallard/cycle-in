/** The photos of posts, already cleaned: the one being written (story W13, ADR-0050), so they're
 * still there if the phone drops the page, and saved ones (story W10, ADR-0051). A database of their
 * own, never in the log; saved posts' photos go in the photos backup. */
export interface PostPhotoStore {
  put(id: string, blob: Blob): Promise<void>;
  get(id: string): Promise<Blob | undefined>;
  ids(): Promise<string[]>;
  remove(ids: readonly string[]): Promise<void>;
}

export const POST_PHOTOS_DB = "cycle-in-post-photos";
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

export async function openPostPhotoStore(dbName = POST_PHOTOS_DB): Promise<PostPhotoStore> {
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
    ids: async () => (await done(tx("readonly").getAllKeys())).filter((k) => typeof k === "string"),
    remove: async (ids) => {
      for (const id of ids) await done(tx("readwrite").delete(id));
    },
  };
}
