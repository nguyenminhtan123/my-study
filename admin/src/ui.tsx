import { ReactNode, useEffect, useState } from "react";

import { TEMPLATES } from "./catalog";

// small previews of the templates, read from the mini app folder next door
const thumbs = import.meta.glob("../../my-wed/src/static/thumbs/*.jpg", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
export const thumbOf = (id: string) => Object.entries(thumbs).find(([k]) => k.endsWith(`/${id}.jpg`))?.[1];

/** line icons, 24 by 24 */
const ICONS = {
  cards: "M4 6.5A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5zM4.5 7l7.5 6 7.5-6",
  people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.4-3.6 3-5.5 6.5-5.5s6.1 1.9 6.5 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.9c2 .8 3.2 2.5 3.5 5.1",
  money: "M3.5 7.5A1.5 1.5 0 0 1 5 6h14a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5zM3.5 10.5h17M7 15h3.5",
  chart: "M5 19.5v-7M12 19.5v-15M19 19.5v-10",
  picture: "M4 6.5A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5zM4.5 17l5-5 3.5 3.5 2.5-2.5 4 4M15.5 9.5h.01",
  out: "M14 5H6.5A1.5 1.5 0 0 0 5 6.5v11A1.5 1.5 0 0 0 6.5 19H14M10.5 12H20M16.5 8.5 20 12l-3.5 3.5",
};
export type IconName = keyof typeof ICONS;
export const Icon = ({ name }: { name: IconName }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={ICONS[name]} />
  </svg>
);

/** The headline numbers of a page; `good` ones stand out. */
export const Stats = ({ items }: { items: { label: string; value: ReactNode; good?: boolean }[] }) => (
  <dl className="stats">
    {items.map((i) => (
      <div key={i.label}>
        <dt>{i.label}</dt>
        <dd className={i.good ? "good" : undefined}>{i.value}</dd>
      </div>
    ))}
  </dl>
);

/** Page title, with what can be done there on the right. */
export const Head = ({ title, children }: { title: ReactNode; children?: ReactNode }) => (
  <div className="head">
    <h2>{title}</h2>
    {children}
  </div>
);

export const Thumb = ({ id }: { id: string }) =>
  thumbOf(id) ? <img className="thumb" src={thumbOf(id)} alt={TEMPLATES.find((t) => t.id === id)?.name ?? ""} loading="lazy" /> : null;

/** Copies a text and says so for a moment. */
export const Copy = ({ text, label = "Chép" }: { text: string; label?: string }) => {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard.writeText(text).then(() => {
          setDone(true);
          window.setTimeout(() => setDone(false), 1500);
        })
      }
    >
      {done ? "Đã chép" : label}
    </button>
  );
};

/** One page of a long list, and the buttons to turn it. Give a new `key` (the filter, the search) to go back to page 1. */
export const usePages = <T,>(rows: T[], size: number, key: unknown = "") => {
  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [key]);
  const last = Math.max(0, Math.ceil(rows.length / size) - 1);
  // the list can get shorter while its last page is open
  const at = Math.min(page, last);
  const from = at * size;
  const turn = (to: number, button: HTMLElement) => {
    setPage(to);
    // back to where the list starts, if that is above the screen
    const box = button.closest(".card, section");
    if (box && box.getBoundingClientRect().top < 0) box.scrollIntoView();
  };
  const pager = last > 0 && (
    <nav className="pager" aria-label="Trang">
      <button onClick={(e) => turn(at - 1, e.currentTarget)} disabled={!at}>
        ‹ Trước
      </button>
      <span className="small">
        {from + 1}–{Math.min(from + size, rows.length)} / {rows.length}
      </span>
      <button onClick={(e) => turn(at + 1, e.currentTarget)} disabled={at === last}>
        Sau ›
      </button>
    </nav>
  );
  return { shown: rows.slice(from, from + size), pager };
};
