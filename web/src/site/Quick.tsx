import { ChevronLeft, Clapperboard, LayoutGrid, Mail, UserPen } from "lucide-react";
import { CSSProperties, ChangeEvent, useEffect, useRef, useState } from "react";

import { useDraft, usePublish } from "./draft";
import { Form, MAX_ALBUM, SAMPLE, readPics, templateName } from "./form";
import { tryPath } from "./paths";
import Preview, { Phone, View } from "./Preview";
import { Strip } from "./Strip";
import { PAID, TERMS_SHORT } from "../plan";
import { CardKey } from "./store";
import { Header, Link, go, useWide } from "./ui";

const Name = ({ label, sample, value, last, onText }: { label: string; sample: string; value: string; last?: boolean; onText: (v: string) => void }) => (
  <label>
    <span>{label}</span>
    <input value={value} maxLength={24} placeholder={sample} autoComplete="off" enterKeyHint={last ? "done" : "next"} onChange={(e) => onText(e.target.value)} />
  </label>
);
const Names = ({ form, change }: { form: Form; change: (patch: Partial<Form>) => void }) => (
  <>
    <Name label="Tên chú rể" sample={SAMPLE.groom} value={form.groom} onText={(groom) => change({ groom })} />
    <Name label="Tên cô dâu" sample={SAMPLE.bride} value={form.bride} last onText={(bride) => change({ bride })} />
  </>
);

/** The two names and the photos: all it takes to see a card of one's own. */
const QuickFields = ({ form, onChange, onError }: {
  form: Form;
  onChange: (form: Form) => void;
  onError: (text: string) => void;
}) => {
  const latest = useRef(form);
  latest.current = form;
  const [reading, setReading] = useState(false);
  const change = (patch: Partial<Form>) => {
    latest.current = { ...latest.current, ...patch };
    onChange(latest.current);
  };
  const add = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!files.length) return;
    onError("");
    setReading(true);
    const room = Math.max(0, MAX_ALBUM - latest.current.album.length);
    const bad = await readPics(files.slice(0, room), (pic) => change({ album: [...latest.current.album, pic] }));
    setReading(false);
    if (bad) onError(`Không đọc được ${bad} ảnh. Vui lòng dùng ảnh JPG hoặc PNG.`);
    else if (files.length > room) onError(`Thiệp nhận ${MAX_ALBUM} ảnh. Slide thêm được đến 200 ảnh sau khi tạo thiệp.`);
  };
  const count = form.album.length + Object.keys(form.slots).length;
  return (
    <div className="q-fields">
      <Names form={form} change={change} />
      <label className="btn">
        {reading ? "Đang thêm" : count ? `${count} ảnh` : "Thêm ảnh"}
        <input type="file" accept="image/*" multiple disabled={reading} onChange={add} aria-label="Thêm ảnh cưới, chọn nhiều ảnh một lần" />
      </label>
    </div>
  );
};

