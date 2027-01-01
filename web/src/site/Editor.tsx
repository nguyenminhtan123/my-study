import { ChangeEvent, InputHTMLAttributes, ReactNode, useRef, useState } from "react";

import { GiftSide } from "@/core/types";

import { PHOTO_LABELS, SONGS } from "../../../admin/src/catalog";
import { Form, Gift, MAX_ALBUM, Pic, SAMPLE, readPics, sampleDate, slotsOf, templateName, timelineOf } from "./form";
import { TERMS_SHORT } from "../plan";
import Preview, { Phone, View } from "./Preview";
import { Strip } from "./Strip";
import { usePublish } from "./draft";
import { CardKey } from "./store";
import { Sheet, Switch, useWide } from "./ui";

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

/** Left folded: most couples never need it. `note` says how it stands. What is inside is drawn from the first opening. */
const Fold = ({
  title,
  note,
  open = false,
  children,
}: {
  title: string;
  note: string;
  open?: boolean;
  children: ReactNode;
}) => {
  const [seen, setSeen] = useState(open);
  return (
    <details className="fold" open={open} onToggle={(e) => e.currentTarget.open && setSeen(true)}>
      <summary>
        {title}
        <small>{note}</small>
      </summary>
      {seen && <div>{children}</div>}
    </details>
  );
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
  // folded away until wanted; read once, so typing never folds or unfolds it
  const [hadGift] = useState(() => Object.values(form.gifts).some((g) => g.bank || g.account || g.owner || g.qr));
  // photos are read one after another; each result must land on the newest form
  const latest = useRef(form);
  latest.current = form;
  const change = (patch: Partial<Form>) => {
    latest.current = { ...latest.current, ...patch };
    onChange(latest.current);
  };

  const { busy, error, setError, submit } = usePublish(form, card, onChange, onDone);

  const addPhotos = async (e: ChangeEvent<HTMLInputElement>, place: (pic: Pic) => void, max?: number) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    setError("");
    const bad = await readPics(files, place, max);
    if (bad) setError(`Không đọc được ${bad} ảnh. Vui lòng dùng ảnh JPG hoặc PNG.`);
  };

  const setGift = (side: GiftSide, patch: Partial<Gift>) =>
    change({ gifts: { ...latest.current.gifts, [side]: { ...latest.current.gifts[side], ...patch } } });

  const setStep = (i: number, patch: { time?: string; label?: string }) =>
    change({ timeline: timelineOf(form).map((s, j) => (j === i ? { ...s, ...patch } : s)) });

  const photoButton = (
    label: string,
    pic: Pic | undefined | null,
    onFile: (e: ChangeEvent<HTMLInputElement>) => void,
  ) => (
    <label className="photo">
      {pic ? <img src={pic.src} alt="" /> : <i aria-hidden="true">+</i>}
      <span>{label}</span>
      <input type="file" accept="image/*" onChange={onFile} aria-label={`${pic ? "Đổi" : "Chọn"}: ${label}`} />
    </label>
  );

  const switcher = (
    <Switch<View>
      label="Xem thiệp hay slide"
      value={view}
      options={[
        ["card", "Thiệp"],
        ["slide", "Slide"],
      ]}
      onPick={setView}
    />
  );
  const buttons = (
    <div className="actions">
      <p role="status" className={error ? "error" : "note"}>
        {error || busy || (!onCancel && TERMS_SHORT)}
      </p>
      {onCancel && (
        <button type="button" className="btn" onClick={onCancel} disabled={!!busy}>
          Hủy
        </button>
      )}
      {!wide && (
        <button type="button" className="btn" onClick={() => setPreviewing(true)}>
          Xem thử
        </button>
      )}
      <button type="button" className="btn main" onClick={submit} disabled={!!busy}>
        {action}
      </button>
    </div>
  );

  return (
    <div className="editor">
      <fieldset className="form" disabled={!!busy}>
        <Section id="part-couple" title="Hai bạn và gia đình" note="Ô để trống sẽ dùng chữ mẫu đang hiện mờ.">
          <div className="two pairs">
            <Field label="Tên chú rể">
              <Input
                value={form.groom}
                onText={(groom) => change({ groom })}
                placeholder={SAMPLE.groom}
                maxLength={24}
              />
            </Field>
            <Field label="Tên cô dâu">
              <Input
                value={form.bride}
                onText={(bride) => change({ bride })}
                placeholder={SAMPLE.bride}
                maxLength={24}
              />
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
        </Section>

        <Section
          id="part-photos"
          title="Ảnh cưới"
          note={`Tối đa ${MAX_ALBUM} ảnh, ảnh đầu tiên làm ảnh bìa. Chưa có ảnh thì thiệp dùng ảnh mẫu.`}
        >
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
              <label className={form.album.length ? "photo" : "photo first"}>
                <i aria-hidden="true">+</i>
                <span>
                  {form.album.length ? "Thêm ảnh" : wide ? "Bấm để chọn nhiều ảnh, hoặc kéo ảnh vào đây" : "Chọn ảnh"}
                </span>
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

        <div className="folds">
          <Fold title="Ảnh ở từng vị trí" note={Object.keys(form.slots).length ? "Đã chọn riêng" : "Tự sắp xếp"}>
            <div className="photos">
              {slotsOf(form.templateId).map((key) => (
                <div key={key}>
                  {photoButton(PHOTO_LABELS[key] ?? "Ảnh", form.slots[key], (e) =>
                    addPhotos(e, (pic) => change({ slots: { ...latest.current.slots, [key]: pic } })),
                  )}
                </div>
              ))}
            </div>
          </Fold>
          <Fold title="Lịch trình" note={form.timeline ? "Đã chỉnh sửa" : "Tính theo giờ làm lễ"}>
            <div className="steps">
              {timelineOf(form).map((s, i) => (
                <div key={i}>
                  <Input
                    type="time"
                    aria-label={`Giờ mục ${i + 1}`}
                    value={s.time}
                    onText={(time) => setStep(i, { time })}
                  />
                  <Input
                    aria-label={`Nội dung mục ${i + 1}`}
                    value={s.label}
                    maxLength={30}
                    onText={(v) => setStep(i, { label: v.toUpperCase() })}
                  />
                </div>
              ))}
            </div>
          </Fold>
          <Fold title="Mừng cưới" note={hadGift ? "Đã có số tài khoản" : "Không bắt buộc"} open={hadGift}>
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
          </Fold>
          <Fold title="Nhạc nền" note={SONGS.find((x) => x.id === form.music)?.name ?? "Không có"}>
            <Field label="Bài hát">
              <select value={form.music} onChange={(e) => change({ music: e.target.value })}>
                {SONGS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>
          </Fold>
          <Fold title="Đổi mẫu thiệp" note={templateName(form.templateId)}>
            <Strip value={form.templateId} onPick={(templateId) => change({ templateId })} />
          </Fold>
        </div>
      </fieldset>

      {wide ? (
        <aside className="side">
          {switcher}
          <div className={view === "card" ? "q-card" : "q-slide"}>
            {view === "card" ? <Phone form={form} view="card" /> : <Preview form={form} view="slide" />}
          </div>
          {buttons}
        </aside>
      ) : (
        buttons
      )}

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
