import { CSSProperties, PointerEvent, useEffect, useRef, useState } from "react";
import { Page } from "zmp-ui";

import "@/templates/_kit/kit.scss";
import "@/templates/t34/styles.scss";
import { PhotoSlot, WeddingData } from "@/core/types";
import { dateParts } from "@/templates/_kit/date";
import {
  Countdown,
  GiftCard,
  LunarNote,
  RsvpForm,
  VenueActions,
  photoSrc,
  useGuestName,
} from "@/templates/_kit/sections";
import { LenticularPhoto } from "@/templates/_kit/lenticular";
import olive from "@/static/t34/olive.webp";
import cosmos from "@/static/t34/cosmos.webp";
import babys from "@/static/t34/babys.webp";
import fern from "@/static/t34/fern.webp";
import seal from "@/static/t34/seal.webp";
import bloom from "@/static/t34/bloom.webp";

// Template 34: Ô cửa vòm. Plain ivory paper; every photo is seen through an arch cut in it, with big numbers in
// the paper's own colour standing on the foot of the arch (the date on the cover, 01 02 03 in the album, "Cảm ơn"
// at the end), on real cotton paper with pressed flowers tucked round the page (the owner's Gemini pieces, see
// docs/CREDITS.md). The invitation and the RSVP sit on a vellum sheet closed by a wax seal; the programme is a row of
// small windows; the calendar is the days rolling past the wedding day; the album is a stack of prints the guest pushes aside one by one.
// Mockup: design/t34/mockup2.html. The cover's window is a lenticular card ("thẻ hình nháy") of three photos: the cover in the middle,
// "flip2" when the phone tilts left, "flip" when it tilts right; see _kit/lenticular.tsx. It replaced a depth effect
// the owner found fake.
// Approved mockup: design/t34/mockup.html.

