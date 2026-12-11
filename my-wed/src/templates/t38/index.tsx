import { useState } from "react";
import { Page } from "zmp-ui";

import "@/templates/_kit/kit.scss";
import "@/templates/t38/styles.scss";
import { PhotoSlot, WeddingData } from "@/core/types";
import divider from "@/static/t38/divider.webp";
import envClosed from "@/static/t38/env-closed.webp";
import envOpen from "@/static/t38/env-open.webp";
import flySide from "@/static/t38/fly-side.webp";
import flyTop from "@/static/t38/fly-top.webp";
import postmark from "@/static/t38/postmark.webp";
import roses from "@/static/t38/roses.webp";
import sealBroken from "@/static/t38/seal-broken.webp";
import stamp from "@/static/t38/stamp.webp";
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

// Template 38: Thư tay bướm vàng. A hand-written wedding letter: one copperplate engraving kit hand-tinted with gold
// leaf and rose red (Magnific, P-Image Ideogram), every photo is a postage stamp, each part of the card is a letter
// sheet laid on the last one. Intro: the wax seal cracks, the envelope opens and gold butterflies fly out.

// "CHỦ NHẬT" -> "Chủ Nhật"
const titleCase = (s: string) =>
  s
    .toLowerCase()
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

/** A photo as a postage stamp: the photo under a scalloped engraved stamp frame (turned for a landscape photo). */
const Stamp = ({ photo, className = "" }: { photo: PhotoSlot; className?: string }) => (
  <div
    className={`t38-stamp ${photoShape(photo) === "k-land" ? "t38-stamp-land" : ""} ${className}`}
  >
    <img className="t38-stamp-photo" src={photoSrc(photo)} alt={photo.label} />
    <img className="t38-art t38-stamp-frame" src={stamp} alt="" />
  </div>
);

const Divider = () => (
  <Reveal variant="fade">
    <img className="t38-art t38-divider" src={divider} alt="" />
  </Reveal>
);

// the butterflies that fly out of the envelope: [image, class]
const FLIGHT: [string, string][] = [
  [flySide, "t38-fly-a"],
  [flyTop, "t38-fly-b"],
  [flySide, "t38-fly-c"],
  [flyTop, "t38-fly-d"],
];

