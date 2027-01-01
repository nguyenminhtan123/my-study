import { AnchorHTMLAttributes, MouseEvent, useEffect, useState } from "react";

import logo from "../../web/src/site/logo.svg";

const WEDDING = "https://thiepcuoinhatee.pages.dev";

/** Moves within the site without reloading it. */
const go = (to: string) => {
  history.pushState(null, "", to);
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

export const Header = () => (
  <header className="top">
    <Link href="/" className="brand">
      <img src={logo} alt="" width={32} height={40} />
      Thiệp Mừng Nhà Tee
    </Link>
    <a href={WEDDING}>Thiệp cưới</a>
  </header>
);

export const Foot = () => (
  <footer className="foot">
    <p>Thiệp Mừng Nhà Tee</p>
    <p>
      <Link href="/">Các dịp</Link>
      <a href={WEDDING}>Thiệp cưới</a>
    </p>
  </footer>
);

export const CopyButton = ({ text, label }: { text: string; label: string }) => {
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
