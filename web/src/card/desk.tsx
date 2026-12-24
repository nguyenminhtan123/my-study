import "@fontsource/great-vibes/latin-400.css";
import "@fontsource/great-vibes/vietnamese-400.css";
import "@fontsource/lora/latin-500.css";
import "@fontsource/lora/vietnamese-500.css";
import "@fontsource/be-vietnam-pro/latin-600.css";
import "@fontsource/be-vietnam-pro/vietnamese-600.css";
import "./desk.css";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

import { WeddingData } from "@/core/types";
import { buildMapUrl } from "@/core/utils/wedding";
import beach1 from "@/static/album1.jpeg";
import beach2 from "@/static/album2.jpeg";
import beachCover from "@/static/cover.webp";
import beachCouple from "@/static/couple.jpeg";
import beachHands from "@/static/destiny.webp";
import studio from "@/static/destiny.jpeg";

import { readParam } from "./params";
import { code, fetchCard, samples } from "./row";

// A card on a computer lies open like a book on a plain table. The left page shows the couple's photos one after
// another, with their names and the guest's under them; the right page is the template, phone-sized. Beside the book
// are only the two things a guest comes back for, directions and the calendar.

const sampleId = new URLSearchParams(location.search).get("xem") ?? "";
const guest = readParam("khach").slice(0, 60);

/** The table under the book, in a colour that suits the template (see desk.css). Light unless the card is dark red. */
const TONES: Record<string, string> = {
  t03: "red", t15: "red", t26: "red", t28: "red",
  t01: "wine", t11: "wine",
  t19: "caramel", t22: "caramel",
  t30: "gold",
  t17: "peach",
  t14: "rose", t16: "rose", t20: "rose", t29: "rose", t32: "rose", t33: "rose",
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

/** Samples to start from the first photo: their second is a detail, or colder. */
const FROM_FIRST = ["t01", "t14", "t17", "t27", "t28", "t32"];

/** Samples fill some places with stock photos of other couples; the left page keeps to the sample's own couple. */
const ownPhotos = (all: string[]) => {
  if (code) return { srcs: all, from: 1 };
  // the samples with the whole beach album are about that couple
  const stock = all.includes(beach2) ? [studio] : [studio, beachCover, beach1, beachCouple, beachHands];
  const own = all.filter((src) => !stock.includes(src));
  const from = all[0] !== own[0] || FROM_FIRST.includes(sampleId) ? 0 : 1;
  return own.length ? { srcs: own, from } : { srcs: all, from: 0 };
};

/** The couple's own photos in the order the left page shows them; only upright ones if there are any: the page is tall. */
const usePhotos = (data: Partial<WeddingData> | undefined) => {
  const [photos, setPhotos] = useState<string[]>([]);
  useEffect(() => {
    if (!data) return undefined;
    let alive = true;
    const { cover, couple, destiny } = data.photos ?? {};
    const all = [cover, couple, destiny, ...(data.album ?? [])].map((p) => p?.src).filter((s): s is string => !!s);
    const { srcs, from } = ownPhotos([...new Set(all)]);
    const measured = srcs.slice(0, 8).map(
      (src) =>
        new Promise<{ src: string; tall: boolean } | null>((done) => {
          const img = new Image();
          img.onload = () => done({ src, tall: img.naturalHeight > img.naturalWidth });
          img.onerror = () => done(null);
          img.src = src;
        }),
    );
    const show = (list: ({ src: string; tall: boolean } | null)[]) => {
      const ok = list.filter((p): p is { src: string; tall: boolean } => !!p);
      const tall = ok.filter((p) => p.tall);
      const best = (tall.length ? tall : ok).map((p) => p.src);
      // the first photo usually opens the card on the facing page, so start with the next one
      const at = Math.min(from, best.length - 1);
      if (alive && best.length) setPhotos([...best.slice(at), ...best.slice(0, at)]);
    };
    // the page opens as soon as the first two are in; the others join later
    Promise.all(measured.slice(0, 2)).then(show);
    Promise.all(measured).then(show);
    return () => {
      alive = false;
    };
  }, [data]);
  return photos;
};

/** "ALEXANDER" -> "Alexander": script letters are unreadable in capitals. */
const softCase = (name = "") =>
  name === name.toUpperCase() ? name.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()) : name;

