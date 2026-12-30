import { ChangeEvent, useEffect, useRef, useState } from "react";

import { useDraft, usePublish } from "./draft";
import { Form, MAX_ALBUM, SAMPLE, blanksOf, readPics, templateName } from "./form";
import Preview, { Phone, View } from "./Preview";
import { Strip } from "./Strip";
import { PAID, termsFor } from "../plan";
import { CardKey } from "./store";
import { Header, Link, go, useWide } from "./ui";

/** The two names and the photos: all it takes to see a card of one's own. */
export const QuickFields = ({ form, onChange, onError, button }: {
  form: Form;
  onChange: (form: Form) => void;
  onError: (text: string) => void;
  /** the look of the photo button */
  button: string;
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
    else if (files.length > room) onError(`Thiệp nhận ${MAX_ALBUM} ảnh. Slide thêm được đến 200 ảnh sau khi tạo link.`);
  };
  const count = form.album.length + Object.keys(form.slots).length;
  return (
    <div className="q-fields">
      <label>
        <span>Tên chú rể</span>
        <input value={form.groom} maxLength={24} placeholder={SAMPLE.groom} autoComplete="off" enterKeyHint="next" onChange={(e) => change({ groom: e.target.value })} />
      </label>
      <label>
        <span>Tên cô dâu</span>
        <input value={form.bride} maxLength={24} placeholder={SAMPLE.bride} autoComplete="off" enterKeyHint="done" onChange={(e) => change({ bride: e.target.value })} />
      </label>
      <label className={button}>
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
  const screen = useRef<HTMLDivElement>(null);
  const { busy, error, setError, submit } = usePublish(form, card, onChange, onDone);
  const slide = wide || view === "slide";

  return (
    <div className="quick">
      <Header>
        <fieldset disabled={!!busy}>
          <QuickFields form={form} onChange={onChange} onError={setError} button="btn" />
        </fieldset>
      </Header>
      <Strip value={form.templateId} onPick={(templateId) => onChange({ ...form, templateId })} />
      <main>
        <h1 className="hide">Xem thử thiệp và slide cưới, mẫu {templateName(form.templateId)}</h1>
        <div className="q-card" data-off={(!wide && view !== "card") || undefined}>
          <Phone form={form} view="card" quick />
        </div>
        <div className="q-slide" data-off={!slide || undefined} aria-hidden={!slide} data-mark={PAID || undefined} ref={screen}>
          {(slide || ready) && <Preview form={form} view="slide" on={slide} />}
        </div>
      </main>
      <footer>
        <p role="status" className={error ? "error" : "note"}>
          {error || busy || termsFor(form.date) || (wide && blanksOf(form).length ? "Mục chưa điền đang dùng dữ liệu mẫu, sửa lúc nào cũng được." : "")}
        </p>
        {wide ? (
          document.fullscreenEnabled && (
            <button type="button" className="btn" onClick={() => screen.current?.requestFullscreen().catch(() => undefined)}>
              Phóng to slide
            </button>
          )
        ) : (
          <div className="seg" role="group" aria-label="Xem thiệp hay slide">
            {(["card", "slide"] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>
                {v === "card" ? "Thiệp" : "Slide"}
              </button>
            ))}
          </div>
        )}
        <Link className="btn" href={`/?mau=${form.templateId}`}>
          Điền thêm
        </Link>
        <button type="button" className="btn main" onClick={submit} disabled={!!busy}>
          Tạo link
        </button>
      </footer>
    </div>
  );
};

/** "?thu=t33": the card and the slideshow at once, with whatever names and photos there are. */
const QuickPage = ({ templateId }: { templateId: string }) => {
  const { draft, change, finish } = useDraft(templateId);
  if (!draft) return <Header />;
  return (
    <Look
      form={draft.form}
      card={draft.card}
      onChange={(form, card) => {
        change(form, card);
        if (form.templateId !== draft.form.templateId) history.replaceState(null, "", `/?thu=${form.templateId}`);
      }}
      onDone={finish}
    />
  );
};

/** On the home page: the same fields, then straight to the quick look. */
export const QuickStart = () => {
  const { draft, change, save } = useDraft();
  const [error, setError] = useState("");
  return (
    <form
      className="start"
      onSubmit={async (e) => {
        e.preventDefault();
        await save();
        go(`/?thu=${draft?.form.templateId ?? "t01"}`);
      }}
    >
      {/* drawn before the draft is read too: the page arrives ready-made */}
      <QuickFields form={draft?.form ?? EMPTY} onChange={change} onError={setError} button="btn" />
      <button type="submit" className="btn main">
        {PAID ? "Xem thử miễn phí" : "Xem thiệp và slide"}
      </button>
      {error && <p role="alert" className="error">{error}</p>}
    </form>
  );
};
const EMPTY = { groom: "", bride: "", album: [], slots: {}, templateId: "t01" } as unknown as Form;

export default QuickPage;
