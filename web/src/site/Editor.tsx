import { ChangeEvent, InputHTMLAttributes, ReactNode, useEffect, useRef, useState } from "react";

import { GiftSide } from "@/core/types";

import { PHOTO_LABELS, SONGS, TEMPLATES } from "../../../admin/src/catalog";
import { explain } from "../api";
import {
  Form,
  Gift,
  MAX_ALBUM,
  Pic,
  SAMPLE,
  blanksOf,
  previewData,
  readPic,
  sampleDate,
  slotsOf,
  templateName,
  timelineOf,
} from "./form";
import { publish } from "./publish";
import { CardKey } from "./store";
import { Sheet, thumbOf } from "./ui";

const SIDES: { side: GiftSide; who: string; house: string }[] = [
  { side: "groom", who: "Chú rể", house: "Bố mẹ chú rể" },
  { side: "bride", who: "Cô dâu", house: "Bố mẹ cô dâu" },
];

const Field = ({
  label,
  hint,
  wide,
  children,
}: {
  label: string;
  hint?: string;
  /** takes a full row on phones */
  wide?: boolean;
  children: ReactNode;
}) => (
  <label className={wide ? "field wide" : "field"}>
    <span>{label}</span>
    {children}
    {hint && <small>{hint}</small>}
  </label>
);

const Input = ({
  onText,
  ...rest
}: { onText: (v: string) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, "onChange">) => (
  <input {...rest} onChange={(e) => onText(e.target.value)} />
);

const Section = ({ id, title, note, children }: { id?: string; title: string; note?: string; children: ReactNode }) => (
  <section className="part" id={id}>
    <h2>{title}</h2>
    {note && <p className="lead">{note}</p>}
    {children}
  </section>
);

type View = "card" | "slide";

/** The real card, or its slideshow, in a phone-sized frame, following the form as it is typed. */
const Preview = ({ form, view }: { form: Form; view: View }) => {
  const frame = useRef<HTMLIFrameElement>(null);
  const latest = useRef(form);
  latest.current = form;
  const send = () =>
    frame.current?.contentWindow?.postMessage(
      { type: "card-data", data: previewData(latest.current) },
      location.origin,
    );
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source === frame.current?.contentWindow && e.data?.type === "card-ready") send();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  useEffect(() => {
    const t = window.setTimeout(send, 250);
    return () => window.clearTimeout(t);
  }, [form]);
  return (
    <iframe
      ref={frame}
      key={view + form.templateId}
      src={view === "slide" ? `/slide/${form.templateId}?live=1` : `/card.html?xem=${form.templateId}&live=1`}
      title={view === "slide" ? "Xem trước slide cưới của bạn" : "Xem trước thiệp của bạn"}
    />
  );
};

const wideQuery = window.matchMedia("(min-width: 960px)");
const useWide = () => {
  const [wide, setWide] = useState(wideQuery.matches);
  useEffect(() => {
    const on = () => setWide(wideQuery.matches);
    wideQuery.addEventListener("change", on);
    return () => wideQuery.removeEventListener("change", on);
  }, []);
  return wide;
};

/** "2027-05-16" -> "16/05/2027" */
const dayText = (iso: string) => iso.split("-").reverse().join("/");
const today = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);