const Photos = ({ srcs }: { srcs: string[] }) => {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (srcs.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const t = window.setInterval(() => setAt((n) => (n + 1) % srcs.length), 5000);
    return () => window.clearInterval(t);
  }, [srcs.length]);
  return (
    <>
      {srcs.map((src, i) => (
        <img
          key={src}
          src={src}
          alt=""
          className={i === at % srcs.length ? "on" : ""}
          // in long phone-shaped photos the faces sit lower: show more of the bottom, clear of the words
          onLoad={({ currentTarget: img }) => {
            if (img.naturalHeight > img.naturalWidth * 1.6) img.style.objectPosition = "50% 65%";
          }}
        />
      ))}
    </>
  );
};

const Names = ({ groom, bride }: { groom: string; bride: string }) => {
  const ref = useRef<HTMLHeadingElement>(null);
  // the width of the longer line in em, from which the stylesheet works out the largest size that fits
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let alive = true;
    const measure = () => {
      if (!alive) return;
      const widest = Math.max(...[...el.children].map((line) => (line as HTMLElement).offsetWidth));
      el.style.setProperty("--em", String(widest / parseFloat(getComputedStyle(el).fontSize)));
    };
    measure();
    document.fonts.load('60px "Great Vibes"', groom + bride).then(measure, () => undefined);
    return () => {
      alive = false;
    };
  }, [groom, bride]);
  return (
    <h1 ref={ref}>
      <span>{groom}</span>
      <span>&amp; {bride}</span>
    </h1>
  );
};

const PIN = "M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z";
const CALENDAR = "M6.5 5.5h11A2.5 2.5 0 0 1 20 8v10a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18V8a2.5 2.5 0 0 1 2.5-2.5zM4 10.5h16M8.5 3v4M15.5 3v4";

const Actions = ({ data }: { data: Partial<WeddingData> }) => {
  const { groom, bride, venueName, venueAddress, venueQuery, calendarDates } = data;
  const place = venueQuery || venueAddress || venueName;
  const calendar =
    calendarDates &&
    `https://calendar.google.com/calendar/render?${new URLSearchParams({
      action: "TEMPLATE",
      text: `Đám cưới ${groom} & ${bride}`,
      dates: calendarDates,
      location: [venueName, venueAddress].filter(Boolean).join(", "),
    })}`;
  const links = [
    { href: place && buildMapUrl(place), icon: PIN, label: "Chỉ đường" },
    { href: calendar, icon: CALENDAR, label: "Lưu lịch" },
  ];
  return (
    <nav className="d-actions">
      {links.map(
        ({ href, icon, label }) =>
          href && (
            <a key={label} href={href} target="_blank" rel="noreferrer">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={icon} />
              </svg>
              {label}
            </a>
          ),
      )}
    </nav>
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
    <main className="desk" data-tone={TONES[card?.template ?? ""] ?? "paper"}>
      <div className="d-book">
        <div className={`d-photo ${photos.length ? "open" : ""}`}>
          <div className="d-page">
            <Photos srcs={photos} />
            {card && photos.length > 0 && (
              <div className="d-words">
                <Names groom={softCase(card.data.groom)} bride={softCase(card.data.bride)} />
                <p>
                  Trân trọng kính mời
                  <b>{guest || "Quý khách"}</b>
                </p>
              </div>
            )}
          </div>
        </div>
        <div className="d-card">
          <iframe src={cardUrl()} title="Thiệp cưới" allow="autoplay; clipboard-write; gyroscope; accelerometer" />
        </div>
        {card && <Actions data={card.data} />}
      </div>
    </main>
  );
};

createRoot(document.getElementById("app")!).render(<Desk />);
