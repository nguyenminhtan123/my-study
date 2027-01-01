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
import { LOGIN, MY_CARDS, renew } from "./paths";
import { takeOver } from "./store";
import { pageAt } from "./templates";
import { visit } from "../track";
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

// "/": gallery · "/mau/<name>": one template · "/try/t33": quick look at the card and slideshow · "/create/t33": the whole form · "/manage/<code>#<key>": a couple's card · "/login" · "/my-cards"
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

  const [, kind, id = ""] = pathname.split("/");
  if (kind === "manage" && id) return <ManagePage key={id} back={searchParams.get("account") ?? ""} card={{ code: id, key: hash.slice(1) }} />;
  if (pathname === MY_CARDS) return <MinePage />;
  if (pathname === LOGIN) return <LoginPage failed={searchParams.get("account") === "failed"} />;
  const known = TEMPLATES.find((t) => t.id === id)?.id;
  const [quick, whole] = [kind === "try" && known, kind === "create" && known];
  // Making cards is for people. A browser driven by a program (Selenium, Playwright, many AI agents) stops here; the
  // ones that name themselves are turned away by the host (functions/, vercel.json), and by the database (free_is_robot).
  if ((quick || whole) && navigator.webdriver) return <Robot />;
  if (quick) return <QuickPage key={`try-${quick}`} templateId={quick} />;
  if (whole) return <CreatePage key={`create-${whole}`} templateId={whole} />;
  const page = pageAt(pathname);
  if (page) return <TemplatePage key={page.id} template={page} />;
  return <HomePage />;
};

takeOver();
renew();
arrive();
createRoot(document.getElementById("app")!).render(<Site />);
