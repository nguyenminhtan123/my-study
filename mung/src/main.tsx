import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

import { visit } from "../../web/src/track";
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

createRoot(document.getElementById("app")!).render(<Site />);
