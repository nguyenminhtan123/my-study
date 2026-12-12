import { useState } from "react";
import { Page } from "zmp-ui";

import "@/templates/_kit/kit.scss";
import "@/templates/t38/styles.scss";
import { PhotoSlot, WeddingData } from "@/core/types";
import cake from "@/static/t38/cake.webp";
import camera from "@/static/t38/camera.webp";
import car from "@/static/t38/car.webp";
import cheers from "@/static/t38/cheers.webp";
import corner from "@/static/t38/corner.webp";
import coupleSketch from "@/static/t38/couple-sketch.webp";
import couple from "@/static/t38/couple.webp";
import faceBride from "@/static/t38/face-bride.webp";
import faceGroom from "@/static/t38/face-groom.webp";
import garland from "@/static/t38/garland.webp";
import gift from "@/static/t38/gift.webp";
import letter from "@/static/t38/letter.webp";
import meadow from "@/static/t38/meadow.jpg";
import rings from "@/static/t38/rings.webp";
import { Reveal } from "@/templates/_kit/anim";
import { dateParts } from "@/templates/_kit/date";
import {
  CalendarCard,
  Countdown,
  GiftCard,
  GuestName,
  LunarNote,
  RsvpForm,
  VenueActions,
  photoSrc,
} from "@/templates/_kit/sections";

// Template 38: Tranh vẽ tay màu nước. A hand-drawn picture-book card in the style the owner sent (12/12): a cartoon
// couple under a rose arch, watercolour flowers and vines round every page, a string of lights, the day drawn as a
// winding path with little icons, a painted meadow to say thank you. The opening: the picture is only a pencil sketch;
// a tap lets the watercolour bleed in from the middle and colour the whole scene, then the lights come on.
// Art made with FLUX.2 [klein] on Cloudflare Workers AI (docs/CREDITS.md).

// "LỄ THÀNH HÔN" -> "Lễ thành hôn"
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

// an icon for each step of the day, by what the step is called; otherwise in turn
const ICONS: [RegExp, string][] = [
  [/đón|chụp|ảnh/i, camera],
  [/bánh/i, cake],
  [/tiệc|khai|nâng ly|chúc/i, cheers],
  [/lễ|thành hôn|vu quy|tân hôn/i, rings],
  [/tiễn|rước|xe/i, car],
];
const iconFor = (label: string, i: number) =>
  ICONS.find(([re]) => re.test(label))?.[1] ?? [camera, rings, cheers, cake, car][i % 5];

// the bulbs on the arch in the picture (as a share of its width and height), glowing once it is coloured
const GLOWS = [
  [25.7, 27.6],
  [30.1, 22.2],
  [39.6, 17.7],
  [50.4, 16.1],
  [61.8, 18.2],
  [71.5, 22.2],
  [76.1, 27.9],
];

// the wire of the string of lights: two loops, each a quadratic curve (same numbers as the SVG path below)
const wireY = (x: number) => {
  const left = x < 0.5;
  const t = left ? x * 2 : x * 2 - 1;
  const [a, b] = left ? [6, 14] : [14, 6];
  return (1 - t) ** 2 * a + 2 * (1 - t) * t * 58 + t ** 2 * b;
};

/** A string of lights hanging in two loops across the top of a page. */
const Lights = ({ n = 12 }: { n?: number }) => (
  <div className="t38-lights" aria-hidden="true">
    <svg viewBox="0 0 400 60" preserveAspectRatio="none">
      <path d="M0 6 Q100 58 200 14 Q300 58 400 6" />
    </svg>
    {Array.from({ length: n }, (_, i) => {
      const x = (i + 0.5) / n;
      return <i key={i} style={{ left: `${x * 100}%`, top: `${(wireY(x) / 60) * 100}%`, ["--i" as string]: i }} />;
    })}
  </div>
);

/** Flowering vines climbing both sides of a page (the vine drawing repeated, see .t38-vine). */
const Vines = () => (
  <>
    <i className="t38-vine t38-vine-l" aria-hidden="true" />
    <i className="t38-vine t38-vine-r" aria-hidden="true" />
  </>
);

