// Kept on this device only: the card being written (photos included) and the edit keys of cards made here.
import { Form, mapPics } from "./form";

export interface CardKey {
  code: string;
  key: string;
}
export interface MyCard extends CardKey {
  names: string;
}
export interface Draft {
  form: Form;
  /** set once the code is reserved, so a retry after a failed upload continues the same card */
  card?: CardKey;
}

const db = () =>
  new Promise<IDBDatabase>((ok, fail) => {
    const req = indexedDB.open("thiep-cuoi", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("kv");
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
  });

const run = async <T>(mode: IDBTransactionMode, job: (s: IDBObjectStore) => IDBRequest<T>) => {
  const d = await db();
  return new Promise<T>((ok, fail) => {
    const req = job(d.transaction("kv", mode).objectStore("kv"));
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
  }).finally(() => d.close());
};

// a private window may refuse storage: the editor then simply works without a draft
export const loadDraft = async (): Promise<Draft | null> => {
  const draft = (await run("readonly", (s) => s.get("draft")).catch(() => null)) as Draft | null;
  if (!draft) return null;
  // the temporary addresses of last time are gone, the photos themselves are not
  return { ...draft, form: mapPics(draft.form, (p) => (p.blob ? { ...p, src: URL.createObjectURL(p.blob) } : p)) };
};
export const saveDraft = (draft: Draft) =>
  run("readwrite", (s) => s.put(draft, "draft")).then(
    () => true,
    () => false,
  );
export const clearDraft = () => run("readwrite", (s) => s.delete("draft")).catch(() => undefined);

const CARDS = "thiep-cua-toi";
export const myCards = (): MyCard[] => {
  try {
    return JSON.parse(localStorage.getItem(CARDS) ?? "[]");
  } catch {
    return [];
  }
};
const keep = (cards: MyCard[]) => {
  try {
    localStorage.setItem(CARDS, JSON.stringify(cards));
  } catch {
    // storage is off: the edit link is still on screen
  }
};
export const rememberCard = (card: MyCard) => keep([card, ...myCards().filter((c) => c.code !== card.code)]);
export const forgetCard = (code: string) => keep(myCards().filter((c) => c.code !== code));

/**
 * The list "Thiệp của bạn" as the site's older address hands it over (moved/index.html): "/#nhan=<the list>". The part
 * after "#" stays in the browser. Known cards are left as they are.
 */
export const takeOver = () => {
  const list = /^#nhan=(.+)$/.exec(location.hash)?.[1];
  if (!list) return;
  history.replaceState(null, "", location.pathname + location.search);
  try {
    const known = myCards();
    const good = (JSON.parse(decodeURIComponent(list)) as MyCard[]).filter(
      (c) => /^[a-z0-9-]{8,64}$/.test(c.code) && /^[a-z0-9]{32,64}$/.test(c.key) && !known.some((k) => k.code === c.code),
    );
    keep([...known, ...good.slice(0, 50).map(({ code, key, names }) => ({ code, key, names: String(names).slice(0, 90) }))]);
  } catch {
    // not a list: nothing to take
  }
};
