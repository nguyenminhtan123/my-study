import { useState } from "react";
import { Page } from "zmp-ui";

import "@/templates/_kit/kit.scss";
import "@/templates/t38/styles.scss";
import { PhotoSlot, WeddingData } from "@/core/types";
import bouquet from "@/static/t38/bouquet.webp";
import corner from "@/static/t38/corner.webp";
import petal from "@/static/t38/petal.webp";
import rose from "@/static/t38/rose.webp";
import seal from "@/static/t38/seal.webp";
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
  photoShape,
  photoSrc,
} from "@/templates/_kit/sections";

// Template 38: Phong thư sáp đỏ. Minimal luxury, after the best-selling cards on TikTok (EWEDLAB, Minh Anh, Khánh Hà):
// warm ivory paper with a lot of room, a real blush paper envelope closed with a burgundy wax seal, real garden roses,
// the names in a large calligraphy script, small spaced serif capitals, big wedding photos. Intro: the seal lifts,
// the flap opens and the card slides out of the envelope.

// "CHỦ NHẬT" -> "Chủ Nhật"
const titleCase = (s: string) =>
  s
    .toLowerCase()
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

const Photo = ({ photo, className = "" }: { photo: PhotoSlot; className?: string }) => (
  <img className={`t38-photo ${className}`} src={photoSrc(photo)} alt={photo.label} />
);

/** A thin rule with a small diamond in the middle. */
const Rule = () => (
  <div className="t38-rule" aria-hidden="true">
    <i />
  </div>
);

