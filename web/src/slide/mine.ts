// The photos a couple adds to their slideshow beyond the card's own: as many as they like, so they stay on this
// device instead of going to the server.
import { readPic } from "../site/form";

export const MAX_MINE = 200;

interface Kept {
  id: string;
  code: string;
  /** order of adding */
  at: number;
  ar: number;
  blob: Blob;
  thumb: Blob;
}
export interface Mine {
  id: string;
  ar: number;
  src: string;
  thumb: string;
}

const open = () =>
  new Promise<IDBDatabase>((ok, fail) => {
    const req = indexedDB.open("slide-cuoi", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("photos", { keyPath: "id" }).createIndex("code", "code");
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
  });
/** One piece of work on the store, done once it is safely written. */
const run = async <T>(mode: IDBTransactionMode, job: (s: IDBObjectStore) => IDBRequest<T> | void) => {
  const db = await open();
  return new Promise<T>((ok, fail) => {
    const tx = db.transaction("photos", mode);
    const req = job(tx.objectStore("photos"));
    tx.oncomplete = () => ok(req?.result as T);
    tx.onerror = tx.onabort = () => fail(tx.error);
  }).finally(() => db.close());
};

const shown = ({ id, ar, blob, thumb }: Kept): Mine => ({ id, ar, src: URL.createObjectURL(blob), thumb: URL.createObjectURL(thumb) });

export const loadMine = async (code: string): Promise<Mine[]> => {
  const all = await run<Kept[]>("readonly", (s) => s.index("code").getAll(code)).catch((): Kept[] => []);
  return all.sort((a, b) => a.at - b.at).map(shown);
};

/** Keeps the photos; `failed` counts those the browser cannot read, `full` tells that the device has no room left. */
export const addMine = async (code: string, files: File[], onProgress: (done: number) => void) => {
  const added: Mine[] = [];
  let failed = 0;
  let full = false;
  const start = Date.now();
  navigator.storage?.persist?.().catch(() => undefined);
  for (const [i, file] of files.entries()) {
    onProgress(i);
    try {
      // sharp on a full HD screen, a tenth of what a camera makes
      const [pic, small] = [await readPic(file, 2400), await readPic(file, 240)];
      URL.revokeObjectURL(pic.src);
      URL.revokeObjectURL(small.src);
      const [w, h] = pic.ratio.split("/").map(Number);
      const kept: Kept = { id: pic.id, code, at: start + i, ar: w / h, blob: pic.blob!, thumb: small.blob! };
      try {
        await run("readwrite", (s) => s.put(kept));
      } catch {
        full = true;
        break;
      }
      added.push(shown(kept));
    } catch {
      failed++;
    }
  }
  return { added, failed, full };
};

export const removeMine = (ids: string[]) => run("readwrite", (s) => ids.forEach((id) => s.delete(id))).catch(() => undefined);

/** When the card itself is deleted. */
export const forgetMine = async (code: string) => {
  const ids = await run<IDBValidKey[]>("readonly", (s) => s.index("code").getAllKeys(code)).catch(() => []);
  if (ids.length) await removeMine(ids as string[]);
};
