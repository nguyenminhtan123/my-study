import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

import { visit } from "./track";
import Greet from "./Greet";
import { occasionAt } from "./occasions";
import { onRoute } from "./ui";

const Site = () => {
  const [url, setUrl] = useState(location.href);
  useEffect(() => onRoute(() => setUrl(location.href)), []);
  const { pathname, hash } = new URL(url);
  // Counted in the same report as the wedding site, under /thiep-mung. Only the kind of page is sent: a card being
  // read is "/xem", its words stay after the "#"
  const o = occasionAt(pathname);
  const page = `/thiep-mung${!o ? "" : hash.length > 1 ? "/xem" : `/${o.id}`}`;
  useEffect(() => visit(page), [page]);
  return <Greet pathname={pathname} hash={hash} />;
};

const app = document.getElementById("app")!;
// set by prerender.mjs for someone who came to read a card: the form goes before it is ever shown
if (document.documentElement.classList.contains("reading")) {
  app.textContent = "";
  document.documentElement.classList.remove("reading");
}
createRoot(app).render(<Site />);
