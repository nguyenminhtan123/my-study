import { AnchorHTMLAttributes, MouseEvent, useEffect, useRef, useState } from "react";

import { PAID } from "../plan";
import logo from "./logo.svg";
import { LOGIN, MY_CARDS } from "./paths";
import { loggedIn } from "./store";

// my-wed/src/static/thumbs as WebP, less than half the size: `python3 thumbs.py` after a template is added
const thumbs = import.meta.glob<string>("./thumbs/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
export const thumbOf = (id: string) => Object.entries(thumbs).find(([p]) => p.endsWith(`/${id}.webp`))?.[1];

/** Moves within the site without reloading it. */
export const go = (to: string, replace = false) => {
  history[replace ? "replaceState" : "pushState"](null, "", to);
  window.scrollTo(0, 0);
  dispatchEvent(new Event("route"));
};
export const onRoute = (fn: () => void) => {
  const events = ["route", "popstate", "hashchange"];
  events.forEach((e) => addEventListener(e, fn));
  return () => events.forEach((e) => removeEventListener(e, fn));
};

export const Link = ({ href = "/", ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) => (
  <a
    href={href}
    onClick={(e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      go(href);
    }}
    {...rest}
  />
);

/** `nav`: the pages people arrive on, with the way to the rest of the site; it stays in sight while they read. */
export const Header = ({ children, nav, own }: {
  children?: React.ReactNode;
  nav?: boolean;
  /** the couple's own pages: the way back to the rest of the site, where there is room for it */
  own?: boolean;
}) => (
  <header className={nav ? "top nav" : "top"}>
    <Link href="/" className="brand">
      <img src={logo} alt="" width={32} height={40} />
      Thiệp Cưới Nhà Tee
    </Link>
    {nav && (
      <nav aria-label="Trong trang">
        <a href="https://thiepmungnhatee.pages.dev">Thiệp mừng</a>
        {PAID && <a href="/#pricing">Giá</a>}
        <a href="/#faq">Hỏi đáp</a>
        <Link href={loggedIn() ? MY_CARDS : LOGIN} className="in">
          {loggedIn() ? "Thiệp của tôi" : "Đăng nhập"}
        </Link>
        <a href="/#templates" className="btn main small">
          Chọn mẫu
        </a>
      </nav>
    )}
    {own && (
      <nav aria-label="Trong trang" className="own">
        <a href="/#templates">Mẫu thiệp</a>
        <Link href={loggedIn() ? MY_CARDS : LOGIN}>{loggedIn() ? "Thiệp của tôi" : "Đăng nhập"}</Link>
      </nav>
    )}
    {children}
  </header>
);

export const CopyButton = ({ text, label = "Sao chép", main, icon }: {
  text: string;
  label?: string;
  main?: boolean;
  /** only the two sheets; the label is read out */
  icon?: boolean;
}) => {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return undefined;
    const t = window.setTimeout(() => setDone(false), 1800);
    return () => window.clearTimeout(t);
  }, [done]);
  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => setDone(true),
      // no clipboard here (old in-app browsers): let the person copy it by hand
      () => window.prompt("Sao chép đường link này:", text),
    );
  if (icon)
    return (
      <button type="button" className="copy" aria-label={done ? "Đã chép" : label} title={done ? "Đã chép" : label} onClick={copy}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {done ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M9 9h11v11H9zM15 9V4H4v11h5" />}
        </svg>
      </button>
    );
  return (
    <button type="button" className={main ? "btn main" : "btn small"} onClick={copy}>
      <span aria-live="polite">{done ? "Đã chép" : label}</span>
    </button>
  );
};

// the pages are also made ready at build time, where there is no window
const query = (from: number) => (typeof window === "undefined" ? null : window.matchMedia(`(min-width: ${from}px)`));
/** A computer: room for the card beside what is being done. */
export const useWide = (from = 960) => {
  const [wide, setWide] = useState(() => !!query(from)?.matches);
  useEffect(() => {
    const q = query(from);
    const on = () => setWide(!!q?.matches);
    q?.addEventListener("change", on);
    return () => q?.removeEventListener("change", on);
  }, [from]);
  return wide;
};

/** One of two things to look at. */
export const Switch = <T extends string>({ label, value, options, onPick }: { label: string; value: T; options: [T, string][]; onPick: (v: T) => void }) => (
  <div className="seg" role="group" aria-label={label}>
    {options.map(([v, text]) => (
      <button key={v} type="button" aria-pressed={value === v} onClick={() => onPick(v)}>
        {text}
      </button>
    ))}
  </div>
);

/** Full-screen sheet over the page; Escape closes it. */
export const Sheet = ({
  label,
  onClose,
  cross,
  children,
}: {
  label: string;
  onClose: () => void;
  /** a way out in the corner */
  cross?: boolean;
  children: React.ReactNode;
}) => {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
    document.documentElement.classList.add("no-scroll");
    return () => document.documentElement.classList.remove("no-scroll");
  }, []);
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      {children}
      {cross && (
        <button type="button" className="cross" aria-label="Đóng" onClick={onClose}>
          ×
        </button>
      )}
    </dialog>
  );
};