const Look = ({ form, card, onChange, onDone }: {
  form: Form;
  card?: CardKey;
  onChange: (form: Form, card?: CardKey) => void;
  onDone: (form: Form, card: CardKey) => void;
}) => {
  const wide = useWide();
  const [view, setView] = useState<View>("card");
  // the slideshow gets ready behind the card, once the card itself has had its turn
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 1500);
    return () => window.clearTimeout(t);
  }, []);
  // on a phone the card has the whole screen down to one bar; the templates, or the names, open over it and the card
  // draws back to stay in sight whole. A touch on the card puts them away again
  const [panel, setPanel] = useState<"" | "strip" | "names">(() => (window.innerHeight > 480 ? "strip" : ""));
  const room = useRef<HTMLElement>(null);
  const [back, setBack] = useState(1);
  useEffect(() => {
    const el = room.current!;
    const fit = () => {
      const over = panel && !wide ? el.parentElement!.querySelector<HTMLElement>(panel === "strip" ? ".q-strip" : ".top")!.offsetHeight : 0;
      setBack(over && el.clientHeight > 380 ? (el.clientHeight - over) / el.clientHeight : 1);
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [panel, wide]);
  const turn = (to: "strip" | "names") => setPanel(panel === to ? "" : to);
  const screen = useRef<HTMLDivElement>(null);
  const { busy, error, setError, submit } = usePublish(form, card, onChange, onDone);
  const slide = wide || view === "slide";

  return (
    <div className="quick" data-panel={panel || undefined}>
      <Header>
        <fieldset
          disabled={!!busy}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || wide) return;
            (e.target as HTMLElement).blur();
            setPanel("");
          }}
        >
          <QuickFields form={form} onChange={onChange} onError={setError} />
        </fieldset>
      </Header>
      <div className="q-strip">
        <Strip value={form.templateId} onPick={(templateId) => onChange({ ...form, templateId })} />
        {!wide && <p className="note">{TERMS_SHORT}</p>}
      </div>
      <main ref={room} style={{ "--back": back } as CSSProperties}>
        <h1 className="hide">Xem thử thiệp và slide cưới, mẫu {templateName(form.templateId)}</h1>
        <div className="q-card" data-off={(!wide && view !== "card") || undefined}>
          <Phone form={form} view="card" quick onTouch={() => setPanel("")} />
        </div>
        <div className="q-slide" data-off={!slide || undefined} aria-hidden={!slide} data-mark={PAID || undefined} ref={screen}>
          {(slide || ready) && <Preview form={form} view="slide" on={slide} />}
          {wide && document.fullscreenEnabled && (
            <button type="button" className="btn small" onClick={() => screen.current?.requestFullscreen().catch(() => undefined)}>
              Phóng to
            </button>
          )}
        </div>
      </main>
      <footer>
        <p role="status" className={error ? "error" : "note"}>
          {error || busy || (wide && TERMS_SHORT)}
        </p>
        {!wide && (
          <nav aria-label="Công cụ">
            <Link href="/" aria-label="Về trang chủ">
              <ChevronLeft />
            </Link>
            <button type="button" aria-pressed={panel === "strip"} onClick={() => turn("strip")}>
              <LayoutGrid />
              Mẫu
            </button>
            <button type="button" aria-pressed={panel === "names"} onClick={() => turn("names")}>
              <UserPen />
              Tên, ảnh
            </button>
            <button type="button" onClick={() => setView(view === "card" ? "slide" : "card")}>
              {view === "card" ? <Clapperboard /> : <Mail />}
              {view === "card" ? "Slide" : "Thiệp"}
            </button>
          </nav>
        )}
        <button type="button" className="btn main" onClick={submit} disabled={!!busy}>
          Tạo thiệp
        </button>
      </footer>
    </div>
  );
};

/** "/try/t33": the card and the slideshow at once, with whatever names and photos there are. */
const QuickPage = ({ templateId }: { templateId: string }) => {
  const { draft, change, finish } = useDraft(templateId);
  if (!draft) return <Header />;
  return (
    <Look
      form={draft.form}
      card={draft.card}
      onChange={(form, card) => {
        change(form, card);
        if (form.templateId !== draft.form.templateId) history.replaceState(null, "", tryPath(form.templateId));
      }}
      onDone={finish}
    />
  );
};

/** On the home page: the names only, then straight to the quick look. */
export const QuickStart = () => {
  const { draft, change, save } = useDraft();
  const form = draft?.form ?? EMPTY;
  return (
    <form
      className="start"
      onSubmit={async (e) => {
        e.preventDefault();
        await save();
        go(tryPath(draft?.form.templateId ?? "t01"));
      }}
    >
      {/* drawn before the draft is read too: the page arrives ready-made */}
      <Names form={form} change={(patch) => change({ ...form, ...patch })} />
      <button type="submit" className="btn main">
        {PAID ? "Xem thử miễn phí" : "Xem thiệp và slide"}
      </button>
    </form>
  );
};
const EMPTY = { groom: "", bride: "", album: [], slots: {}, templateId: "t01" } as unknown as Form;

export default QuickPage;
