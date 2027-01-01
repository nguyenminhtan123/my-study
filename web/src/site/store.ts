// Kept on this device only: the card being written (photos included) and the edit keys of cards made here.
import { Form, mapPics } from "./form";

export interface CardKey {
  code: string;
  key: string;
}
export interface MyCard extends CardKey {
  names: string;
  /** "moi": made in this browser, in no account yet; "luu": in an account; none: opened here with its edit link */
  mark?: "moi" | "luu";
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
  // told at once, or the list just emptied would be asked back before the answer below arrives
  if (!cards.length) document.cookie = "co-thiep=; Path=/; Max-Age=0; Secure; SameSite=Lax";
  // and in a cookie, which Safari does not erase (api/mine.js)
  fetch("/api/mine", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cards }), keepalive: true }).catch(() => undefined);
};
/** Cards handed over by logging in: first in the list, with their new keys. */
export const keepAll = (cards: MyCard[]) => keep([...cards.map((c) => ({ ...c, mark: "luu" as const })), ...myCards().filter((c) => !cards.some((n) => n.code === c.code))]);
/** The list, from the cookie when the browser has erased its own copy. */
export const recallCards = async (): Promise<MyCard[]> => {
  const here = myCards();
  if (here.length || !/(^|;\s*)co-thiep=1/.test(document.cookie)) return here;
  const kept = await fetch("/api/mine").then((r) => r.json() as Promise<MyCard[]>).catch(() => []);
  if (kept.length) keep(kept);
  return kept;
};
export const rememberCard = (card: MyCard) => {
  const [first, ...rest] = myCards();
  const mark = card.mark ?? [first, ...rest].find((c) => c?.code === card.code)?.mark;
  card = { ...card, ...(mark && { mark }) };
  // opened again: nothing new to keep
  if (first?.code === card.code && first.key === card.key && first.names === card.names && first.mark === card.mark && /(^|;\s*)co-thiep=1/.test(document.cookie)) return;
  keep([card, ...[first, ...rest].filter((c) => c && c.code !== card.code)]);
};
/** The card is in an account now: logging out may take it off this browser. */
export const markSaved = (code: string) => {
  const cards = myCards();
  if (cards.some((c) => c.code === code && c.mark !== "luu")) keep(cards.map((c) => (c.code === code ? { ...c, mark: "luu" } : c)));
};

// ---------- logged in: with Google or Zalo the server keeps who it is (api/social.js), with a phone number only the cards
const SAID = /(?:^|;\s*)da-vao=(google|zalo|sdt)/;
/** "" when not; the pages are also drawn at build time, where there is no document */
export const loggedIn = () => (typeof document === "undefined" ? "" : (SAID.exec(document.cookie)?.[1] ?? "")) as "" | "google" | "zalo" | "sdt";
export const enterByPhone = () => {
  if (!loggedIn()) document.cookie = `da-vao=sdt; Path=/; Max-Age=${400 * 86400}; Secure; SameSite=Lax`;
};
/** Puts the cards made here in the Google or Zalo account, once. A card that came with someone's link is left alone. */
export const saveToAccount = async (code?: string) => {
  const by = loggedIn();
  if (by !== "google" && by !== "zalo") return;
  await recallCards();
  for (const c of myCards().filter((c) => c.mark === "moi" && (!code || c.code === code))) {
    const ok = await fetch("/api/vao/giu", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: c.code, key: c.key }) })
      .then((r) => r.ok)
      .catch(() => false);
    if (ok) markSaved(c.code);
  }
};
/** Takes the cards of the account off this browser; the ones that are only here stay. */
export const logOut = async () => {
  await fetch("/api/vao/ra", { method: "POST" }).catch(() => undefined);
  document.cookie = "da-vao=; Path=/; Max-Age=0; Secure; SameSite=Lax";
  keep(myCards().filter((c) => c.mark !== "luu"));
};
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