const Editor = ({
  form,
  card,
  action,
  onChange,
  onDone,
  onCancel,
}: {
  form: Form;
  card?: CardKey;
  action: string;
  onChange: (form: Form, card?: CardKey) => void;
  onDone: (form: Form, card: CardKey) => void;
  onCancel?: () => void;
}) => {
  const wide = useWide();
  const [previewing, setPreviewing] = useState(false);
  const [view, setView] = useState<View>("card");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  // folded away until wanted; read once, so typing never folds or unfolds it
  const [hadGift] = useState(() => Object.values(form.gifts).some((g) => g.bank || g.account || g.owner || g.qr));
  const strip = useRef<HTMLDivElement>(null);
  // photos are read one after another; each result must land on the newest form
  const latest = useRef(form);
  latest.current = form;
  const change = (patch: Partial<Form>) => {
    latest.current = { ...latest.current, ...patch };
    onChange(latest.current);
  };

  useEffect(() => {
    const el = strip.current;
    const on = el?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (el && on) el.scrollLeft = on.offsetLeft - el.clientWidth / 2 + on.clientWidth / 2;
  }, [form.templateId]);

  const addPhotos = async (e: ChangeEvent<HTMLInputElement>, place: (pic: Pic) => void, max?: number) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    setError("");
    let bad = 0;
    for (const file of files) {
      try {
        place(await readPic(file, max));
      } catch {
        bad += 1;
      }
    }
    if (bad) setError(`Không đọc được ${bad} ảnh. Bạn thử ảnh JPG hoặc PNG nhé.`);
  };

  const setGift = (side: GiftSide, patch: Partial<Gift>) =>
    change({ gifts: { ...latest.current.gifts, [side]: { ...latest.current.gifts[side], ...patch } } });

  const setStep = (i: number, patch: { time?: string; label?: string }) =>
    change({ timeline: timelineOf(form).map((s, j) => (j === i ? { ...s, ...patch } : s)) });

  const submit = async () => {
    setError("");
    setBusy("Đang tạo thiệp…");
    try {
      const saved = await publish(form, card, (f, c, label) => {
        latest.current = f;
        onChange(f, c);
        setBusy(label);
      });
      onDone(latest.current, saved);
    } catch (e) {
      setError(explain(e));
      setBusy("");
    }
  };

  const photoButton = (label: string, pic: Pic | undefined | null, onFile: (e: ChangeEvent<HTMLInputElement>) => void) => (
    <label className="photo">
      {pic ? <img src={pic.src} alt="" /> : <i aria-hidden="true">+</i>}
      <span>{label}</span>
      <input type="file" accept="image/*" onChange={onFile} aria-label={`${pic ? "Đổi" : "Chọn"}: ${label}`} />
    </label>
  );

  const switcher = (
    <button type="button" className="btn" onClick={() => setView(view === "card" ? "slide" : "card")}>
      {view === "card" ? "Xem slide" : "Xem thiệp"}
    </button>
  );

  return (
    <div className="editor">
      <fieldset className="form" disabled={!!busy}>
        <Section title="Mẫu thiệp" note={`Đang dùng: ${templateName(form.templateId)}`}>
          <div className="strip" ref={strip}>
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={t.id === form.templateId}
                aria-label={templateName(t.id)}
                onClick={() => change({ templateId: t.id })}
              >
                <img src={thumbOf(t.id)} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        </Section>

        <Section id="part-couple" title="Hai bạn và gia đình" note="Mục nào để trống, thiệp dùng dữ liệu mẫu đang hiện mờ trong ô.">
          <div className="two pairs">
            <Field label="Tên chú rể">
              <Input value={form.groom} onText={(groom) => change({ groom })} placeholder={SAMPLE.groom} maxLength={24} />
            </Field>
            <Field label="Tên cô dâu">
              <Input value={form.bride} onText={(bride) => change({ bride })} placeholder={SAMPLE.bride} maxLength={24} />
            </Field>
            {SIDES.map(({ side, house }) => (
              <Field key={side} label={house} wide hint="Mỗi người một dòng">
                <textarea
                  rows={2}
                  maxLength={160}
                  value={form.families[side]}
                  placeholder={side === "groom" ? SAMPLE.groomParents : SAMPLE.brideParents}
                  onChange={(e) => change({ families: { ...form.families, [side]: e.target.value } })}
                />
              </Field>
            ))}
          </div>
        </Section>

        <Section id="part-time" title="Ngày giờ và địa điểm">
          <div className="two pairs">
            <Field label="Ngày cưới" hint={form.date ? "Ngày âm lịch tự tính" : `Để trống: ${dayText(sampleDate())}`}>
              <Input type="date" min={today()} value={form.date} onText={(date) => change({ date })} />
            </Field>
            <Field label="Giờ làm lễ">
              <Input type="time" value={form.time} onText={(time) => change({ time })} />
            </Field>
            <Field label="Tên địa điểm" wide>
              <Input
                value={form.venueName}
                onText={(venueName) => change({ venueName })}
                placeholder={SAMPLE.venueName}
                maxLength={80}
              />
            </Field>
            <Field label="Địa chỉ" wide hint="Dùng cho nút chỉ đường">
              <Input
                value={form.venueAddress}
                onText={(venueAddress) => change({ venueAddress })}
                placeholder={SAMPLE.venueAddress}
                maxLength={160}
              />
            </Field>
          </div>
          <h3>Lịch trình</h3>
          <div className="steps">
            {timelineOf(form).map((s, i) => (
              <div key={i}>
                <Input type="time" aria-label={`Giờ mục ${i + 1}`} value={s.time} onText={(time) => setStep(i, { time })} />
                <Input
                  aria-label={`Nội dung mục ${i + 1}`}
                  value={s.label}
                  maxLength={30}
                  onText={(v) => setStep(i, { label: v.toUpperCase() })}
                />
              </div>
            ))}
          </div>
        </Section>

        <Section
          id="part-photos"
          title="Ảnh cưới"
          note="Chưa có ảnh thì thiệp và slide dùng ảnh mẫu. Có ảnh của hai bạn thì chỉ dùng ảnh đó, một ảnh cũng đủ."
        >
          <div className="photos">
            {slotsOf(form.templateId).map((key) => (
              <div key={key}>
                {photoButton(PHOTO_LABELS[key] ?? "Ảnh", form.slots[key], (e) =>
                  addPhotos(e, (pic) => change({ slots: { ...latest.current.slots, [key]: pic } })),
                )}
              </div>
            ))}
          </div>
          <h3>
            Album ({form.album.length}/{MAX_ALBUM})
          </h3>
          <div className="photos">
            {form.album.map((pic, i) => (
              <figure key={pic.id}>
                <img src={pic.src} alt={`Ảnh album ${i + 1}`} />
                <figcaption>
                  <button
                    type="button"
                    aria-label={`Đưa ảnh ${i + 1} lên trước`}
                    disabled={!i}
                    onClick={() => {
                      const album = [...form.album];
                      [album[i - 1], album[i]] = [album[i], album[i - 1]];
                      change({ album });
                    }}
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    aria-label={`Bỏ ảnh ${i + 1}`}
                    onClick={() => change({ album: form.album.filter((p) => p.id !== pic.id) })}
                  >
                    Bỏ
                  </button>
                </figcaption>
              </figure>
            ))}
            {form.album.length < MAX_ALBUM && (
              <label className="photo">
                <i aria-hidden="true">+</i>
                <span>Thêm nhiều ảnh</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  aria-label="Thêm ảnh vào album"
                  onChange={(e) =>
                    addPhotos(e, (pic) => {
                      if (latest.current.album.length < MAX_ALBUM) change({ album: [...latest.current.album, pic] });
                    })
                  }
                />
              </label>
            )}
          </div>
        </Section>

        <Section title="Mừng cưới" note="Không bắt buộc. Để trống thì thiệp hiện một lời cảm ơn thay cho số tài khoản.">
          <details open={hadGift}>
            <summary>Số tài khoản và mã QR</summary>
            <div className="two">
              {SIDES.map(({ side, who }) => (
                <div key={side} className="gift">
                  <h3>{who}</h3>
                  <Field label="Ngân hàng">
                    <Input value={form.gifts[side].bank} onText={(bank) => setGift(side, { bank })} maxLength={60} />
                  </Field>
                  <Field label="Số tài khoản">
                    <Input
                      inputMode="numeric"
                      value={form.gifts[side].account}
                      onText={(account) => setGift(side, { account })}
                      maxLength={30}
                    />
                  </Field>
                  <Field label="Chủ tài khoản">
                    <Input
                      value={form.gifts[side].owner}
                      onText={(owner) => setGift(side, { owner: owner.toUpperCase() })}
                      maxLength={60}
                    />
                  </Field>
                  <div className="qr">
                    {photoButton("Ảnh mã QR", form.gifts[side].qr, (e) =>
                      addPhotos(e, (qr) => setGift(side, { qr }), 900),
                    )}
                    {form.gifts[side].qr && (
                      <button type="button" className="btn small" onClick={() => setGift(side, { qr: null })}>
                        Bỏ mã QR
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </details>
        </Section>

        <Section title="Nhạc nền">
          <Field label="Bài hát">
            <select value={form.music} onChange={(e) => change({ music: e.target.value })}>
              {SONGS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
        </Section>
      </fieldset>

      {wide && (
        <aside className="phone">
          <Preview form={form} view={view} />
        </aside>
      )}

      <div className="actions">
        <p role="status" className={error ? "error" : "note"}>
          {error || busy || (blanksOf(form).length ? "Có thể tạo ngay: mục để trống dùng dữ liệu mẫu." : "")}
        </p>
        {onCancel && (
          <button type="button" className="btn" onClick={onCancel} disabled={!!busy}>
            Thôi
          </button>
        )}
        {wide ? (
          switcher
        ) : (
          <button type="button" className="btn" onClick={() => setPreviewing(true)}>
            Xem thử
          </button>
        )}
        <button type="button" className="btn main" onClick={submit} disabled={!!busy}>
          {action}
        </button>
      </div>

      {previewing && !wide && (
        <Sheet label="Xem trước thiệp" onClose={() => setPreviewing(false)}>
          <Preview form={form} view={view} />
          <div className="sheet-bar">
            {switcher}
            <button type="button" className="btn main" onClick={() => setPreviewing(false)}>
              Sửa tiếp
            </button>
          </div>
        </Sheet>
      )}
    </div>
  );
};

export default Editor;
