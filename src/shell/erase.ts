// Story W15 (shell): clear what cycle-in keeps in this browser, and only that. The other sites at the
// same address share its storage, so clearing the address's data in the browser would take theirs too.
import { PHOTOS_DB } from "./photos";
import { POST_PHOTOS_DB } from "./postphotos";
import { EVENTS_DB } from "./storage";

const SETTINGS = "cycle-in.";

/** Emptied, not deleted: deleting waits for every open tab to let go of the database. */
function emptyDatabase(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(name);
    let isNew = false;
    open.onupgradeneeded = () => {
      // There was no such database: don't leave one without its stores behind.
      isNew = true;
      open.transaction?.abort();
    };
    open.onerror = () => {
      if (isNew) resolve();
      else reject(open.error ?? new Error(`IndexedDB open failed: ${name}`));
    };
    open.onsuccess = () => {
      const db = open.result;
      const stores = [...db.objectStoreNames];
      if (stores.length === 0) {
        db.close();
        resolve();
        return;
      }
      const tx = db.transaction(stores, "readwrite");
      for (const s of stores) tx.objectStore(s).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error ?? new Error(`IndexedDB clear failed: ${name}`));
      };
    };
  });
}

export async function eraseCycleIn(): Promise<void> {
  for (const name of [POST_PHOTOS_DB, PHOTOS_DB, EVENTS_DB]) await emptyDatabase(name);
  for (const key of Object.keys(localStorage)) if (key.startsWith(SETTINGS)) localStorage.removeItem(key);
}
