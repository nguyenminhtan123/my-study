import { CSSProperties, useEffect, useRef } from "react";
import { Page } from "zmp-ui";

import "@/templates/_kit/kit.scss";
import "@/templates/t34/styles.scss";
import { PhotoSlot, WeddingData } from "@/core/types";
import { dateParts } from "@/templates/_kit/date";
import {
  CalendarCard,
  Countdown,
  GiftCard,
  LunarNote,
  RsvpForm,
  VenueActions,
  photoShape,
  photoSrc,
  useGuestName,
} from "@/templates/_kit/sections";
import demoCover from "@/static/t34/demo/cover.webp";
import layerCouple from "@/static/t34/demo/couple.webp";
import layerFar from "@/static/t34/demo/far.webp";
import layerFront from "@/static/t34/demo/front.webp";
import layerMid from "@/static/t34/demo/mid.webp";
import { SpatialLayer, SpatialPhoto } from "@/templates/_kit/spatial";

// Template 34: Ô cửa vòm. Plain ivory paper; every photo is seen through an arch cut in it, with big numbers in
// the paper's own colour standing on the foot of the arch (the date on the cover, 01 02 03 in the album, "Cảm ơn"
// at the end). On the cover the paper stays still and the photo slides behind the window as the phone tilts.
// Approved mockup: design/t34/mockup.html.

// iPhone: the waiting screen stops at "Mở thiệp" (--k-tap), and that tap asks for the phone's tilt
const IOS =
  typeof navigator !== "undefined" &&
  (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

// The demo cover is split into depth layers (garden far and near, the couple, flowers in front); a couple's own
// photo is one layer. Behind the window everything moves against the tilt, the far garden most; the flowers in
// front move with it.
const coverLayers = (photo: PhotoSlot): SpatialLayer[] =>
  photoSrc(photo) === demoCover
    ? [
        { src: layerFar, depth: -40 },
        { src: layerMid, depth: -26 },
        { src: layerCouple, depth: -10 },
        { src: layerFront, depth: 14 },
      ]
    : [{ src: photoSrc(photo), depth: -34 }];

/** A photo seen through an arch cut in the paper; `num` stands on its foot in the paper's colour. */
const Window = ({
  photo,
  num,
  tilt = false,
  className = "",
  style,
}: {
  photo: PhotoSlot;
  num?: string;
  tilt?: boolean;
  className?: string;
  style?: CSSProperties;
}) => (
  <div className={`t34-win ${className}`} style={style}>
    <div className="t34-hole">
      {tilt ? (
        // the photo lies behind the paper: it moves against the tilt, and the cut's inner wall shows on the side
        // the guest looks from (the shadow follows --tilt-x / --tilt-y)
        <SpatialPhoto layers={coverLayers(photo)} maxTilt={12} style={{ width: "100%", height: "100%" }}>
          <i className="t34-wall" />
        </SpatialPhoto>
      ) : (
        <img src={photoSrc(photo)} alt={photo.label} />
      )}
    </div>
    {num && <span className="t34-num">{num}</span>}
  </div>
);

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

  // album: a landscape photo takes a full row; portraits go two by two, the second one a little lower
  let side = 0;
  const album = data.album.map((p, i) => {
    const land = photoShape(p) === "k-land";
    side = land ? 0 : side + 1;
    return { p, land, low: !land && side % 2 === 0, num: String(i + 1).padStart(2, "0") };
  });

  // long names get a little smaller so each stays on one line
  const longest = Math.max(data.groom.length, data.bride.length);
  const nameSize = longest > 14 ? 24 : longest > 11 ? 27 : 30;

  return (
    <Page className={`t34-root ${IOS ? "t34-ios" : ""}`}>
      <div ref={root}>
        {/* ---------- cover: the window, the date on its foot, the names ---------- */}
        <section className="t34-cover">
          <p className="t34-caps t34-rise">The wedding of</p>
          <Window photo={photos.cover} num={`${d.day}.${d.month}`} tilt className="t34-cover-win t34-rise" />
          <h1 className="t34-names t34-rise" style={{ fontSize: `${nameSize}px` }}>
            {data.groom}
            <i>và</i>
            {data.bride}
          </h1>
          <p className="t34-caps t34-hint">Cuộn xuống</p>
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
          <Rule />
          <div data-anim="up">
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

        {/* ---------- album: every photo a window, numbered ---------- */}
        <section className="t34-sec t34-album-sec">
          <p className="t34-caps t34-accent" data-anim="up">
            Khoảnh khắc
          </p>
          <div className="t34-album">
            {album.map(({ p, land, low, num }) => (
              <div key={p.key} className={land ? "t34-wide" : `t34-tall ${low ? "t34-low" : ""}`} data-anim="up">
                <Window photo={p} num={num} />
              </div>
            ))}
          </div>
        </section>

        {/* ---------- countdown, calendar, programme ---------- */}
        <section className="t34-sec t34-when">
          <p className="t34-caps t34-accent" data-anim="up">
            Còn
          </p>
          <div data-anim="up">
            <Countdown iso={data.weddingISO} />
          </div>
          <Rule />
          <p className="t34-caps" data-anim="up">
            Tháng {Number(d.month)} · {d.year}
          </p>
          <div data-anim="up">
            <CalendarCard iso={data.weddingISO} />
          </div>
          <div className="t34-prog">
            {data.timeline.map((s) => (
              <div key={s.time} data-anim="up">
                <b>{s.time}</b>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ---------- RSVP ---------- */}
        <section className="t34-sec t34-rsvp">
          <div data-anim="up">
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
