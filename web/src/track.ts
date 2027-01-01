// Visit counting (api/hit.js; read in the admin web → Báo cáo): kind of page, country, device, browser, where
// the visitor came from. No cookies. The addresses here can hold a guest's name, a card's code or its edit key, so
// only the kind of page is sent, never the address itself.
const pageOf = ({ pathname, searchParams, hash }: URL) => {
  const slide = pathname.match(/^\/slide\/(t\d\d)?/);
  if (slide) return slide[1] ? `/slide-mau/${slide[1]}` : "/slide";
  if (pathname.startsWith("/t/") || searchParams.has("thiep")) return "/thiep";
  if (searchParams.has("xem")) return "/xem-thu";
  if (searchParams.has("sua")) return "/quan-ly";
  const look = searchParams.get("thu");
  if (look) return /^t\d\d$/.test(look) ? `/thu/${look}` : "/thu";
  const template = searchParams.get("mau");
  if (template) return /^t\d\d$/.test(template) ? `/tao/${template}` : "/tao";
  // a greeting card being read, not written: its words are after the "#"
  if (pathname.startsWith("/thiep-mung/") && hash.length > 1) return "/thiep-mung/xem";
  return pathname;
};

// the editor's preview and the card in the desktop book are pages within a page: already counted; and the build,
// which has no window, counts nothing
const on = typeof window !== "undefined" && window.top === window;

/** once per visit: a tab that stays open is one visit, however many pages it shows */
const isFirst = () => {
  try {
    if (sessionStorage.getItem("da-dem")) return false;
    sessionStorage.setItem("da-dem", "1");
    return true;
  } catch {
    return false;
  }
};
/** the first visit ever in this browser: it keeps only the fact of having been here, nothing that tells who */
const isFresh = () => {
  try {
    // someone with a card was here before this was counted
    const known = localStorage.getItem("da-den") || localStorage.getItem("thiep-cua-toi");
    localStorage.setItem("da-den", "1");
    return !known;
  } catch {
    return false;
  }
};
const cameFrom = () => {
  try {
    const { host } = new URL(document.referrer);
    return host === location.host ? "" : host;
  } catch {
    return "";
  }
};

export const visit = (path = pageOf(new URL(location.href))) => {
  if (!on || navigator.webdriver) return;
  const first = isFirst();
  const body = JSON.stringify({ page: path, first, fresh: first && isFresh(), from: first ? cameFrom() : "", touch: navigator.maxTouchPoints > 1 });
  // sent even when the page is being left
  fetch("/api/hit", { method: "POST", body, keepalive: true }).catch(() => undefined);
};
