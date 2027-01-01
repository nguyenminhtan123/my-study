import { TEMPLATES } from "../../../admin/src/catalog";

// The templates next to the one being looked at are the likeliest to be picked next. What their first screen needs
// (first.json, written by prerender.mjs) is fetched ahead, one file at a time, once the card in view has all of its own.
type First = Record<string, string[]>;
let first: Promise<First> | undefined;
const had = new Set<string>();
const AHEAD = [1, -1, 2, -2, 3];

/** Call it when the card is shown; the answer stops it. */
export const warmAround = (id: string) => {
  const stop = new AbortController();
  const net = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (net?.saveData || /2g/.test(net?.effectiveType ?? "")) return () => undefined;
  const run = async () => {
    first ??= fetch("/first.json").then((r) => r.json());
    const all = await first;
    const at = TEMPLATES.findIndex((t) => t.id === id);
    for (const step of AHEAD)
      for (const file of all[TEMPLATES[at + step]?.id] ?? []) {
        if (had.has(file)) continue;
        await (await fetch(`/assets/${file}`, { signal: stop.signal, priority: "low" } as RequestInit)).blob();
        had.add(file);
      }
  };
  const t = window.setTimeout(
    () =>
      run().catch(() => {
        // stopped, or offline: the next card tries again
      }),
    1500,
  );
  return () => {
    window.clearTimeout(t);
    stop.abort();
  };
};
