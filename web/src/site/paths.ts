import type { CardKey } from "./store";

/** The addresses of the site's own pages. One template's page stays "/mau/<name>": that is what people search for. */
export const LOGIN = "/login";
export const MY_CARDS = "/my-cards";
export const tryPath = (template: string) => `/try/${template}`;
export const createPath = (template: string) => `/create/${template}`;
/** The key stays after the #: it is never sent to a server with the address. */
export const managePath = (c: CardKey) => `/manage/${c.code}#${c.key}`;

const ANCHORS: Record<string, string> = { "#mau": "#templates", "#gia": "#pricing", "#hoi-dap": "#faq" };

/** Before these there were "/?thu=", "/?mau=", "/?sua=", "/?vao=", which people have kept and sent: each leads on to the page it was. */
export const renew = () => {
  if (location.pathname !== "/") return;
  const q = new URLSearchParams(location.search);
  const [look, form, card, door] = ["thu", "mau", "sua", "vao"].map((k) => q.get(k));
  let to = "";
  if (card) to = managePath({ code: card, key: location.hash.slice(1) });
  else if (door) to = door === "toi" ? MY_CARDS : LOGIN;
  else if (look) to = tryPath(look);
  else if (form) to = createPath(form);
  else if (ANCHORS[location.hash]) to = `/${location.search}${ANCHORS[location.hash]}`;
  if (to) history.replaceState(null, "", to);
};
