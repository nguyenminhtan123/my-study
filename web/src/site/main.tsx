import "@fontsource/lora/latin-500.css";
import "@fontsource/lora/vietnamese-500.css";
import "@fontsource/lora/latin-600.css";
import "@fontsource/lora/vietnamese-600.css";
import "@fontsource/be-vietnam-pro/latin-400.css";
import "@fontsource/be-vietnam-pro/vietnamese-400.css";
import "@fontsource/be-vietnam-pro/latin-600.css";
import "@fontsource/be-vietnam-pro/vietnamese-600.css";
import "./site.css";

import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

import { TEMPLATES } from "../../../admin/src/catalog";
import CreatePage from "./Create";
import HomePage from "./Home";
import ManagePage from "./Manage";
import TemplatePage from "./TemplatePage";
import { pageAt } from "./templates";
import { visit } from "../track";
import { onRoute } from "./ui";

// "/": gallery · "/mau/<name>": one template · "?mau=t33": write a card with that template · "?sua=<code>#<key>": manage a card
const Site = () => {
  const [url, setUrl] = useState(location.href);
  useEffect(() => onRoute(() => setUrl(location.href)), []);
  const first = useRef(true);
  useEffect(() => {
    // the first page is counted when the site starts (src/main.tsx)
    if (!first.current) visit();
    first.current = false;
  }, [url]);
  const { searchParams, hash, pathname } = new URL(url);

  const code = searchParams.get("sua");
  if (code) return <ManagePage key={code} card={{ code, key: hash.slice(1) }} />;
  const template = searchParams.get("mau");
  if (template && TEMPLATES.some((t) => t.id === template)) return <CreatePage templateId={template} />;
  const page = pageAt(pathname);
  if (page) return <TemplatePage key={page.id} template={page} />;
  return <HomePage />;
};

createRoot(document.getElementById("app")!).render(<Site />);
