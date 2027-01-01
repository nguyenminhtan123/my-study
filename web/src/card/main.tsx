import "@/fonts";
import "zmp-ui/zaui.css";
import "@/css/tailwind.scss";
import "@/css/app.scss";
import "@/css/gallery.scss";

import { ComponentType, useEffect, useLayoutEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { App, SnackbarProvider, ZMPRouter } from "zmp-ui";

import MusicPlayer from "@/components/music-player";
import Preloader, { LoadingScreen } from "@/components/preloader";
import { WeddingData } from "@/core/types";

import { mergeInvitationData } from "./invitations";
import { farDone, nearDone, useNearFirst } from "./near";
import { code, fetchCard, locked, manageLink, samples } from "./row";
import Gate from "./gate";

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
/** Some openings take five seconds. Guests see one once; someone going through the templates sees them all: twice as fast. */
const hurry = () => {
  const until = performance.now() + 6000;
  const step = () => {
    for (const a of document.getAnimations()) {
      const { iterations } = a.effect?.getTiming() ?? {};
      if (iterations !== Infinity && a.playbackRate === 1) a.playbackRate = 2.2;
    }
    if (performance.now() < until) window.setTimeout(step, 100);
  };
  requestAnimationFrame(step);
};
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

type Loaded = { Component: Template; sample: WeddingData; own: Partial<WeddingData>; trial?: boolean };
type State = Loaded | "loading" | "missing" | "error";

const load = async (): Promise<State> => {
  let id = query.get("xem") ?? "";
  let own: Partial<WeddingData> = {};
  let trial = false;
  if (code) {
    const row = await fetchCard();
    if (!row) return "missing";
    id = row.template_id;
    own = row.data;
    trial = !!row.trial;
  }
  const template = await loadTemplate(id);
  return template ? { ...template, own, trial } : "missing";
};

// Templates set up their scroll effects once, when they open: a change in how many blocks there are
// (photos, family members...) needs a fresh start, a change of wording does not.
const shapeOf = (d: WeddingData) =>
  [d.album.length, d.timeline.length, d.families.groom.length, d.families.bride.length].join("-") +
  d.album.map((p) => p.ratio).join();

const Card = () => {
  const [state, setState] = useState<State>("loading");
  const [passed, setPassed] = useState(inBook || !!manageLink());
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
  useNearFirst(loaded);

  // In the site's frames the template's own picture covers the card (Preview.tsx) until the first screen has its
  // photos and lettering. The card's opening is held for as long, like under the waiting screen of a real card.
  const [shown, setShown] = useState(!live);
  useLayoutEffect(() => {
    if (shown || !loaded) return undefined;
    document.body.classList.add("pl-hold");
    let t = 0;
    // all but the icon font of zmp-ui, which comes from a server of Zalo's
    const fonts = async () => {
      for (let wait = [1] as unknown[]; wait.length; ) {
        // drawn once: now the browser knows which ones the words need
        await new Promise((r) => requestAnimationFrame(() => window.setTimeout(r)));
        wait = [...document.fonts].filter((f) => f.status === "loading" && !/zmp|icon/i.test(f.family));
        await Promise.allSettled((wait as FontFace[]).map((f) => f.loaded));
      }
    };
    const lettering = Promise.race([fonts(), new Promise((r) => window.setTimeout(r, 2500))]);
    Promise.all([nearDone, lettering]).then(() => {
      window.parent.postMessage({ type: "card-shown" }, location.origin);
      t = window.setTimeout(() => setShown(true), 200);
    });
    return () => {
      window.clearTimeout(t);
      document.body.classList.remove("pl-hold");
    };
  }, [loaded, shown]);
  useEffect(() => {
    if (!live) return undefined;
    const touch = () => window.parent.postMessage({ type: "card-touch" }, location.origin);
    window.addEventListener("pointerdown", touch, true);
    return () => window.removeEventListener("pointerdown", touch, true);
  }, []);

  useEffect(() => {
    if (!quick || !loaded || !shown) return undefined;
    hurry();
    const t = window.setTimeout(() => document.querySelector<HTMLElement>(OPENERS)?.click(), 600);
    return () => window.clearTimeout(t);
  }, [loaded, shown, shape]);

  if (state === "loading") return <LoadingScreen />;
  if (state === "missing" && locked) {
    const manage = manageLink();
    return (
      <div className="iv-page">
        <div className="iv-box">
          <h1>{manage ? "Thiệp đã hết thời gian xem thử" : "Thiệp đang tạm khóa"}</h1>
          <p>
            {manage
              ? "Khách mời tạm thời không mở được thiệp. Thông tin và ảnh vẫn còn đủ."
              : "Vui lòng liên hệ cô dâu chú rể để biết ngày giờ và địa điểm."}
          </p>
          {manage && (
            <a className="iv-btn" href={manage} target="_top">
              Mở lại thiệp
            </a>
          )}
        </div>
      </div>
    );
  }
  if (typeof state === "string" || !data) {
    return (
      <div className="iv-page">
        <div className="iv-box">
          <h1>{state === "missing" ? "Không tìm thấy thiệp" : "Chưa mở được thiệp"}</h1>
          <p>
            {state === "missing"
              ? "Đường link không đúng, hoặc thiệp đã hết hạn."
              : "Kết nối mạng không ổn định. Vui lòng tải lại trang."}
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

  if (state.trial && !passed) return <Gate names={`${data.groom} & ${data.bride}`} onOpen={() => setPassed(true)} />;

  const { Component } = state;
  return (
    <>
      {(!live || quick) && <MusicPlayer song={data.music} corner after={farDone} />}
      <Component key={shape} data={data} />
      {!live && <Preloader names={[data.groom, data.bride]} beforeOpen={inBook ? bookOpen : undefined} afterFade />}
      {state.trial && <p className="trial">Bản xem thử, chưa kích hoạt</p>}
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
