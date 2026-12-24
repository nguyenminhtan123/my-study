import "@fontsource/great-vibes/latin-400.css";
import "@fontsource/great-vibes/vietnamese-400.css";
import "@fontsource/lora/latin-500.css";
import "@fontsource/lora/vietnamese-500.css";
import "@fontsource/be-vietnam-pro/latin-400.css";
import "@fontsource/be-vietnam-pro/vietnamese-400.css";
import "@fontsource/be-vietnam-pro/latin-600.css";
import "@fontsource/be-vietnam-pro/vietnamese-600.css";
import "./desk.css";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

import { WeddingData } from "@/core/types";
import { buildMapUrl, computeCountdown } from "@/core/utils/wedding";
import { dateParts, lunarDate } from "@/templates/_kit/date";

import { readParam } from "./params";
import { code, fetchCard, samples } from "./row";

// A card on a computer: the template itself stays phone-sized on the right, the couple fill the rest.

const sampleId = new URLSearchParams(location.search).get("xem") ?? "";
const guest = readParam("khach").slice(0, 60);

/** The colours around the card, taken from the template itself (see desk.css). */
const TONES: Record<string, string> = {
  t33: "meadow",
  t27: "garden",
  t19: "night", t22: "night",
  t03: "red", t15: "red", t26: "red",
  t01: "wine", t11: "wine",
  t30: "gold",
  t14: "rose", t16: "rose", t20: "rose", t29: "rose", t32: "rose",
  t17: "peach",
};

interface Shown {
  template: string;
  data: Partial<WeddingData>;
}

const load = async (): Promise<Shown | null> => {
  if (code) {
    const row = await fetchCard();
    return row && { template: row.template_id, data: row.data };
  }
  const sample = Object.entries(samples).find(([path]) => path.includes(`/${sampleId}/`))?.[1];
  return sample ? { template: sampleId, data: (await sample()).demoData } : null;
};

/** The couple's own photos, upright ones first choice: the photo area is tall. */
const usePhotos = (data: Partial<WeddingData> | undefined) => {
  const [photos, setPhotos] = useState<string[]>([]);
  useEffect(() => {
    if (!data) return undefined;
    let alive = true;
    const { cover, couple, destiny } = data.photos ?? {};
    const all = [cover, couple, destiny, ...(data.album ?? [])].map((p) => p?.src).filter((s): s is string => !!s);
    const measured = [...new Set(all)].slice(0, 10).map(
      (src) =>
        new Promise<{ src: string; tall: boolean } | null>((done) => {
          const img = new Image();
          img.onload = () => done({ src, tall: img.naturalHeight > img.naturalWidth });
          img.onerror = () => done(null);
          img.src = src;
        }),
    );
    // the first good one shows at once, the others join when they are in
    const pick = (list: ({ src: string; tall: boolean } | null)[]) => {
      const ok = list.filter((p): p is { src: string; tall: boolean } => !!p);
      const tall = ok.filter((p) => p.tall);
      return (tall.length ? tall : ok).map((p) => p.src);
    };
    measured[0]?.then((p) => alive && p?.tall && setPhotos((now) => (now.length ? now : [p.src])));
    Promise.all(measured).then((list) => alive && setPhotos(pick(list)));
    return () => {
      alive = false;
    };
  }, [data]);
  return photos;
};

const Photos = ({ srcs }: { srcs: string[] }) => {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (srcs.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const t = window.setInterval(() => setAt((n) => (n + 1) % srcs.length), 6000);
    return () => window.clearInterval(t);
  }, [srcs.length]);
  return (
    <div className="d-photos" aria-hidden="true">
      {srcs.map((src, i) => (
        <img key={src} src={src} alt="" className={i === at ? "on" : ""} />
      ))}
    </div>
  );
};

const Countdown = ({ iso }: { iso: string }) => {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 20000);
    return () => window.clearInterval(t);
  }, []);
  const target = new Date(iso).getTime();
  if (!(target > now)) return null;
  const c = computeCountdown(target, now);
  return (
    <dl className="d-count">
      {[
        [c.days, "ngày"],
        [c.hours, "giờ"],
        [c.minutes, "phút"],
      ].map(([n, unit]) => (
        <div key={unit}>
          <dd>{n}</dd>
          <dt>{unit}</dt>
        </div>
      ))}
    </dl>
  );
};