// iPhone: the waiting screen stops at "Mở thiệp" (--k-tap), and that tap asks for the phone's tilt
const IOS =
  typeof navigator !== "undefined" &&
  (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

/** A photo seen through an arch cut in the paper; `num` stands on its foot in the paper's colour. */
const Window = ({
  photo,
  left,
  right,
  num,
  className = "",
  style,
}: {
  photo: PhotoSlot;
  /** photos on either side: the window becomes a lenticular card that turns to them as the phone tilts */
  left?: PhotoSlot;
  right?: PhotoSlot;
  num?: string;
  className?: string;
  style?: CSSProperties;
}) => (
  <div className={`t34-win ${className}`} style={style}>
    <div className="t34-hole">
      {left || right ? (
        <LenticularPhoto
          photos={[left, photo, right].filter((p): p is PhotoSlot => !!p).map(photoSrc)}
          start={left ? 1 : 0}
          style={{ width: "100%", height: "100%" }}
        />
      ) : (
        <img src={photoSrc(photo)} alt={photo.label} />
      )}
    </div>
    {num && <span className="t34-num">{num}</span>}
  </div>
);

/** a pressed flower laid on the paper (absolutely placed in its section) */
const Bot = ({ src, style }: { src: string; style: CSSProperties }) => <img className="t34-bot" src={src} alt="" style={style} />;

// a pressed flower in each window of the programme, in turn
const PROG_ART = [babys, cosmos, olive, fern];

// each photo keeps its own tilt in the stack, so a print looks the same each time it comes back to the top
const TILTS = [-3, 5, -6, 3, -2, 6, -4, 2];

/** the album: a stack of prints; the guest pushes the top one aside and it slides to the bottom of the stack */
const Stack = ({ photos }: { photos: PhotoSlot[] }) => {
  const [order, setOrder] = useState(() => photos.map((_, i) => i));
  const [dx, setDx] = useState(0);
  const [fly, setFly] = useState(0); // -1 / 1 while the top print flies out to that side
  const drag = useRef<{ x: number; y: number; id: number; on: boolean } | null>(null);
  const n = photos.length;

  const send = (dir: number) => {
    setFly(dir);
    window.setTimeout(() => {
      setOrder((o) => [...o.slice(1), o[0]]);
      setFly(0);
      setDx(0);
    }, 320);
  };
  const down = (e: PointerEvent) => {
    if (fly) return;
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false };
  };
  const move = (e: PointerEvent) => {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const mx = e.clientX - g.x;
    // a mostly sideways move takes the print; a mostly upright one is left to scroll the page
    if (!g.on && Math.abs(mx) > 8 && Math.abs(mx) > Math.abs(e.clientY - g.y)) {
      g.on = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    if (g.on) setDx(mx);
  };
  const up = () => {
    const g = drag.current;
    drag.current = null;
    if (!g?.on) return;
    if (Math.abs(dx) > 70) send(Math.sign(dx));
    else setDx(0);
  };

  return (
    <>
      <div className="t34-stack">
        {order
          .slice()
          .reverse()
          .map((i, k) => {
            const top = k === n - 1;
            const depth = n - 1 - k; // 0 = top
            const x = top ? (fly ? fly * 420 : dx) : 0;
            const r = TILTS[i % TILTS.length] + (top ? x / 18 : 0);
            return (
              <div
                key={photos[i].key}
                className={`t34-print ${top ? "t34-print-top" : ""}`}
                style={{
                  transform: `translate(${x}px, ${depth * 4}px) rotate(${r}deg)`,
                  transition: top && drag.current?.on ? "none" : "transform .32s ease",
                  zIndex: k,
                }}
                onPointerDown={top ? down : undefined}
                onPointerMove={top ? move : undefined}
                onPointerUp={top ? up : undefined}
                onPointerCancel={top ? up : undefined}
              >
                <img src={photoSrc(photos[i])} alt={photos[i].label} draggable={false} />
              </div>
            );
          })}
        <img className="t34-stack-bloom" src={bloom} alt="" />
      </div>
      <p className="t34-lead t34-small t34-stack-hint">
        {order[0] + 1} / {n} · Vuốt để xem ảnh tiếp
      </p>
    </>
  );
};

/** the days rolling past the wedding day, which stands big in the middle with a pressed bloom on its corner */
const DayRoll = ({ iso, weekday }: { iso: string; weekday: string }) => {
  const day = new Date(iso);
  const near = (n: number) => {
    const t = new Date(day);
    t.setDate(t.getDate() + n);
    return t.getDate();
  };
  return (
    <>
      <div className="t34-roll">
        {[-3, -2, -1].map((n) => (
          <span key={n}>{near(n)}</span>
        ))}
        <b>
          {near(0)}
          <img src={bloom} alt="" />
        </b>
        {[1, 2, 3].map((n) => (
          <span key={n}>{near(n)}</span>
        ))}
      </div>
      <p className="t34-caps t34-roll-day">{weekday}</p>
    </>
  );
};

const Rule = () => <i className="t34-rule" data-anim="up" />;

const Template34 = ({ data }: { data: WeddingData }) => {
  const d = dateParts(data.weddingISO);
  const guest = useGuestName();
  const { photos } = data;
  const root = useRef<HTMLDivElement>(null);

  // entrances: every block rises or zooms in as it scrolls into view
  useEffect(() => {
    const host = root.current;
    if (!host) return undefined;
    const reveal = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("t34-in")),
      { threshold: 0.15 },
    );
    host.querySelectorAll("[data-anim]").forEach((el) => reveal.observe(el));
    return () => reveal.disconnect();
  }, []);

  // long names get a little smaller so each stays on one line
  const longest = Math.max(data.groom.length, data.bride.length);
  const nameSize = longest > 14 ? 24 : longest > 11 ? 27 : 30;

  return (
    <Page className={`t34-root ${IOS ? "t34-ios" : ""}`}>
      <div ref={root}>
        {/* ---------- cover: the window, the date on its foot, the names ---------- */}
        <section className="t34-cover">
          <p className="t34-caps t34-rise">The wedding of</p>
          <Window photo={photos.cover} left={photos.flip2} right={photos.flip} num={`${d.day}.${d.month}`} className="t34-cover-win t34-rise" />
          <h1 className="t34-names t34-rise" style={{ fontSize: `${nameSize}px` }}>
            {data.groom}
            <i>và</i>
            {data.bride}
          </h1>
          <p className="t34-caps t34-hint">{photos.flip || photos.flip2 ? "Nghiêng máy · Cuộn xuống" : "Cuộn xuống"}</p>
        </section>

        {/* ---------- families, names, invitation ---------- */}
        <section className="t34-sec">
          <p className="t34-caps t34-accent" data-anim="up">
            Trân trọng báo tin lễ thành hôn
          </p>
          <div className="t34-fams" data-anim="up">
            <div>
              <b className="t34-caps">Nhà trai</b>
              {data.families.groom.map((p) => (
                <span key={p}>{p}</span>
              ))}
            </div>
            <i />
            <div>
              <b className="t34-caps">Nhà gái</b>
              {data.families.bride.map((p) => (
                <span key={p}>{p}</span>
              ))}
            </div>
          </div>
          <Rule />
          <div data-anim="up">
            <h2 className="t34-big">{data.groom}</h2>
            <p className="t34-caps">Chú rể</p>
          </div>
          <p className="t34-amp" data-anim="up">
            &amp;
          </p>
          <div data-anim="up">
            <h2 className="t34-big">{data.bride}</h2>
            <p className="t34-caps">Cô dâu</p>
          </div>
          <div className="t34-vellum t34-invite" data-anim="up">
            <img className="t34-seal" src={seal} alt="" />
            <p className="t34-caps">Trân trọng kính mời</p>
            <p className="t34-guest">{guest || "Quý khách"}</p>
            <p className="t34-lead">
              đến dự buổi tiệc chung vui
              <br />
              cùng gia đình chúng tôi
            </p>
          </div>
        </section>

        {/* ---------- date and venue: the time is the big number ---------- */}
        <section className="t34-sec">
          <p className="t34-caps t34-accent" data-anim="up">
            Tiệc cưới
          </p>
          <p className="t34-huge" data-anim="zoom">
            {d.time}
          </p>
          <div className="t34-dline" data-anim="up">
            <span>{d.weekday}</span>
            <i />
            <b>{d.day}</b>
            <i />
            <span>Tháng {Number(d.month)}</span>
          </div>
          <div className="t34-lead t34-small" data-anim="up">
            Năm {d.year}
            <LunarNote iso={data.weddingISO} className="t34-lunar" />
          </div>
          <Rule />
          <p className="t34-caps t34-accent" data-anim="up">
            Địa điểm
          </p>
          <h3 className="t34-venue" data-anim="up">
            {data.venueName}
          </h3>
          <p className="t34-lead t34-small t34-address" data-anim="up">
            {data.venueAddress}
          </p>
          <div className="t34-link" data-anim="up">
            <VenueActions data={data} />
          </div>
        </section>

        {/* ---------- programme (a row of small windows), countdown, the day ---------- */}
        <section className="t34-sec t34-when">
          <p className="t34-caps t34-accent" data-anim="up">
            Lịch trình
          </p>
          <div className="t34-prog">
            {data.timeline.map((s, i) => (
              <div key={`${s.time}-${i}`} data-anim="up">
                <div className="t34-win">
                  <div className="t34-hole">
                    <img src={PROG_ART[i % PROG_ART.length]} alt="" />
                  </div>
                  <span className="t34-num">{s.time}</span>
                </div>
                <p className="t34-prog-label">{s.label}</p>
              </div>
            ))}
          </div>
          <Rule />
          <p className="t34-caps t34-accent" data-anim="up">
            Còn
          </p>
          <div data-anim="up">
            <Countdown iso={data.weddingISO} />
          </div>
          <p className="t34-caps t34-roll-month" data-anim="up">
            Tháng {Number(d.month)} · {d.year}
          </p>
          <div data-anim="up">
            <DayRoll iso={data.weddingISO} weekday={d.weekday} />
          </div>
        </section>

        {/* ---------- album: a stack of prints, pushed aside one by one ---------- */}
        <section className="t34-sec t34-album-sec">
          <p className="t34-caps t34-accent" data-anim="up">
            Khoảnh khắc
          </p>
          <div data-anim="up">
            <Stack photos={data.album} />
          </div>
        </section>

        {/* ---------- RSVP ---------- */}
        <section className="t34-sec t34-rsvp">
          <div className="t34-vellum" data-anim="up">
            <img className="t34-seal" src={seal} alt="" />
            <RsvpForm data={data} title="Xác nhận tham dự" />
          </div>
        </section>

        {/* ---------- gift ---------- */}
        <section className="t34-sec t34-gift">
          <p className="t34-caps t34-accent" data-anim="up">
            Mừng cưới
          </p>
          <div data-anim="up">
            <GiftCard data={data} />
          </div>
        </section>

        {/* ---------- thanks: the window again, the word on its foot ---------- */}
        <footer className="t34-sec t34-thanks">
          <Bot src={olive} style={{ left: 30, top: 40, width: 120, transform: "rotate(-30deg)" }} />
          <div data-anim="zoom">
            <Window photo={photos.destiny} num="Cảm ơn" className="t34-thanks-win" />
          </div>
          <p className="t34-lead" data-anim="up">
            Sự hiện diện của bạn là
            <br />
            niềm vui lớn nhất của chúng tôi
          </p>
          <p className="t34-caps t34-sign" data-anim="up">
            {data.groom} · {data.bride}
          </p>
        </footer>
      </div>
    </Page>
  );
};

export default Template34;
