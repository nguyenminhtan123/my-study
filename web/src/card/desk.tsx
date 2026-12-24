import "@fontsource/be-vietnam-pro/latin-600.css";
import "@fontsource/be-vietnam-pro/vietnamese-600.css";
import "./desk.css";

import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

import { WeddingData } from "@/core/types";
import { buildMapUrl } from "@/core/utils/wedding";

import { readParam } from "./params";
import { code, fetchCard, samples } from "./row";

// A card on a computer lies open like a book on a plain table: one large photo of the couple on the left page, the
// template, phone-sized, on the right one. Nothing the card itself says is repeated around it; the only extras are
// the two things a guest comes back for, directions and the calendar.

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

/** Samples whose first photo suits the page better than the second (a detail, or a cold grey studio). */
const SAMPLE_PHOTO: Record<string, number> = { t01: 0, t11: 0, t14: 0, t17: 0, t27: 0, t28: 0, t32: 0 };

/** One of the couple's own photos, an upright one if there is any: the page is tall. */
const usePhoto = (data: Partial<WeddingData> | undefined) => {
  const [photo, setPhoto] = useState("");
  useEffect(() => {
    if (!data) return undefined;
    let alive = true;
    const { cover, couple, destiny } = data.photos ?? {};
    const all = [cover, couple, destiny, ...(data.album ?? [])].map((p) => p?.src).filter((s): s is string => !!s);
    const measured = [...new Set(all)].slice(0, 6).map(
      (src) =>
        new Promise<{ src: string; tall: boolean } | null>((done) => {
          const img = new Image();
          img.onload = () => done({ src, tall: img.naturalHeight > img.naturalWidth });
          img.onerror = () => done(null);
          img.src = src;
        }),
    );
    Promise.all(measured).then((list) => {
      const ok = list.filter((p): p is { src: string; tall: boolean } => !!p);
      const tall = ok.filter((p) => p.tall);
      const best = tall.length ? tall : ok;
      // the first photo usually opens the card on the facing page, so take the next one
      const pick = best[SAMPLE_PHOTO[sampleId] ?? 1] ?? best[0];
      if (alive && pick) setPhoto(pick.src);
    });
    return () => {
      alive = false;
    };
  }, [data]);
  return photo;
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
  const photo = usePhoto(card?.data);
  useEffect(() => {
    if (card?.data.groom) document.title = `Thiệp cưới ${card.data.groom} & ${card.data.bride}`;
  }, [card]);

  return (
    <main className="desk" data-tone={TONES[card?.template ?? ""] ?? "paper"}>
      <div className="d-book">
        <div className={`d-photo ${photo ? "open" : ""}`} aria-hidden="true">
          {photo && <img src={photo} alt="" />}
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
