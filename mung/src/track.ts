// Visit counting (api/hit.js; read in the admin web → Báo cáo). No cookies. A card's words are in its address, so
// only the kind of page is sent, never the address itself.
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
    const known = localStorage.getItem("da-den");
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

export const visit = (path: string) => {
  if (!on || navigator.webdriver) return;
  const first = isFirst();
  const body = JSON.stringify({ page: path, first, fresh: first && isFresh(), from: first ? cameFrom() : "", touch: navigator.maxTouchPoints > 1 });
  // sent even when the page is being left
  fetch("/api/hit", { method: "POST", body, keepalive: true }).catch(() => undefined);
};
