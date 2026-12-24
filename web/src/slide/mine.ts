// The photos and songs a couple adds to their slideshow beyond the card's own: as many as they like, so they stay on
// this device instead of going to the server.
import { readPic } from "../site/form";

export const MAX_MINE = 200;
export const MAX_SONGS = 50;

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
interface KeptSong {
  id: string;
  code: string;
  at: number;
  name: string;
  seconds: number;
  blob: Blob;
}
export interface Song {
  id: string;
  name: string;
  seconds: number;
  src: string;
}
type Store = "photos" | "songs";

const open = () =>
  new Promise<IDBDatabase>((ok, fail) => {
    const req = indexedDB.open("slide-cuoi", 2);
    req.onupgradeneeded = () => {
      for (const name of ["photos", "songs"])
        if (!req.result.objectStoreNames.contains(name)) req.result.createObjectStore(name, { keyPath: "id" }).createIndex("code", "code");
    };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
  });
/** One piece of work on the store, done once it is safely written. */
const run = async <T>(store: Store, mode: IDBTransactionMode, job: (s: IDBObjectStore) => IDBRequest<T> | void) => {
  const db = await open();
  return new Promise<T>((ok, fail) => {
    const tx = db.transaction(store, mode);
    const req = job(tx.objectStore(store));
    tx.oncomplete = () => ok(req?.result as T);
    tx.onerror = tx.onabort = () => fail(tx.error);
  }).finally(() => db.close());
};

const shown = ({ id, ar, blob, thumb }: Kept): Mine => ({ id, ar, src: URL.createObjectURL(blob), thumb: URL.createObjectURL(thumb) });

export const loadMine = async (code: string): Promise<Mine[]> => {
  const all = await run<Kept[]>("photos", "readonly", (s) => s.index("code").getAll(code)).catch((): Kept[] => []);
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
        await run("photos", "readwrite", (s) => s.put(kept));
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

export const removeMine = (ids: string[], store: Store = "photos") =>
  run(store, "readwrite", (s) => ids.forEach((id) => s.delete(id))).catch(() => undefined);

const playable = ({ id, name, seconds, blob }: KeptSong): Song => ({ id, name, seconds, src: URL.createObjectURL(blob) });

export const loadSongs = async (code: string): Promise<Song[]> => {
  const all = await run<KeptSong[]>("songs", "readonly", (s) => s.index("code").getAll(code)).catch((): KeptSong[] => []);
  return all.sort((a, b) => a.at - b.at).map(playable);
};

/** The length of a song this browser can play; fails for any other file. */
const lengthOf = (src: string) =>
  new Promise<number>((ok, fail) => {
    const a = new Audio();
    a.preload = "metadata";
    a.onloadedmetadata = () => (a.duration > 0 ? ok(Number.isFinite(a.duration) ? a.duration : 0) : fail(new Error("empty")));
    a.onerror = () => fail(new Error("unreadable"));
    a.src = src;
  });

export const addSongs = async (code: string, files: File[]) => {
  const added: Song[] = [];
  let failed = 0;
  let full = false;
  const start = Date.now();
  navigator.storage?.persist?.().catch(() => undefined);
  for (const [i, file] of files.entries()) {
    const src = URL.createObjectURL(file);
    const seconds = await lengthOf(src).catch(() => null);
    URL.revokeObjectURL(src);
    if (seconds === null) {
      failed++;
      continue;
    }
    const kept: KeptSong = { id: crypto.randomUUID(), code, at: start + i, name: file.name.replace(/\.\w+$/, ""), seconds, blob: file };
    try {
      await run("songs", "readwrite", (s) => s.put(kept));
    } catch {
      full = true;
      break;
    }
    added.push(playable(kept));
  }
  return { added, failed, full };
};

/** Two songs change places. */
export const swapSongs = (a: string, b: string) =>
  run("songs", "readwrite", (s) => {
    s.get(a).onsuccess = (ea) => {
      const x = (ea.target as IDBRequest<KeptSong>).result;
      s.get(b).onsuccess = (eb) => {
        const y = (eb.target as IDBRequest<KeptSong>).result;
        s.put({ ...x, at: y.at });
        s.put({ ...y, at: x.at });
      };
    };
  }).catch(() => undefined);

// the card's own song can be left out of the show
const OFF = "slide-bo-nhac-thiep";
const offs = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(OFF) ?? "[]");
  } catch {
    return [];
  }
};
export const cardSongOff = (code: string) => offs().includes(code);
export const setCardSongOff = (code: string, off: boolean) => {
  try {
    localStorage.setItem(OFF, JSON.stringify([...offs().filter((c) => c !== code), ...(off ? [code] : [])]));
  } catch {
    // storage is off: it holds until the page is closed
  }
};

/** When the card itself is deleted. */
export const forgetMine = async (code: string) => {
  for (const store of ["photos", "songs"] as const) {
    const ids = await run<IDBValidKey[]>(store, "readonly", (s) => s.index("code").getAllKeys(code)).catch(() => []);
    if (ids.length) await removeMine(ids as string[], store);
  }
  setCardSongOff(code, false);
};
