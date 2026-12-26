import "@/fonts";
import "zmp-ui/zaui.css";
import "@/css/tailwind.scss";
import "@/css/app.scss";
import "@/css/gallery.scss";

import { ComponentType, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { App, SnackbarProvider, ZMPRouter } from "zmp-ui";

import MusicPlayer from "@/components/music-player";
import Preloader, { LoadingScreen } from "@/components/preloader";
import { WeddingData } from "@/core/types";

import { mergeInvitationData } from "./invitations";
import { code, fetchCard, samples } from "./row";

type Template = ComponentType<{ data: WeddingData }>;
const components = import.meta.glob<{ default: Template }>("@/templates/t*/index.tsx");

const loadTemplate = async (id: string) => {
  const find = <T,>(files: Record<string, () => Promise<T>>, name: string) =>
    Object.entries(files).find(([path]) => path.endsWith(`/${id}/${name}`))?.[1];
  const component = find(components, "index.tsx");
  const sample = find(samples, "demo-data.ts");
  if (!component || !sample) return null;
  const [c, s] = await Promise.all([component(), sample()]);
  return { Component: c.default, sample: s.demoData };
};

const query = new URLSearchParams(location.search);
const live = query.get("live") === "1";
/** the site's quick look: with music, and opened by itself so the names show without a tap */
const quick = query.get("nhanh") === "1";
/** what a guest taps to open the templates that start closed */
const OPENERS =
  ".wd-env, .t03-cloth, .t11-wax, .t14-gate-btn, .t15-env-seal, .t26-doors, .t27-env, .t28-intro, .t29-intro, .t30-intro, .t31-intro, .t35-intro";

/** On a computer the card lies in a book (desk.tsx): once loaded, it stays shut until the book around it is open. */
const bookOpen = () =>
  new Promise<void>((done) => {
    window.addEventListener("message", (e) => {
      if (e.origin === location.origin && e.data?.type === "book-open") done();
    });
    window.parent.postMessage({ type: "card-loaded" }, location.origin);
  });
const inBook = query.get("book") === "1" && window.parent !== window;

type Loaded = { Component: Template; sample: WeddingData; own: Partial<WeddingData> };
type State = Loaded | "loading" | "missing" | "error";

const load = async (): Promise<State> => {
  let id = query.get("xem") ?? "";
  let own: Partial<WeddingData> = {};
  if (code) {
    const row = await fetchCard();
    if (!row) return "missing";
    id = row.template_id;
    own = row.data;
  }
  const template = await loadTemplate(id);
  return template ? { ...template, own } : "missing";
};

// Templates set up their scroll effects once, when they open: a change in how many blocks there are
// (photos, family members...) needs a fresh start, a change of wording does not.
const shapeOf = (d: WeddingData) =>
  [d.album.length, d.timeline.length, d.families.groom.length, d.families.bride.length].join("-") +
  d.album.map((p) => p.ratio).join();

const Card = () => {
  const [state, setState] = useState<State>("loading");
  const [edits, setEdits] = useState<Partial<WeddingData>>({});

  useEffect(() => {
    load().then(setState, () => setState("error"));
  }, []);

  // the editor sends what has been filled in so far
  useEffect(() => {
    if (!live) return undefined;
    const onMessage = (e: MessageEvent) => {
      if (e.origin === location.origin && e.data?.type === "card-data") setEdits(e.data.data);
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "card-ready" }, location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const names = typeof state === "object" ? [state.own.groom, state.own.bride] : [];
  useEffect(() => {
    document.title = names[0] && names[1] ? `Thiệp cưới ${names[0]} & ${names[1]}` : "Thiệp mời cưới";
  }, [names[0], names[1]]);

  const data = typeof state === "object" ? mergeInvitationData(state.sample, live ? edits : state.own) : null;
  const shape = data && live ? shapeOf(data) : "card";
  const loaded = !!data;
  useEffect(() => {
    if (!quick || !loaded) return undefined;
    const t = window.setTimeout(() => document.querySelector<HTMLElement>(OPENERS)?.click(), 1300);
    return () => window.clearTimeout(t);
  }, [loaded, shape]);

  if (state === "loading") return <LoadingScreen />;
  if (typeof state === "string" || !data) {
    return (
      <div className="iv-page">
        <div className="iv-box">
          <h1>{state === "missing" ? "Không tìm thấy thiệp" : "Chưa mở được thiệp"}</h1>
          <p>
            {state === "missing"
              ? "Đường link không đúng, hoặc thiệp đã hết hạn."
              : "Mạng đang chập chờn, bạn thử tải lại trang nhé."}
          </p>
          {state === "error" && (
            <button type="button" className="iv-btn" onClick={() => location.reload()}>
              Tải lại
            </button>
          )}
        </div>
      </div>
    );
  }

  const { Component } = state;
  return (
    <>
      {(!live || quick) && <MusicPlayer song={data.music} corner />}
      <Component key={shape} data={data} />
      {!live && <Preloader names={[data.groom, data.bride]} beforeOpen={inBook ? bookOpen : undefined} afterFade />}
    </>
  );
};

createRoot(document.getElementById("app")!).render(
  <App theme="light">
    <SnackbarProvider>
      <ZMPRouter memoryRouter>
        <Card />
      </ZMPRouter>
    </SnackbarProvider>
  </App>,
);
