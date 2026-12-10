import { CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { Page } from "zmp-ui";

import "@/templates/_kit/kit.scss";
import "@/templates/t36/styles.scss";
import { PhotoSlot, WeddingData } from "@/core/types";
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
import { MARK_COUNT, startBoard } from "@/templates/t36/board";
import board from "@/static/t36/board.jpg";
import heart from "@/static/t36/heart.webp";
import daisy from "@/static/t36/daisy.webp";
import burst1 from "@/static/t36/burst-01.webp";
import burst2 from "@/static/t36/burst-02.webp";
import burst3 from "@/static/t36/burst-03.webp";
import burst4 from "@/static/t36/burst-04.webp";
import note from "@/static/t36/doodle-01.webp";
import inkHeart from "@/static/t36/doodle-02.webp";
import bears from "@/static/t36/doodle-04.webp";
import star from "@/static/t36/doodle-06.webp";
import rings from "@/static/t36/doodle-07.webp";
import envelope from "@/static/t36/doodle-08.webp";
import wish1 from "@/static/t36/wish-01.webp";
import wish2 from "@/static/t36/wish-02.webp";
import wish3 from "@/static/t36/wish-03.webp";
import wish4 from "@/static/t36/wish-04.webp";
import wish5 from "@/static/t36/wish-05.webp";
import wish7 from "@/static/t36/wish-07.webp";
import wish16 from "@/static/t36/wish-16.webp";
import wish13 from "@/static/t36/wish-13.webp";
import wish15 from "@/static/t36/wish-15.webp";

// Template 36: Bảng ký tên. A guestbook board: white board, guests' wishes and signatures in black ink, little ink
// doodles, a paper daisy. The couple's photos make a heart, in black and white, round the cover photo. One screen, no
// scrolling: a red ink heart at the bottom (or a swipe) turns the pages, and every photo glides from its spot on this
// page to its spot on the next (board.ts). Approved mockup: design/t36/mockup.html.

// the heart of photos: a 7x7 grid with the cover photo in the middle (3x3)
const HEART = [
  [0, 1], [0, 2], [0, 4], [0, 5],
  [1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6],
  [2, 0], [2, 1], [2, 5], [2, 6],
  [3, 0], [3, 1], [3, 5], [3, 6],
  [4, 1], [4, 5],
  [5, 2], [5, 3], [5, 4],
  [6, 3],
];
const CELLS = HEART.length; // the small photos; one more tile is the cover
const BIG = CELLS;
const ALBUM_PAGE = 6;

/** a place on a page where a photo lands (the photo itself flies over the pages) */
const Spot = ({ tile, w, h, rot = 0, className = "", style }: { tile: number; w?: number; h?: number; rot?: number; className?: string; style?: CSSProperties }) => (
  <div
    className={`t36-spot ${className}`}
    data-tile={tile}
    data-rot={rot}
    style={{ width: w, height: h, transform: rot ? `rotate(${rot}deg)` : undefined, ...style }}
  />
);

const HeartSpots = ({ className = "" }: { className?: string }) => (
  <div className={`t36-heartgrid ${className}`}>
    {HEART.map(([r, c], i) => (
      <div key={i} className="t36-spot" data-tile={i} style={{ left: `calc(${(c / 7) * 100}% + 2px)`, top: `calc(${(r / 7) * 100}% + 2px)`, width: "calc(100% / 7 - 4px)", height: "calc(100% / 7 - 4px)" }} />
    ))}
    <div className="t36-spot" data-tile={BIG} style={{ left: `calc(${(2 / 7) * 100}% + 2px)`, top: `calc(${(2 / 7) * 100}% + 2px)`, width: "calc(300% / 7 - 4px)", height: "calc(300% / 7 - 4px)" }} />
  </div>
);

const Names = ({ data, className = "" }: { data: WeddingData; className?: string }) => (
  <p className={`t36-names ${className}`}>
    {data.groom} <i>and</i> {data.bride}
  </p>
);

/** album rows of three: the first photo two wide; a row left short is filled by its last photo */
const albumSpans = (n: number) => {
  const spans: number[] = [];
  let used = 0;
  for (let k = 0; k < n; k++) {
    const s = k === 0 && n > 1 ? 2 : 1;
    spans.push(s);
    used += s;
  }
  // the last row: let its last photo take what is left of it
  const left = (3 - (used % 3)) % 3;
  if (left && n) spans[n - 1] += left;
  return spans;
};

const Template36 = ({ data }: { data: WeddingData }) => {
  const d = dateParts(data.weddingISO);
  const guest = useGuestName();
  const stage = useRef<HTMLDivElement>(null);
  const engine = useRef<ReturnType<typeof startBoard> | null>(null);
  const [giftOpen, setGiftOpen] = useState(false);

  // the photos that travel: the album first, then the other photos; the cover stays the big one in the middle
  const cover = data.photos.cover ?? data.album[0];
  const pool = useMemo(() => {
    const seen = new Set<string>([photoSrc(cover)]);
    const out: PhotoSlot[] = [];
    for (const p of [...data.album, ...Object.values(data.photos)]) {
      const s = photoSrc(p);
      if (!seen.has(s)) {
        seen.add(s);
        out.push(p);
      }
    }
    return out.length ? out : [cover];
  }, [data, cover]);
  const L = Math.min(pool.length, CELLS);
  const tilePhoto = (i: number) => (i === BIG ? cover : pool[i % pool.length]);
  // the k-th spot of a page: different photos on one page (as far as there are photos), shifted page to page
  const pick = (offset: number) => (k: number) => Math.min(CELLS - 1, ((offset + k) % L) + L * Math.floor(k / L));

  // the album over one or two pages (up to 12 photos; the rest still travel in the hearts)
  const albumPages: number[][] = [];
  const nAlbum = Math.min(pool.length, ALBUM_PAGE * 2);
  for (let a = 0; a < nAlbum; a += ALBUM_PAGE) albumPages.push(Array.from({ length: Math.min(ALBUM_PAGE, nAlbum - a) }, (_, k) => a + k));

  const inv = pick(2);
  const day = pick(4);
  const cal = pick(6);
  const rsvp = pick(9);
  const gift = pick(1);

  useEffect(() => {
    if (!stage.current) return;
    engine.current = startBoard(stage.current);
    return () => engine.current?.destroy();
  }, [pool.length, albumPages.length]);
  useEffect(() => {
    engine.current?.refresh();
  }, [giftOpen]);

  return (
    <Page className="t36-root">
      <div className="t36-stage" ref={stage} style={{ backgroundImage: `url(${board})` }}>
        {/* ---------- cover: the guestbook board, the heart of photos ---------- */}
        <section className="t36-page t36-on">
          <img className="t36-ink" src={wish1} alt="" style={{ left: 10, top: 18, width: 116, transform: "rotate(-4deg)" }} />
          {/* top-right pieces sit a little lower on every page: Zalo's "••• ✕" button floats there */}
          <img className="t36-ink" src={wish5} alt="" style={{ right: 8, top: 60, width: 108, transform: "rotate(3deg)" }} />
          <img className="t36-ink" src={note} alt="" style={{ left: 20, top: 150, width: 30 }} />
          <img className="t36-ink" src={bears} alt="" style={{ right: 12, top: 160, width: 62 }} />
          <img className="t36-ink t36-opt" src={wish16} alt="" style={{ right: 4, bottom: 140, width: 104, transform: "rotate(4deg)" }} />
          <img className="t36-daisy t36-opt" src={daisy} alt="" style={{ left: -40, bottom: -34, width: 116, transform: "rotate(8deg)" }} />
          <div className="t36-pg t36-pg-cover">
            <p className="t36-caps t36-tall">Always and forever</p>
            <HeartSpots />
            <p className="t36-caps t36-sd">
              Save the date · {d.day}.{d.month}.{d.year}
            </p>
            <Names data={data} className="t36-names-cover" />
          </div>
        </section>

        {/* ---------- families, names, invitation ---------- */}
        <section className="t36-page">
          <img className="t36-ink" src={inkHeart} alt="" style={{ right: 28, top: 56, width: 32, transform: "rotate(10deg)" }} />
          <img className="t36-ink" src={wish2} alt="" style={{ left: 6, bottom: 26, width: 100, transform: "rotate(-5deg)" }} />
          <div className="t36-pg">
            <p className="t36-caps t36-mt16">Trân trọng báo tin lễ thành hôn</p>
            <div className="t36-fams">
              <div>
                <b>NHÀ TRAI</b>
                {data.families.groom.map((p) => (
                  <span key={p}>{p}</span>
                ))}
              </div>
              <i />
              <div>
                <b>NHÀ GÁI</b>
                {data.families.bride.map((p) => (
                  <span key={p}>{p}</span>
                ))}
              </div>
            </div>
            <div className="t36-row t36-mt26">
              <Spot tile={inv(0)} w={92} h={122} rot={-4} />
              <p className="t36-names t36-names-stack">
                {data.groom}
                <br />
                <i>and</i>
                <br />
                {data.bride}
              </p>
              <Spot tile={inv(1)} w={92} h={122} rot={4} />
            </div>
            <div className="t36-rule" />
            <p className="t36-caps">Trân trọng kính mời</p>
            <p className="t36-big t36-guest">{guest || "Quý khách"}</p>
            <p className="t36-p">
              đến dự buổi tiệc chung vui
              <br />
              cùng gia đình chúng tôi
            </p>
            <div className="t36-row t36-mt22">
              <Spot tile={inv(2)} w={66} h={66} />
              <Spot tile={inv(3)} w={66} h={66} />
              <Spot tile={inv(4)} w={66} h={66} />
            </div>
          </div>
        </section>

        {/* ---------- date and venue ---------- */}
        <section className="t36-page">
          <img className="t36-ink" src={wish13} alt="" style={{ right: 8, bottom: 30, width: 100, transform: "rotate(-4deg)" }} />
          <div className="t36-pg">
            <div className="t36-row t36-trio">
              <Spot tile={day(0)} w={96} h={120} rot={-3} />
              <Spot tile={BIG} w={96} h={120} style={{ marginTop: -24 }} />
              <Spot tile={day(1)} w={96} h={120} rot={3} />
            </div>
            <p className="t36-caps">Tiệc cưới · {d.time}</p>
            <p className="t36-big t36-date">
              {d.day} . {d.month} . {d.year}
            </p>
            <p className="t36-p t36-weekday">{d.weekday.toLowerCase().replace(/^./, (c) => c.toUpperCase())}</p>
            <LunarNote iso={data.weddingISO} className="t36-lunar" />
            <div className="t36-rule" />
            <p className="t36-caps">Địa điểm</p>
            <p className="t36-names t36-venue">{data.venueName}</p>
            <p className="t36-p t36-address">{data.venueAddress}</p>
            <VenueActions data={data} />
          </div>
        </section>

        {/* ---------- album ---------- */}
        {albumPages.map((ids, a) => {
          const spans = albumSpans(ids.length);
          return (
            <section className="t36-page" key={`album-${a}`}>
              <img className="t36-ink" src={star} alt="" style={{ left: 40, top: 26, width: 30 }} />
              <div className="t36-pg">
                <p className="t36-caps t36-mt8">Khoảnh khắc</p>
                <div className="t36-album">
                  {ids.map((tile, k) => (
                    <Spot key={tile} tile={tile} className={`t36-span${spans[k]} ${spans[k] === 3 ? "t36-full" : ""}`} />
                  ))}
                </div>
              </div>
            </section>
          );
        })}

        {/* ---------- countdown, calendar, programme ---------- */}
        <section className="t36-page">
          <div className="t36-pg">
            <div className="t36-row t36-spread">
              <Spot tile={cal(0)} w={74} h={74} rot={-5} />
              <img className="t36-rings" src={rings} alt="" />
              <Spot tile={cal(1)} w={74} h={74} rot={5} />
            </div>
            <p className="t36-caps t36-mt12">Còn</p>
            <Countdown iso={data.weddingISO} />
            <CalendarCard iso={data.weddingISO} />
            <div className="t36-prog">
              {data.timeline.map((s, i) => (
                <div key={`${s.time}-${i}`}>
                  <b>{s.time}</b>
                  {s.label}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- rsvp ---------- */}
        <section className="t36-page">
          <div className="t36-pg">
            <div className="t36-row t36-pair">
              <Spot tile={rsvp(0)} w={96} h={120} rot={-3} />
              <Spot tile={rsvp(1)} w={96} h={120} rot={3} />
            </div>
            <RsvpForm data={data} title="Xác nhận tham dự" />
          </div>
        </section>

        {/* ---------- gift ---------- */}
        <section className="t36-page">
          <img className="t36-ink" src={wish7} alt="" style={{ right: 8, top: 58, width: 104, transform: "rotate(4deg)" }} />
          <img className="t36-ink" src={wish4} alt="" style={{ right: 6, bottom: 30, width: 100, transform: "rotate(-4deg)" }} />
          <div className="t36-pg">
            {!giftOpen && (
              <div className="t36-row t36-fan">
                <Spot tile={gift(0)} w={104} h={132} rot={-8} style={{ marginRight: -12 }} />
                <Spot tile={gift(1)} w={110} h={140} style={{ marginTop: -20, zIndex: 1 }} />
                <Spot tile={gift(2)} w={104} h={132} rot={8} style={{ marginLeft: -12 }} />
              </div>
            )}
            <img className="t36-envelope" src={envelope} alt="" />
            <p className="t36-caps t36-mt12">Mừng cưới</p>
            {giftOpen ? (
              <GiftCard data={data} />
            ) : (
              <>
                <p className="t36-p t36-mt10">
                  Sự hiện diện của quý khách
                  <br />
                  là món quà quý nhất với chúng tôi
                </p>
                <button type="button" className="t36-link" onClick={() => setGiftOpen(true)}>
                  Xem thông tin
                </button>
              </>
            )}
          </div>
        </section>

        {/* ---------- thanks: the heart again ---------- */}
        <section className="t36-page">
          <img className="t36-ink" src={wish3} alt="" style={{ left: 8, top: 18, width: 108, transform: "rotate(-5deg)" }} />
          <img className="t36-ink" src={wish15} alt="" style={{ right: 6, top: 60, width: 100, transform: "rotate(4deg)" }} />
          <img className="t36-daisy" src={daisy} alt="" style={{ right: -34, bottom: -64, width: 96, transform: "rotate(-14deg) scaleX(-1)" }} />
          <div className="t36-pg t36-pg-end">
            <HeartSpots className="t36-heartgrid-end" />
            <p className="t36-script t36-thanks">Cảm ơn</p>
            <p className="t36-p">vì đã ghé thăm và để lại lời chúc</p>
            <Names data={data} className="t36-names-end" />
          </div>
        </section>

        {/* ---------- the travelling photos ---------- */}
        <div className="t36-tiles" aria-hidden="true">
          {Array.from({ length: CELLS + 1 }, (_, i) => (
            <div key={i} className="t36-tile">
              <img src={photoSrc(tilePhoto(i))} alt="" draggable={false} />
            </div>
          ))}
        </div>

        <button type="button" className="t36-back">
          ‹ quay lại
        </button>
        <div className="t36-dock">
          <div className="t36-burst" aria-hidden="true">
            {Array.from({ length: MARK_COUNT }, (_, k) => (
              <img key={k} className="t36-mark" src={k < 9 ? (k % 2 ? burst2 : burst1) : k === 9 ? burst3 : burst4} alt="" style={{ width: k < 9 ? 7 : k === 9 ? 15 : 10 }} />
            ))}
          </div>
          <button type="button" className="t36-heart" aria-label="Sang trang" data-pager-next="">
            <i className="t36-beat">
              <span className="t36-empty" style={{ backgroundImage: `url(${heart})` }} />
              <span className="t36-fill" style={{ backgroundImage: `url(${heart})` }} />
            </i>
          </button>
          <p className="t36-hint" />
        </div>
      </div>
    </Page>
  );
};

export default Template36;
