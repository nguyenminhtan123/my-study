import { useState } from "react";
import { Page } from "zmp-ui";

import "@/templates/_kit/kit.scss";
import "@/templates/t35/styles.scss";
import { PhotoSlot, WeddingData } from "@/core/types";
import { Reveal } from "@/templates/_kit/anim";
import { dateParts } from "@/templates/_kit/date";
import {
  CalendarCard,
  Countdown,
  GiftCard,
  LunarNote,
  RsvpForm,
  VenueActions,
  photoSrc,
  useGuestName,
} from "@/templates/_kit/sections";
import paper from "@/static/t35/paper.jpg";
import heart from "@/static/t35/heart.webp";
import divider from "@/static/t35/divider.webp";
import gift from "@/static/t35/gift.webp";
import hearts from "@/static/t35/hearts.webp";
import frames from "@/static/t35/frames.webp";
import bouquet from "@/static/t35/bouquet.webp";
import rings from "@/static/t35/rings.webp";
import glasses from "@/static/t35/glasses.webp";

// Template 35: Dâu rể hồi bé. After the owner's reference card: crumpled ivory paper, a big wine-red title, a brown
// line under a subtitle, "Ngày & Giờ" in script, light round names either side of a watercolour heart sticker, and
// the couple drawn in watercolour holding up gold frames in front of their faces, their childhood photos in the frames. Retro accents: a
// film camera's orange date in the photos' corners, a red rubber stamp, kraft tape on the album.
// Approved mockup: design/t35/mockup.html.

/** the red rubber stamp: "NGÀY ẤY · BÂY GIỜ" round the edge, the wedding date in the middle, unevenly inked */
const Stamp = ({ d, className }: { d: ReturnType<typeof dateParts>; className: string }) => (
  <svg className={`t35-stamp ${className}`} viewBox="0 0 120 120" aria-hidden="true">
    <path id="t35-ring" d="M60 60 m-41 0 a41 41 0 1 1 82 0 a41 41 0 1 1 -82 0" fill="none" />
    <g filter="url(#t35-inked)">
      <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="3.5" />
      <circle cx="60" cy="60" r="30" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <text fontSize="11.5" letterSpacing="2.2">
        <textPath href="#t35-ring">NGÀY ẤY · BÂY GIỜ · NGÀY ẤY · BÂY GIỜ ·</textPath>
      </text>
      <text x="60" y="58" textAnchor="middle" fontSize="15">
        {d.day}·{d.month}
      </text>
      <text x="60" y="74" textAnchor="middle" fontSize="12">
        {d.year}
      </text>
    </g>
  </svg>
);

/** the filter that makes the stamp look inked by hand (one per page) */
const InkFilter = () => (
  <svg width="0" height="0" className="t35-defs" aria-hidden="true">
    <filter id="t35-inked" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n" />
      <feComponentTransfer in="n" result="holes">
        <feFuncA type="discrete" tableValues="1 1 1 0 1 1 0 1" />
      </feComponentTransfer>
      <feComposite in="SourceGraphic" in2="holes" operator="in" result="spotty" />
      <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="9" result="w" />
      <feDisplacementMap in="spotty" in2="w" scale="3" />
    </filter>
  </svg>
);

/** a photo printed with a white edge and stuck on the page, tilted, with the film date in its corner */
const Print = ({
  photo,
  date,
  tilt,
  tape,
  className = "",
}: {
  photo: PhotoSlot;
  date: string;
  tilt: number;
  tape?: "l" | "r";
  className?: string;
}) => (
  <div className={`t35-print ${className}`} style={{ transform: `rotate(${tilt}deg)` }}>
    <img src={photoSrc(photo)} alt={photo.label} />
    <span className="t35-fdate">{date}</span>
    {tape && <i className={`t35-tape t35-tape-${tape}`} />}
  </div>
);

// the two windows in frames.webp (percent of the picture), a hair larger so no paper shows round the photos
const HOLES = [
  { left: 16.74, top: 5.4, width: 23.53, height: 28.6 },
  { left: 63.8, top: 11.7, width: 23.17, height: 25.1 },
];

/** the drawn groom and bride holding up gold frames, their childhood photos inside */
const Frames = ({ kids, className = "" }: { kids: PhotoSlot[]; className?: string }) => (
  <div className={`t35-frames ${className}`}>
    {kids.map((p, i) => (
      <div
        key={p.key}
        className="t35-hole"
        style={{
          left: `${HOLES[i].left}%`,
          top: `${HOLES[i].top}%`,
          width: `${HOLES[i].width}%`,
          height: `${HOLES[i].height}%`,
        }}
      >
        <img src={photoSrc(p)} alt={p.label} />
      </div>
    ))}
    <img className="t35-frames-art" src={frames} alt="" />
  </div>
);

