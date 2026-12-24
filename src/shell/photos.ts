import type { Subject, Tone } from "../core/backdrop";
import type { Credit } from "../core/photosearch";

/**
 * Story M1's photos (shell), in a database of their own (ADR-0031): never in the event log, the
 * export bundle or the repo. A photo is a plain document, changed in place (its subject) and
 * removed outright: it's a setting of this device's look, not a fact with a history.
 */
export interface StoredPhoto {
  readonly id: string;
  readonly addedAt: string;
  /** The resized copy (at most MAX_SIDE on its long side). Absent when the photo's host wouldn't
   * share it, and it shows straight from `link` instead. */
  readonly blob?: Blob;
  /** The web address it was added from, if it came by link. */
  readonly link?: string;
  readonly width: number;
  readonly height: number;
  readonly subject: Subject;
  /** Its lightest and darkest colours once blurred; absent when its pixels couldn't be read. */
  readonly tone?: Tone;
  /** Who made it and where it's from, for an example or a search result (story M3). */
  readonly credit?: Credit;
  /** Story J2 (ADR-0080): never shown in demo mode. */
  readonly private?: true;
}

export interface PhotoStore {
  all(): Promise<readonly StoredPhoto[]>;
  put(photo: StoredPhoto): Promise<void>;
  remove(id: string): Promise<void>;
}

export function createInMemoryPhotoStore(): PhotoStore {
  const photos = new Map<string, StoredPhoto>();
  return {
    all: () => Promise.resolve([...photos.values()]),
    put: (p) => {
      photos.set(p.id, p);
      return Promise.resolve();
    },
    remove: (id) => {
      photos.delete(id);
      return Promise.resolve();
    },
  };
}

export const PHOTOS_DB = "cycle-in-photos";
const DB_VERSION = 1;
const STORE = "photos";

function asPromise<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => {
      resolve(r.result);
    };
    r.onerror = () => {
      reject(r.error ?? new Error("IndexedDB request failed"));
    };
  });
}

export function openIndexedDbPhotoStore(dbName = PHOTOS_DB): Promise<PhotoStore> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(dbName, DB_VERSION);
    open.onupgradeneeded = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
    };
    open.onerror = () => {
      reject(open.error ?? new Error(`IndexedDB open failed: ${dbName}`));
    };
    open.onsuccess = () => {
      const db = open.result;
      const tx = (mode: IDBTransactionMode): IDBObjectStore => db.transaction(STORE, mode).objectStore(STORE);
      resolve({
        all: async () => {
          const rows: unknown[] = await asPromise(tx("readonly").getAll());
          // cast (any-registry): the store's only writer is `put`, which stores StoredPhotos verbatim.
          return rows as StoredPhoto[];
        },
        put: async (p) => {
          await asPromise(tx("readwrite").put(p));
        },
        remove: async (id) => {
          await asPromise(tx("readwrite").delete(id));
        },
      });
    };
  });
}