const Template38 = ({ data }: { data: WeddingData }) => {
  const d = dateParts(data.weddingISO);
  const [intro, setIntro] = useState<"closed" | "opening" | "gone">("closed");
  const [giftOpen, setGiftOpen] = useState(false);
  const { photos } = data;

  const open = () => {
    if (intro !== "closed") return;
    setIntro("opening");
    window.setTimeout(() => setIntro("gone"), 2300);
  };

  const dateRow = (
    <div className="t38-date">
      <span>{titleCase(d.weekday)}</span>
      <b>{d.day}</b>
      <span>
        Tháng {Number(d.month)}
        <br />
        {d.year}
      </span>
    </div>
  );

  // album: landscape photos across the page, portrait ones in pairs; an odd last portrait is cropped wide
  const portraits = data.album.filter((p) => photoShape(p) !== "k-land").length;
  let seen = 0;
  const albumClass = (p: PhotoSlot) => {
    if (photoShape(p) === "k-land") return "t38-wide";
    seen += 1;
    return portraits % 2 && seen === portraits ? "t38-wide t38-crop" : "";
  };

  return (
    <Page className={`t38-root ${intro === "closed" ? "" : "t38-open"}`}>
      {/* ---------- intro: the seal lifts, the flap opens, the card slides out ---------- */}
      {intro !== "gone" && (
        <div
          className={`t38-intro ${intro === "opening" ? "t38-intro-opening" : ""}`}
          onClick={open}
        >
          <div className="t38-intro-head">
            <p className="t38-caps">Thiệp mời cưới</p>
            <p className="t38-intro-names">
              {data.groom}
              <i>&amp;</i>
              {data.bride}
            </p>
            <p className="t38-caps t38-intro-day">
              {d.day} · {d.month} · {d.year}
            </p>
          </div>
          <div className="t38-scene">
            <img className="t38-art t38-scene-bouquet" src={bouquet} alt="" />
            <div className="t38-env">
              <div className="t38-env-back" />
              <div className="t38-env-card">
                <p className="t38-caps">Save the date</p>
                <p className="t38-env-names">
                  {data.groom} <i>&amp;</i> {data.bride}
                </p>
                <p className="t38-caps">
                  {d.day} . {d.month} . {d.year}
                </p>
              </div>
              <div className="t38-env-pocket">
                <i className="t38-pocket-l" />
                <i className="t38-pocket-r" />
                <i className="t38-pocket-b">
                  <b />
                </i>
              </div>
              <div className="t38-env-flap">
                <i className="t38-flap-out" />
                <i className="t38-flap-in" />
              </div>
              <img className="t38-art t38-env-seal" src={seal} alt="" />
            </div>
            <img className="t38-art t38-scene-rose" src={rose} alt="" />
            <img className="t38-art t38-scene-petal t38-petal-a" src={petal} alt="" />
            <img className="t38-art t38-scene-petal t38-petal-b" src={petal} alt="" />
            <img className="t38-art t38-scene-petal t38-petal-c" src={petal} alt="" />
          </div>
          <p className="t38-caps t38-intro-hint">Chạm vào dấu sáp để mở thiệp</p>
        </div>
      )}

      {/* ---------- first screen: a big wedding photo, the names, the date ---------- */}
      <section className="t38-cover">
        <div className="t38-hero">
          <Photo photo={photos.cover} />
        </div>
        <div className="t38-cover-text">
          <p className="t38-caps">Trân trọng báo tin lễ thành hôn</p>
          <h1 className="t38-names">
            <span>{data.groom}</span>
            <i>&amp;</i>
            <span>{data.bride}</span>
          </h1>
          {dateRow}
        </div>
        <img className="t38-art t38-cover-rose" src={rose} alt="" />
      </section>

      {/* ---------- families, names, invitation ---------- */}
      <section className="t38-sec t38-invite">
        <img className="t38-art t38-corner" src={corner} alt="" />
        <Reveal>
          <p className="t38-caps t38-pad">Trân trọng báo tin lễ thành hôn của con chúng tôi</p>
        </Reveal>
        <div className="t38-fams">
          <Reveal variant="left">
            <div className="t38-fam">
              <b className="t38-caps">Nhà trai</b>
              {data.families.groom.map((p) => (
                <span key={p}>{p}</span>
              ))}
            </div>
          </Reveal>
          <Reveal variant="right">
            <div className="t38-fam">
              <b className="t38-caps">Nhà gái</b>
              {data.families.bride.map((p) => (
                <span key={p}>{p}</span>
              ))}
            </div>
          </Reveal>
        </div>
        <Reveal>
          <div className="t38-couple">
            <h2 className="t38-script">{data.groom}</h2>
            <p className="t38-role">Chú rể</p>
            <i className="t38-amp">&amp;</i>
            <h2 className="t38-script">{data.bride}</h2>
            <p className="t38-role">Cô dâu</p>
          </div>
        </Reveal>
        <Rule />
        <Reveal>
          <p className="t38-caps">Trân trọng kính mời</p>
          <GuestName className="t38-guest" />
          <p className="t38-lead">
            tới dự bữa tiệc chung vui
            <br />
            cùng gia đình chúng tôi
          </p>
        </Reveal>
      </section>

      {/* ---------- date and venue ---------- */}
      <section className="t38-sec t38-when">
        <Reveal>
          <p className="t38-caps">Tiệc cưới diễn ra vào lúc</p>
          <p className="t38-time">{d.time.replace(":", " giờ ")}</p>
        </Reveal>
        <Reveal variant="zoom">
          {dateRow}
          <LunarNote iso={data.weddingISO} className="t38-lunar" />
        </Reveal>
        <Rule />
        <Reveal>
          <p className="t38-caps">Địa điểm</p>
          <h3 className="t38-venue">{data.venueName}</h3>
          <p className="t38-addr">{data.venueAddress}</p>
          <div className="t38-actions">
            <VenueActions data={data} />
          </div>
        </Reveal>
      </section>

      {/* ---------- album: big photos, a lot of room around them ---------- */}
      <section className="t38-sec t38-album">
        <Reveal>
          <p className="t38-caps">Khoảnh khắc</p>
          <h2 className="t38-script t38-title">Những ngày bên nhau</h2>
        </Reveal>
        <div className="t38-grid">
          {data.album.map((p, i) => (
            <Reveal key={p.key} variant="fade" delay={(i % 2) * 120} className={albumClass(p)}>
              <Photo photo={p} />
            </Reveal>
          ))}
        </div>
        <Reveal>
          <p className="t38-quote">
            “Cảm ơn vì đã đến,
            <br />
            và ở lại cả một đời”
          </p>
        </Reveal>
      </section>

      {/* ---------- calendar, countdown, programme ---------- */}
      <section className="t38-sec t38-cal">
        <Reveal variant="zoom">
          <p className="t38-script t38-month">Tháng {Number(d.month)}</p>
          <CalendarCard iso={data.weddingISO} />
        </Reveal>
        <Reveal>
          <p className="t38-caps">Cùng đếm ngược</p>
          <Countdown iso={data.weddingISO} />
        </Reveal>
        <Rule />
        <Reveal>
          <p className="t38-caps">Lịch trình</p>
          <div className="t38-steps">
            {data.timeline.map((s) => (
              <div key={s.time}>
                <b>{s.time}</b>
                <i />
                <span>{titleCase(s.label)}</span>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ---------- RSVP and gift ---------- */}
      <section className="t38-sec t38-rsvp">
        <Reveal>
          <RsvpForm data={data} title="Xác nhận tham dự" />
        </Reveal>
        <Reveal>
          <button type="button" className="t38-giftbtn" onClick={() => setGiftOpen((v) => !v)}>
            <img className="t38-art" src={seal} alt="" />
            <span>{giftOpen ? "Thu gọn" : "Gửi quà mừng cưới"}</span>
          </button>
        </Reveal>
        {giftOpen && (
          <div className="t38-gift">
            <GiftCard data={data} />
          </div>
        )}
      </section>

      {/* ---------- thanks ---------- */}
      <footer className="t38-thanks">
        <div className="t38-thanks-photo">
          <Photo photo={photos.destiny} />
        </div>
        <Reveal>
          <p className="t38-script t38-thanks-title">Trân trọng cảm ơn</p>
          <p className="t38-caps">
            {data.groom} · {data.bride}
          </p>
        </Reveal>
        <img className="t38-art t38-thanks-bouquet" src={bouquet} alt="" />
      </footer>
    </Page>
  );
};

export default Template38;