/** "ALEXANDER" -> "Alexander": script letters are unreadable in capitals. */
const softCase = (name: string) =>
  name === name.toUpperCase() ? name.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()) : name;

const Side = ({ data }: { data: Partial<WeddingData> }) => {
  const groom = softCase(data.groom ?? "");
  const bride = softCase(data.bride ?? "");
  const { weddingISO = "", venueName, venueAddress, venueQuery, calendarDates } = data;
  const hasDate = !Number.isNaN(new Date(weddingISO).getTime());
  const d = hasDate ? dateParts(weddingISO) : null;
  const lunar = hasDate ? lunarDate(weddingISO) : null;
  const place = venueQuery || venueAddress || venueName;
  const calendar =
    calendarDates &&
    `https://calendar.google.com/calendar/render?${new URLSearchParams({
      action: "TEMPLATE",
      text: `Đám cưới ${groom} & ${bride}`,
      dates: calendarDates,
      location: [venueName, venueAddress].filter(Boolean).join(", "),
    })}`;
  const title = useRef<HTMLHeadingElement>(null);
  // sets each name on one line, as large as the column allows
  useLayoutEffect(() => {
    const el = title.current;
    if (!el) return undefined;
    let alive = true;
    const measure = () => {
      if (!alive) return;
      const em = parseFloat(getComputedStyle(el).fontSize);
      const [a, b] = Array.from(el.querySelectorAll("span"), (s) => s.offsetWidth / em);
      el.style.setProperty("--one", String(Math.max(a, b)));
      el.style.setProperty("--line", String(a + b + 1.4));
    };
    measure();
    document.fonts.load('100px "Great Vibes"', groom + bride).then(measure, () => undefined);
    return () => {
      alive = false;
    };
  }, [groom, bride]);

  return (
    <div className="d-side">
      <p className="d-hello">{guest ? `Kính mời ${guest}` : "Trân trọng kính mời"}</p>
      <h1 ref={title}>
        <span>{groom}</span> <i>&amp;</i> <span>{bride}</span>
      </h1>
      {d && (
        <div className="d-date">
          <b>
            {d.day}.{d.month}.{d.year}
          </b>
          <span>
            {d.time}, {d.weekday.toLowerCase()}
            {lunar && ` (${lunar.day}/${lunar.month} âm lịch)`}
          </span>
        </div>
      )}
      {(venueName || venueAddress) && (
        <p className="d-place">
          {venueName && <b>{venueName}</b>}
          {venueAddress}
        </p>
      )}
      <Countdown iso={weddingISO} />
      <div className="d-links">
        {place && (
          <a href={buildMapUrl(place)} target="_blank" rel="noreferrer">
            Chỉ đường
          </a>
        )}
        {calendar && (
          <a href={calendar} target="_blank" rel="noreferrer">
            Lưu vào lịch
          </a>
        )}
      </div>
      <p className="d-hint">Mở thiệp bên cạnh để xem album, lịch trình và gửi lời chúc.</p>
    </div>
  );
};

const cardUrl = () => {
  const q = new URLSearchParams(code ? { thiep: code } : { xem: sampleId });
  if (guest) q.set("khach", guest);
  return `/card.html?${q}`;
};

const Desk = () => {
  // null: still asking; "none": unknown card or no network, which the phone view explains by itself
  const [found, setFound] = useState<Shown | "none" | null>(null);
  const card = found === "none" ? null : found;
  useEffect(() => {
    load().then((c) => setFound(c ?? "none"), () => setFound("none"));
  }, []);
  const photos = usePhotos(card?.data);
  useEffect(() => {
    if (card?.data.groom) document.title = `Thiệp cưới ${card.data.groom} & ${card.data.bride}`;
  }, [card]);

  return (
    <main className={`desk ${found === "none" ? "lone" : ""} ${card && !photos.length ? "bare" : ""}`} data-tone={TONES[card?.template ?? ""] ?? "paper"} data-template={card?.template}>
      {card && <Photos srcs={photos} />}
      {card && <Side data={card.data} />}
      <div className="d-card">
        <iframe src={cardUrl()} title="Thiệp cưới" allow="autoplay; clipboard-write; gyroscope; accelerometer" />
      </div>
    </main>
  );
};

createRoot(document.getElementById("app")!).render(<Desk />);
