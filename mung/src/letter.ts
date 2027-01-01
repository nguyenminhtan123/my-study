// The whole card travels in the part of its link after "#", which browsers keep to themselves: nothing is stored
// on a server, and the words are seen only by whoever has the link.
/** `look`: which of the occasion's covers */
export type Letter = { to: string; text: string; from: string; look: number };

/** the longest a field can be, so that the link stays one that chat apps accept */
export const MAX = { to: 40, text: 300, from: 40 };

export const pack = ({ to, text, from, look }: Letter) => {
  const words = [to, text, from].map((s) => s.trim().normalize("NFC"));
  const bytes = new TextEncoder().encode(JSON.stringify(look ? [...words, look] : words));
  return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
};

/** null: not a card, or a link that lost its end on the way */
export const unpack = (hash: string): Letter | null => {
  try {
    const raw = atob(hash.replace(/^#/, "").replace(/-/g, "+").replace(/_/g, "/"));
    const list: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))));
    if (!Array.isArray(list)) return null;
    const [to, text, from, look = 0] = list;
    if (![to, text, from].every((s) => typeof s === "string") || !Number.isInteger(look)) return null;
    return { to: to.slice(0, MAX.to), text: text.slice(0, MAX.text), from: from.slice(0, MAX.from), look };
  } catch {
    return null;
  }
};
