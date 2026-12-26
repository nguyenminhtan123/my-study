// Visit counting with Vercel Web Analytics (project page on Vercel → Analytics): pages, country, device, browser,
// where the visitor came from. No cookies. The addresses here can hold a guest's name, a card's code or its edit
// key, so only the kind of page is sent, never the address itself.
import { inject, pageview } from "@vercel/analytics";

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

export const visit = (path = pageOf(new URL(location.href))) => {
  if (on) pageview({ path });
};

export const startTracking = () => {
  if (!on) return;
  inject({
    disableAutoTrack: true,
    beforeSend: (e) => {
      const { origin, pathname } = new URL(e.url);
      return { ...e, url: origin + pathname };
    },
  });
  visit();
};
