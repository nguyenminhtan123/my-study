import "@fontsource/be-vietnam-pro/latin-400.css";
import "@fontsource/be-vietnam-pro/vietnamese-400.css";
import "@fontsource/be-vietnam-pro/latin-600.css";
import "@fontsource/be-vietnam-pro/vietnamese-600.css";
import "./site.css";

import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

import { TEMPLATES } from "../../../admin/src/catalog";
import CreatePage from "./Create";
import LoginPage, { arrive } from "./Account";
import HomePage from "./Home";
import ManagePage from "./Manage";
import QuickPage from "./Quick";
import TemplatePage from "./TemplatePage";
import { takeOver } from "./store";
import { pageAt } from "./templates";
import { visit } from "../track";
import Greet from "../greet/Greet";
import { GREET } from "../greet/occasions";
import MinePage from "./Mine";
import { Header, onRoute } from "./ui";

const Robot = () => (
  <>
    <Header />
    <main className="manage">
      <h1>Trang tạo thiệp dành cho cô dâu chú rể</h1>
      <p className="lead">Trình duyệt này đang chạy tự động nên không tạo được thiệp. Vui lòng mở bằng Chrome, Safari hoặc Zalo.</p>
    </main>
  </>
);

// "/": gallery · "/mau/<name>": one template · "?thu=t33": quick look at the card and slideshow · "?mau=t33": the whole form · "?sua=<code>#<key>": manage a card · "?vao=1": log in · "?vao=toi": one's cards · "/thiep-mung": greeting cards for other occasions
const Site = () => {
  const [url, setUrl] = useState(location.href);
  useEffect(() => onRoute(() => setUrl(location.href)), []);
  const first = useRef(true);
  useEffect(() => {
    // the first page is counted when the site starts (src/main.tsx)
    if (!first.current) visit();
    first.current = false;
  }, [url.split("#")[0]]);
  const { searchParams, hash, pathname } = new URL(url);

  const code = searchParams.get("sua");
  if (code) return <ManagePage key={code} back={searchParams.get("tra") ?? ""} card={{ code, key: hash.slice(1) }} />;
  if (searchParams.get("vao") === "toi") return <MinePage />;
  if (searchParams.has("vao")) return <LoginPage said={searchParams.get("vao") ?? ""} />;
  const known = (key: string) => TEMPLATES.find((t) => t.id === searchParams.get(key))?.id;
  const [quick, whole] = [known("thu"), known("mau")];
  // Making cards is for people. A browser driven by a program (Selenium, Playwright, many AI agents) stops here; the
  // ones that name themselves are turned away by the host (functions/, vercel.json), and by the database (free_is_robot).
  if ((quick || whole) && navigator.webdriver) return <Robot />;
  if (quick) return <QuickPage key={`thu-${quick}`} templateId={quick} />;
  if (whole) return <CreatePage key={`mau-${whole}`} templateId={whole} />;
  if (pathname === GREET || pathname.startsWith(`${GREET}/`)) return <Greet pathname={pathname} hash={hash} />;
  const page = pageAt(pathname);
  if (page) return <TemplatePage key={page.id} template={page} />;
  return <HomePage />;
};

takeOver();
arrive();
createRoot(document.getElementById("app")!).render(<Site />);
