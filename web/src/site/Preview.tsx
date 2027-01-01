import { useEffect, useRef, useState } from "react";

import { Form, previewData } from "./form";
import { thumbOf } from "./ui";
import { warmAround } from "./warm";

export type View = "card" | "slide";

/** The real card, or its slideshow, in a frame, following the form as it is typed. */
const Preview = ({ form, view, quick, on = true, onTouch }: {
  form: Form;
  view: View;
  /** the card opens by itself, and plays its song from the first tap in it */
  quick?: boolean;
  /** false: loaded out of sight; the slideshow begins when this turns true */
  on?: boolean;
  /** a finger or the mouse is on the card itself */
  onTouch?: () => void;
}) => {
  const frame = useRef<HTMLIFrameElement>(null);
  const first = useRef(form.templateId);
  const latest = useRef({ form, on, onTouch });
  latest.current = { form, on, onTouch };
  const post = (message: object) => frame.current?.contentWindow?.postMessage(message, location.origin);
  // `now`: the first time there is nothing to wait for
  const send = (now = false) =>
    post({ type: "card-data", template: latest.current.form.templateId, data: previewData(latest.current.form), now });
  const turn = () => view === "slide" && post({ type: "slide-on", on: latest.current.on });
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === "card-touch") latest.current.onTouch?.();
      if (e.data?.type === "card-shown") setShown(latest.current.form.templateId);
      if (e.data?.type !== "card-ready") return;
      turn();
      send(true);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const t = window.setTimeout(send, 150);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form]);
  useEffect(() => {
    turn();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);
  // which template's card has its first screen ready; until then the template's picture, here already, stands in
  const [shown, setShown] = useState("");
  const ready = shown === form.templateId;
  useEffect(() => {
    if (view === "slide") return undefined;
    if (ready) return warmAround(form.templateId);
    const t = window.setTimeout(() => setShown(form.templateId), 9000);
    return () => window.clearTimeout(t);
  }, [ready, form.templateId, view]);
  const page = (
    <iframe
      ref={frame}
      // the slideshow changes template in place; a card is a page of its own
      key={view === "slide" ? "slide" : form.templateId}
      src={view === "slide" ? `/card.html?slide=${first.current}&live=1` : `/card.html?xem=${form.templateId}&live=1${quick ? "&nhanh=1" : ""}`}
      title={view === "slide" ? "Xem trước slide cưới của bạn" : "Xem trước thiệp của bạn"}
      allow="autoplay; gyroscope; accelerometer"
    />
  );
  if (view === "slide") return page;
  return (
    <div className="framed">
      {page}
      <div key={`pic-${form.templateId}`} className="stand-in" data-off={ready || undefined} aria-hidden="true">
        <img src={thumbOf(form.templateId)} alt="" />
        <svg viewBox="0 0 32 29">
          <path d="M16 28C-6 14 2-2 16 6.5 30-2 38 14 16 28Z" />
        </svg>
      </div>
    </div>
  );
};

/** A preview shown whole at the size of a phone, made smaller if the room is lower than a phone. */
export const Phone = (props: Parameters<typeof Preview>[0]) => {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = box.current!;
    const watch = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  // no smaller than half: on a phone held sideways it shows the top and scrolls
  const k = size.h && Math.max(0.5, Math.min(1, size.h / 620));
  const w = Math.min(430, size.w / (k || 1));
  return (
    <div className="q-phone" ref={box}>
      {k > 0 && (
        <div style={{ width: w * k, height: size.h }}>
          <div style={{ width: w, height: size.h / k, transform: `scale(${k})`, transformOrigin: "0 0" }}>
            <Preview {...props} />
          </div>
        </div>
      )}
    </div>
  );
};

export default Preview;
