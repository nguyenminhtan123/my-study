// Visit counting (api/hit.js; read in the admin web → Lượt truy cập): kind of page, country, device, browser, where
// the visitor came from. No cookies. The addresses here can hold a guest's name, a card's code or its edit key, so
// only the kind of page is sent, never the address itself.
const pageOf = ({ pathname, searchParams }: URL) => {
  const slide = pathname.match(/^\/slide\/(t\d\d)?/);
  if (slide) return slide[1] ? `/slide-mau/${slide[1]}` : "/slide";
  if (pathname.startsWith("/t/") || searchParams.has("thiep")) return "/thiep";
  if (searchParams.has("xem")) return "/xem-thu";
  if (searchParams.has("sua")) return "/quan-ly";
  const look = searchParams.get("thu");
  if (look) return /^t\d\d$/.test(look) ? `/thu/${look}` : "/thu";
  const template = searchParams.get("mau");
  if (template) return /^t\d\d$/.test(template) ? `/tao/${template}` : "/tao";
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
  const body = JSON.stringify({ page: path, first, from: first ? cameFrom() : "", touch: navigator.maxTouchPoints > 1 });
  // sent even when the page is being left
  fetch("/api/hit", { method: "POST", body, keepalive: true }).catch(() => undefined);
};
