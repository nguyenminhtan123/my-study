import { AnchorHTMLAttributes, MouseEvent, useEffect, useRef, useState } from "react";

import { PAID } from "../plan";
import logo from "./logo.svg";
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
export const Header = ({ children, nav }: { children?: React.ReactNode; nav?: boolean }) => (
  <header className={nav ? "top nav" : "top"}>
    <Link href="/" className="brand">
      <img src={logo} alt="" width={32} height={40} />
      Thiệp Cưới Nhà Tee
    </Link>
    {nav && (
      <nav aria-label="Trong trang">
        <a href="/#slide">Slide cưới</a>
        <a href="https://thiepmungnhatee.pages.dev">Thiệp mừng</a>
        {PAID && <a href="/#gia">Giá</a>}
        <a href="/#hoi-dap">Hỏi đáp</a>
        <Link href={loggedIn() ? "/?vao=toi" : "/?vao=1"} className="in">
          {loggedIn() ? "Thiệp của tôi" : "Đăng nhập"}
        </Link>
        <a href="/#mau" className="btn main small">
          Chọn mẫu
        </a>
      </nav>
    )}
    {children}
  </header>
);

export const CopyButton = ({ text, label = "Sao chép" }: { text: string; label?: string }) => {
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
  return (
    <button type="button" className="btn small" onClick={copy}>
      <span aria-live="polite">{done ? "Đã chép" : label}</span>
    </button>
  );
};

// the pages are also made ready at build time, where there is no window
const wideQuery = typeof window === "undefined" ? null : window.matchMedia("(min-width: 960px)");
export const useWide = () => {
  const [wide, setWide] = useState(!!wideQuery?.matches);
  useEffect(() => {
    const on = () => setWide(!!wideQuery?.matches);
    wideQuery?.addEventListener("change", on);
    return () => wideQuery?.removeEventListener("change", on);
  }, []);
  return wide;
};

/** Full-screen sheet over the page; Escape closes it. */
export const Sheet = ({
  label,
  onClose,
  children,
}: {
  label: string;
  onClose: () => void;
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
    </dialog>
  );
};