const Template38 = ({ data }: { data: WeddingData }) => {
  const d = dateParts(data.weddingISO);
  const [intro, setIntro] = useState<"closed" | "opening" | "gone">("closed");
  const [giftOpen, setGiftOpen] = useState(false);
  const { photos } = data;

  const open = () => {
    if (intro !== "closed") return;
    setIntro("opening");
    window.setTimeout(() => setIntro("gone"), 4000);
  };

  const dateline = (
    <div className="t38-dateline">
      <span>{titleCase(d.weekday)}</span>
      <b>{d.day}</b>
      <span>
        Tháng {Number(d.month)}
        <br />
        {d.year}
      </span>
    </div>
  );

  return (
    <Page className={`t38-root ${intro === "closed" ? "" : "t38-open"}`}>
      {/* ---------- intro: the seal cracks, the envelope opens, gold butterflies fly out ---------- */}
      {intro !== "gone" && (
        <div
          className={`t38-intro ${intro === "opening" ? "t38-intro-opening" : ""}`}
          onClick={open}
        >
          <img className="t38-art t38-intro-roses" src={roses} alt="" />
          <p className="t38-caps">Thư mời cưới</p>
          <p className="t38-intro-names">
            {data.groom} <i>&amp;</i> {data.bride}
          </p>
          <div className="t38-env">
            <img className="t38-art t38-env-open" src={envOpen} alt="" />
            <img className="t38-art t38-env-closed" src={envClosed} alt="" />
            <img className="t38-art t38-env-seal" src={sealBroken} alt="" />
            {FLIGHT.map(([src, cls]) => (
              <img key={cls} className={`t38-art t38-fly ${cls}`} src={src} alt="" />
            ))}
          </div>
          <p className="t38-caps t38-intro-hint">Chạm vào dấu sáp để mở thư</p>
        </div>
      )}

      {/* ---------- first screen: the cover photo as a big stamp ---------- */}
      <section className="t38-cover">
        <img className="t38-art t38-cover-roses" src={roses} alt="" />
        <img className="t38-art t38-cover-fly" src={flySide} alt="" />
        <p className="t38-caps">Lễ thành hôn</p>
        <h1 className="t38-names">
          <span>{data.groom}</span>
          <i>&amp;</i>
          <span>{data.bride}</span>
        </h1>
        <div className="t38-cover-stamp">
          <Stamp photo={photos.cover} />
          <img className="t38-art t38-cover-postmark" src={postmark} alt="" />
        </div>
        {dateline}
      </section>

      {/* ---------- families, names, invitation ---------- */}
      <section className="t38-sec t38-sheet">
        <Reveal>
          <p className="t38-caps t38-pad">
            Trân trọng báo tin lễ thành hôn của con chúng tôi
          </p>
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
          <span className="t38-fams-line" />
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
            <h2 className="t38-names">{data.groom}</h2>
            <p className="t38-role">Chú rể</p>
            <i className="t38-amp">&amp;</i>
            <h2 className="t38-names">{data.bride}</h2>
            <p className="t38-role">Cô dâu</p>
          </div>
        </Reveal>
        <Divider />
        <Reveal>
          <p className="t38-caps">Trân trọng kính mời</p>
          <GuestName className="t38-guest" />
          <p className="t38-lead">
            tới dự bữa tiệc chung vui
            <br />
            cùng gia đình chúng tôi
          </p>
        </Reveal>
        <img className="t38-art t38-sheet-fly" src={flyTop} alt="" />
      </section>

      {/* ---------- date and venue ---------- */}
      <section className="t38-sec t38-sheet t38-sheet-r t38-when">
        <img className="t38-art t38-when-postmark" src={postmark} alt="" />
        <Reveal>
          <p className="t38-caps">Tiệc cưới diễn ra vào lúc</p>
          <p className="t38-time">{d.time.replace(":", " giờ ")}</p>
        </Reveal>
        <Reveal variant="zoom">
          {dateline}
          <LunarNote iso={data.weddingISO} className="t38-lunar" />
        </Reveal>
        <Divider />
        <Reveal>
          <p className="t38-caps">Địa điểm</p>
          <h3 className="t38-venue">{data.venueName}</h3>
          <p className="t38-addr">{data.venueAddress}</p>
          <div className="t38-actions">
            <VenueActions data={data} />
          </div>
        </Reveal>
      </section>

      {/* ---------- album: stamps stuck on the letter, every one the same frame ---------- */}
      <section className="t38-sec t38-sheet t38-album">
        <Reveal>
          <p className="t38-caps">Khoảnh khắc</p>
          <h2 className="t38-title">Những ngày bên nhau</h2>
        </Reveal>
        <div className="t38-stamps">
          {data.album.map((p, i) => (
            <Reveal key={p.key} variant={i % 2 ? "right" : "left"}>
              <Stamp photo={p} className={`t38-tilt-${i % 4}`} />
            </Reveal>
          ))}
        </div>
        <Reveal>
          <p className="t38-quote">
            “Gửi em lá thư tay,
            <br />
            gửi cả một đời thương”
          </p>
        </Reveal>
      </section>

      {/* ---------- calendar, countdown, programme ---------- */}
      <section className="t38-sec t38-sheet t38-sheet-r t38-cal">
        <Reveal variant="zoom">
          <p className="t38-month">
            Tháng {Number(d.month)} · {d.year}
          </p>
          <CalendarCard iso={data.weddingISO} />
        </Reveal>
        <Reveal>
          <p className="t38-caps">Cùng đếm ngược</p>
          <Countdown iso={data.weddingISO} />
        </Reveal>
        <Divider />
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
      <section className="t38-sec t38-sheet t38-rsvp">
        <Reveal>
          <p className="t38-caps">R · S · V · P</p>
          <RsvpForm data={data} title="Xác nhận tham dự" />
        </Reveal>
        <Reveal>
          <p className="t38-caps t38-gift-caps">Mừng cưới</p>
          <button
            type="button"
            className="t38-giftbtn"
            onClick={() => setGiftOpen((v) => !v)}
          >
            <img className="t38-art" src={envClosed} alt="" />
            <span>{giftOpen ? "Thu gọn" : "Chạm vào phong thư để gửi quà mừng"}</span>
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
        <img className="t38-art t38-thanks-roses" src={roses} alt="" />
        <Reveal variant="zoom">
          <Stamp photo={photos.destiny} className="t38-thanks-stamp" />
        </Reveal>
        <Reveal>
          <p className="t38-thanks-title">Trân trọng cảm ơn</p>
          <p className="t38-caps">
            {data.groom} · {data.bride}
          </p>
        </Reveal>
        <img className="t38-art t38-thanks-fly" src={flyTop} alt="" />
      </footer>
    </Page>
  );
};

export default Template38;