// a watercolour for each step of the day, picked by its name (the welcome, the ceremony, the party), else in turn
const stepArt = (label: string, i: number) => {
  const l = label.toLowerCase();
  if (/đón|welcome|check/.test(l)) return bouquet;
  if (/lễ|thành hôn|vu quy|nghi thức|ceremony/.test(l)) return rings;
  if (/tiệc|khai|party|dinner/.test(l)) return glasses;
  return [bouquet, rings, glasses][i % 3];
};

/** the day's steps down a dashed line, the watercolours and the times on alternate sides */
const Schedule = ({ steps }: { steps: WeddingData["timeline"] }) => (
  <div className="t35-sched">
    {steps.map((s, i) => (
      <Reveal key={`${s.time}-${i}`} variant={i % 2 ? "right" : "left"} className={`t35-step ${i % 2 ? "t35-step-r" : ""}`}>
        <img className="t35-step-art" src={stepArt(s.label, i)} alt="" />
        <img className="t35-step-dot" src={heart} alt="" />
        <div className="t35-step-txt">
          <b>{s.time}</b>
          <span>{s.label}</span>
        </div>
      </Reveal>
    ))}
  </div>
);

const Divider = () => <img className="t35-divider" src={divider} alt="" />;

const Template35 = ({ data }: { data: WeddingData }) => {
  const d = dateParts(data.weddingISO);
  const guest = useGuestName();
  const { photos } = data;
  // their childhood photos (a card made before these slots existed falls back to its cover)
  const kids = [photos.groom ?? photos.cover, photos.bride ?? photos.cover];
  const [intro, setIntro] = useState<"closed" | "opening" | "gone">("closed");
  // the film date: the wedding day; on the childhood photo, the same day of a year long ago
  const yy = d.year.slice(2);
  const filmNow = `'${yy} ${Number(d.month)} ${d.day}`;
  const filmThen = `'${String((Number(d.year) - 26) % 100).padStart(2, "0")} ${Number(d.month)} ${d.day}`;

  const open = () => {
    if (intro !== "closed") return;
    setIntro("opening");
    window.setTimeout(() => setIntro("gone"), 1500);
  };

  return (
    <Page className={`t35-root ${intro === "closed" ? "" : "t35-open"}`} style={{ backgroundImage: `url(${paper})` }}>
      <InkFilter />

      {/* ---------- intro: a crumpled sheet; a tap smooths it out ---------- */}
      {intro !== "gone" && (
        <div
          className={`t35-intro ${intro === "opening" ? "t35-intro-opening" : ""}`}
          style={{ backgroundImage: `url(${paper})` }}
          onClick={open}
        >
          <p className="t35-caps">Thiệp mời cưới</p>
          <p className="t35-intro-names">
            {data.groom}
            <i>&amp;</i>
            {data.bride}
          </p>
          <img className="t35-intro-heart" src={heart} alt="" />
          <p className="t35-caps t35-intro-hint">Chạm để mở thiệp</p>
        </div>
      )}

      {/* ---------- first screen, as the reference card ---------- */}
      <section className="t35-cover">
        <h1 className="t35-title">Đám Cưới</h1>
        <p className="t35-sub">Cùng chung vui với chúng mình</p>
        <i className="t35-bar" />
        <p className="t35-script">Ngày &amp; Giờ</p>
        <p className="t35-type">
          {d.day}.{d.month}.{d.year}
          <br />
          {d.weekday} · {d.time}
        </p>
        <div className="t35-names">
          <span>{data.groom}</span>
          <img src={heart} alt="" />
          <span>{data.bride}</span>
        </div>
        <Stamp d={d} className="t35-stamp-cover" />
        <Frames kids={kids} />
      </section>

      {/* ---------- families, names, invitation ---------- */}
      <section className="t35-sec">
        <Reveal>
          <p className="t35-caps">Trân trọng báo tin lễ thành hôn</p>
          <div className="t35-fams">
            <div>
              <b className="t35-caps">Nhà trai</b>
              {data.families.groom.map((p) => (
                <span key={p}>{p}</span>
              ))}
            </div>
            <div>
              <b className="t35-caps">Nhà gái</b>
              {data.families.bride.map((p) => (
                <span key={p}>{p}</span>
              ))}
            </div>
          </div>
        </Reveal>
        <Divider />
        <Reveal>
          <h2 className="t35-big">{data.groom}</h2>
          <p className="t35-caps">Chú rể</p>
          <img className="t35-heart-sm" src={heart} alt="" />
          <h2 className="t35-big">{data.bride}</h2>
          <p className="t35-caps">Cô dâu</p>
        </Reveal>
        <Divider />
        <Reveal>
          <p className="t35-caps">Trân trọng kính mời</p>
          <p className="t35-guest">{guest || "Quý khách"}</p>
          <p className="t35-type">
            tới dự buổi tiệc chung vui
            <br />
            cùng gia đình chúng mình
          </p>
        </Reveal>
      </section>

      {/* ---------- date and venue ---------- */}
      <section className="t35-sec t35-venue-sec">
        <Reveal>
          <p className="t35-script">Ngày &amp; Giờ</p>
          <p className="t35-type">Tiệc cưới lúc {d.time}</p>
          <div className="t35-dline">
            <span>{d.weekday}</span>
            <b>{d.day}</b>
            <span>Tháng {Number(d.month)}</span>
          </div>
          <div className="t35-type">
            Năm {d.year}
            <LunarNote iso={data.weddingISO} className="t35-lunar" />
          </div>
        </Reveal>
        <Divider />
        <Reveal>
          <p className="t35-script">Địa điểm</p>
          <h3 className="t35-venue">{data.venueName}</h3>
          <p className="t35-type t35-address">{data.venueAddress}</p>
          <div className="t35-link">
            <VenueActions data={data} />
          </div>
        </Reveal>
        <img className="t35-side t35-side-r" src={heart} alt="" />
        <img className="t35-side t35-side-l" src={heart} alt="" />
      </section>

      {/* ---------- then and now; the album (two sections, one screen each, so the video stops on each) ---------- */}
      <section className="t35-sec t35-then-sec">
        <Reveal>
          <p className="t35-script">Ngày ấy · Bây giờ</p>
        </Reveal>
        <div className="t35-then">
          <Reveal variant="left" className="t35-then-g">
            <Print photo={kids[0]} date={filmThen} tilt={-6} tape="l" />
          </Reveal>
          <Reveal variant="right" className="t35-then-b">
            <Print photo={kids[1]} date={filmThen} tilt={5} tape="r" />
          </Reveal>
          <img className="t35-then-heart" src={heart} alt="" />
          <Reveal variant="up" className="t35-then-now">
            <Print photo={photos.destiny} date={filmNow} tilt={-2} />
          </Reveal>
        </div>
      </section>
      <section className="t35-sec t35-album-sec">
        <Reveal>
          <p className="t35-type t35-quote">
            “Từ hai đứa trẻ ngày ấy
            <br />
            tới ngày về chung một nhà”
          </p>
        </Reveal>
        <div className="t35-album">
          {data.album.map((p, i) => (
            <Reveal key={p.key} variant={i % 2 ? "right" : "left"} className={i % 2 ? "t35-low" : ""}>
              <Print photo={p} date={filmNow} tilt={i % 2 ? 3 : -3} tape={i % 2 ? "r" : "l"} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- calendar, countdown, programme ---------- */}
      <section className="t35-sec t35-when">
        <Reveal>
          <p className="t35-script">
            Tháng {Number(d.month)} · {d.year}
          </p>
          <CalendarCard iso={data.weddingISO} />
        </Reveal>
        <Stamp d={d} className="t35-stamp-cal" />
        <Reveal>
          <p className="t35-caps t35-left">Còn</p>
          <Countdown iso={data.weddingISO} />
        </Reveal>
      </section>
      <section className="t35-sec t35-sched-sec">
        <Divider />
        <Reveal>
          <p className="t35-script">Lịch trình</p>
        </Reveal>
        <Schedule steps={data.timeline} />
      </section>

      {/* ---------- RSVP and gift ---------- */}
      <section className="t35-sec t35-rsvp">
        <Reveal>
          <RsvpForm data={data} title="Xác nhận tham dự" />
        </Reveal>
      </section>
      <section className="t35-sec t35-gift">
        <Divider />
        <Reveal>
          <p className="t35-script">Mừng cưới</p>
          <img className="t35-gift-art" src={gift} alt="" />
          <GiftCard data={data} />
        </Reveal>
      </section>

      {/* ---------- thanks ---------- */}
      <footer className="t35-sec t35-thanks">
        <Reveal variant="zoom">
          <img className="t35-hearts" src={hearts} alt="" />
          <h2 className="t35-title t35-thanks-title">Cảm ơn</h2>
          <p className="t35-type">
            vì đã là một phần trong câu chuyện
            <br />
            của hai đứa trẻ ngày ấy
          </p>
          <div className="t35-names t35-names-sm">
            <span>{data.groom}</span>
            <img src={heart} alt="" />
            <span>{data.bride}</span>
          </div>
        </Reveal>
        <Reveal variant="up" className="t35-end">
          <Print photo={photos.thanks ?? photos.destiny} date={filmThen} tilt={-3} tape="r" className="t35-instax" />
        </Reveal>
      </footer>
    </Page>
  );
};

export default Template35;
