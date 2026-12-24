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

// A card on a computer opens like a gatefold: the template, phone-sized, in the middle, and two wings of the
// couple's photos filling the window on either side, the groom's name on one and the bride's on the other.

const sampleId = new URLSearchParams(location.search).get("xem") ?? "";
const guest = readParam("khach").slice(0, 60);

/** The colour each wing's photo fades into under the words, taken from the template (see desk.css). */
const TONES: Record<string, string> = {
  t33: "green", t27: "green",
  t03: "red", t15: "red", t26: "red", t28: "red", t36: "red",
  t01: "wine", t11: "wine", t35: "wine",
  t14: "rose", t16: "rose", t17: "rose", t20: "rose", t29: "rose", t32: "rose",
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

/** One wing's photos, fading from one to the next; the two wings take turns. */
const Photos = ({ srcs, late }: { srcs: string[]; late?: boolean }) => {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (srcs.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    let every = 0;
    const next = () => setAt((n) => (n + 1) % srcs.length);
    const first = window.setTimeout(
      () => {
        next();
        every = window.setInterval(next, 9000);
      },
      late ? 9500 : 5000,
    );
    return () => {
      window.clearTimeout(first);
      window.clearInterval(every);
    };
  }, [srcs.length, late]);
  return (
    <div className="d-photos" aria-hidden="true">
      {srcs.map((src, i) => (
        <img
          key={src}
          src={src}
          alt=""
          className={i === at % srcs.length ? "on" : ""}
          // long phone-shaped photos have the faces lower down than ordinary upright ones
          onLoad={({ currentTarget: img }) => {
            img.style.objectPosition = `50% ${img.naturalHeight > img.naturalWidth * 1.6 ? 48 : 24}%`;
          }}
        />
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

/** Sets the name on one line, as large as its wing allows. */
const Name = ({ children }: { children: string }) => {
  const ref = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let alive = true;
    const measure = () => {
      if (!alive) return;
      const width = (el.firstElementChild as HTMLElement).offsetWidth / parseFloat(getComputedStyle(el).fontSize);
      el.style.setProperty("--em", String(width));
    };
    measure();
    document.fonts.load('100px "Great Vibes"', children).then(measure, () => undefined);
    return () => {
      alive = false;
    };
  }, [children]);
  return (
    <h1 ref={ref}>
      <span>{children}</span>
    </h1>
  );
};

const Wings = ({ data, photos }: { data: Partial<WeddingData>; photos: string[] }) => {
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
  // every other photo goes to the other wing; a single photo is shown on both, closer on the right
  const left = photos.filter((_, i) => i % 2 === 0);
  const right = photos.length > 1 ? photos.filter((_, i) => i % 2 === 1) : photos;

  return (
    <>
      <section className="d-wing d-left">
        <Photos srcs={left} />
        <div className="d-words">
          <p className="d-hello">{guest ? `Kính mời ${guest}` : "Trân trọng kính mời"}</p>
          <Name>{groom}</Name>
          {d && (
            <p className="d-date">
              <b>
                {d.day}.{d.month}.{d.year}
              </b>
              {d.time}, {d.weekday.toLowerCase()}
              {lunar && ` (${lunar.day}/${lunar.month} âm lịch)`}
            </p>
          )}
          <Countdown iso={weddingISO} />
        </div>
      </section>
      <section className={`d-wing d-right ${photos.length === 1 ? "closer" : ""}`}>
        <Photos srcs={right} late />
        <div className="d-words">
          <Name>{bride}</Name>
          {(venueName || venueAddress) && (
            <p className="d-place">
              {venueName && <b>{venueName}</b>}
              {venueAddress}
            </p>
          )}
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
        </div>
      </section>
    </>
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
    <main className={`desk ${photos.length ? "" : "bare"}`} data-tone={TONES[card?.template ?? ""] ?? "amber"}>
      {card && <Wings data={card.data} photos={photos} />}
      <div className="d-card">
        <iframe src={cardUrl()} title="Thiệp cưới" allow="autoplay; clipboard-write; gyroscope; accelerometer" />
      </div>
    </main>
  );
};

createRoot(document.getElementById("app")!).render(<Desk />);