const Title = ({ children }: { children: string }) => (
  <Reveal>
    <img className="t38-art t38-garland" src={garland} alt="" />
    <h2 className="t38-title">{children}</h2>
  </Reveal>
);

const Polaroid = ({ photo, i }: { photo: PhotoSlot; i: number }) => (
  <Reveal variant="fade" delay={(i % 2) * 160} className={`t38-pol t38-pol-${i % 4}`}>
    <div className="t38-pol-in">
      <i className="t38-tape" />
      <img src={photoSrc(photo)} alt={photo.label} />
    </div>
  </Reveal>
);

const Template38 = ({ data }: { data: WeddingData }) => {
  const d = dateParts(data.weddingISO);
  const [paint, setPaint] = useState<"sketch" | "painting" | "done">("sketch");
  const [giftOpen, setGiftOpen] = useState(false);

  const colour = () => {
    if (paint !== "sketch") return;
    setPaint("painting");
    window.setTimeout(() => setPaint("done"), 4200);
  };

  return (
    <Page className={`t38-root t38-${paint}`}>
      {/* ---------- opening: a tap anywhere colours the sketch ---------- */}
      {paint !== "done" && (
        <div className="t38-intro" onClick={colour}>
          <div className="t38-hint">
            <span className="t38-brush" aria-hidden="true">
              <i />
            </span>
            Chạm để tô màu bức tranh
          </div>
        </div>
      )}

      {/* ---------- cover: the couple under the rose arch ---------- */}
      <section className="t38-cover">
        <Lights />
        <p className="t38-kicker">Thiệp mời cưới</p>
        <h1 className="t38-names">
          <span>{data.groom}</span>
          <i className="t38-heart" />
          <span>{data.bride}</span>
        </h1>
        <div className="t38-scene">
          <img className="t38-art t38-sketch" src={coupleSketch} alt="" />
          <img className="t38-art t38-colour" src={couple} alt="" />
          {GLOWS.map(([x, y], i) => (
            <i key={x} className="t38-glow" style={{ left: `${x}%`, top: `${y}%`, ["--i" as string]: i }} />
          ))}
        </div>
        <p className="t38-cover-date">
          {d.day} · {d.month} · {d.year}
        </p>
      </section>

      {/* ---------- invitation: two little portraits, the families, the guest ---------- */}
      <section className="t38-sec t38-invite">
        <Vines />
        <Title>Thiệp mời</Title>
        <Reveal variant="zoom">
          <div className="t38-pair">
            <figure>
              <img className="t38-face" src={faceGroom} alt="" />
              <figcaption>
                <small>Chú rể</small>
                {data.groom}
              </figcaption>
            </figure>
            <i className="t38-heart t38-beat" />
            <figure>
              <img className="t38-face" src={faceBride} alt="" />
              <figcaption>
                <small>Cô dâu</small>
                {data.bride}
              </figcaption>
            </figure>
          </div>
        </Reveal>
        <div className="t38-fams">
          <Reveal variant="left">
            <div className="t38-fam">
              <b>Nhà trai</b>
              {data.families.groom.map((p) => (
                <span key={p}>{p}</span>
              ))}
            </div>
          </Reveal>
          <Reveal variant="right">
            <div className="t38-fam">
              <b>Nhà gái</b>
              {data.families.bride.map((p) => (
                <span key={p}>{p}</span>
              ))}
            </div>
          </Reveal>
        </div>
        <Reveal>
          <p className="t38-lead">Thân mời</p>
          <GuestName className="t38-guest" />
          <p className="t38-lead">
            đến chung vui trong ngày cưới
            <br />
            và lưu giữ niềm vui này cùng chúng mình
          </p>
        </Reveal>
        <img className="t38-art t38-corner" src={corner} alt="" />
      </section>

      {/* ---------- when and where ---------- */}
      <section className="t38-sec t38-when">
        <Vines />
        <Reveal variant="zoom">
          <div className="t38-day">
            <span>{sentence(d.weekday)}</span>
            <b>{d.day}</b>
            <span>
              Tháng {Number(d.month)} · {d.year}
            </span>
          </div>
          <p className="t38-at">Vào lúc {d.time.replace(":", " giờ ")}</p>
          <LunarNote iso={data.weddingISO} className="t38-lunar" />
        </Reveal>
        <Reveal>
          <div className="t38-place">
            <i className="t38-pin" />
            <h3>{data.venueName}</h3>
            <p className="t38-addr">{data.venueAddress}</p>
          </div>
          <div className="t38-actions">
            <VenueActions data={data} />
          </div>
        </Reveal>
      </section>

      {/* ---------- the day as a winding path ---------- */}
      <section className="t38-sec t38-plan">
        <Vines />
        <Title>Lịch trình</Title>
        <Reveal variant="fade" className="t38-path">
          <svg viewBox="0 0 40 400" preserveAspectRatio="none" aria-hidden="true">
            <path d="M20 0 C2 50 38 75 20 125 S2 200 20 250 S38 325 20 400" pathLength="1" />
          </svg>
          {data.timeline.map((s, i) => (
            <div key={s.time} className={`t38-step ${i % 2 ? "t38-step-r" : ""}`} style={{ ["--i" as string]: i }}>
              <img className="t38-art t38-ico" src={iconFor(s.label, i)} alt="" />
              <div className="t38-step-text">
                <b>{s.time}</b>
                <span>{sentence(s.label)}</span>
              </div>
            </div>
          ))}
        </Reveal>
        <Reveal>
          <p className="t38-note">Có bất ngờ đến phút cuối, đừng về sớm nhé!</p>
        </Reveal>
      </section>

      {/* ---------- album: polaroids taped to the page, coloured in as they come into view ---------- */}
      <section className="t38-sec t38-album">
        <Title>Kỷ niệm</Title>
        <div className="t38-pols">
          {[data.photos.cover, ...data.album].map((p, i) => (
            <Polaroid key={p.key} photo={p} i={i} />
          ))}
        </div>
      </section>

      {/* ---------- calendar and countdown ---------- */}
      <section className="t38-sec t38-cal">
        <Vines />
        <Reveal variant="zoom">
          <p className="t38-title t38-month">Tháng {Number(d.month)}</p>
          <CalendarCard iso={data.weddingISO} />
        </Reveal>
        <Reveal>
          <p className="t38-lead">Cùng đếm ngược nhé</p>
          <Countdown iso={data.weddingISO} />
        </Reveal>
      </section>

      {/* ---------- RSVP and gift ---------- */}
      <section className="t38-sec t38-rsvp">
        <Reveal>
          <img className="t38-art t38-letter" src={letter} alt="" />
          <RsvpForm data={data} title="Xác nhận tham dự" />
        </Reveal>
        <Reveal>
          <button type="button" className="t38-giftbtn" onClick={() => setGiftOpen((v) => !v)}>
            <img className="t38-art" src={gift} alt="" />
            <span>{giftOpen ? "Thu gọn" : "Gửi quà mừng cưới"}</span>
          </button>
        </Reveal>
        {giftOpen && (
          <div className="t38-gift">
            <GiftCard data={data} />
          </div>
        )}
      </section>

      {/* ---------- thanks: a painted meadow, the little car drives off ---------- */}
      <footer className="t38-thanks">
        <img className="t38-meadow" src={meadow} alt="" />
        <Reveal className="t38-thanks-text">
          <p className="t38-title">Cảm ơn bạn</p>
          <p className="t38-lead">
            Mỗi người có mặt hôm ấy
            <br />
            đều là người quan trọng nhất
            <br />
            chúng mình gặp trên đời
          </p>
          <p className="t38-sign">
            {data.groom} &amp; {data.bride}
          </p>
        </Reveal>
        <Reveal variant="fade" className="t38-drive">
          <img className="t38-art" src={car} alt="" />
        </Reveal>
      </footer>
    </Page>
  );
};

export default Template38;
