// What the couple types in, and how it becomes the data the templates draw.
import { GiftAccount, GiftSide, PhotoSlot, TimelineStep, WeddingData } from "@/core/types";

import { PHOTO_LABELS, TEMPLATES } from "../../../admin/src/catalog";

export const MAX_ALBUM = 12;

export interface Pic {
  id: string;
  ratio: string;
  /** public address once uploaded, else a temporary one for the blob below */
  src: string;
  /** still on this device only */
  blob?: Blob;
}
export type Gift = Omit<GiftAccount, "qr"> & { qr: Pic | null };

export interface Form {
  templateId: string;
  groom: string;
  bride: string;
  date: string;
  time: string;
  /** one person per line */
  families: Record<GiftSide, string>;
  venueName: string;
  venueAddress: string;
  /** null: follows the wedding time until edited */
  timeline: TimelineStep[] | null;
  gifts: Record<GiftSide, Gift>;
  music: string;
  slots: Record<string, Pic>;
  album: Pic[];
}

const emptyGift = (): Gift => ({ bank: "", account: "", owner: "", qr: null });

export const newForm = (templateId: string): Form => ({
  templateId,
  groom: "",
  bride: "",
  date: "",
  time: "11:00",
  families: { groom: "", bride: "" },
  venueName: "",
  venueAddress: "",
  timeline: null,
  gifts: { groom: emptyGift(), bride: emptyGift() },
  music: "ngay-dau-tien",
  slots: {},
  album: [],
});

const pad = (n: number) => String(n).padStart(2, "0");

/** The first Sunday at least 90 days away: a date for a card tried out before the real one is typed in. */
export const sampleDate = () => {
  const d = new Date(Date.now() + 7 * 3600000 + 90 * 86400000);
  d.setUTCDate(d.getUTCDate() + ((7 - d.getUTCDay()) % 7));
  return d.toISOString().slice(0, 10);
};

/**
 * Nothing has to be filled in: what is left empty takes the sample shown greyed in its field, and the template's
 * own photos. Never a bank account: guests must not send money to a made-up one.
 */
export const SAMPLE = {
  groom: "Minh Khôi",
  bride: "Bảo Ngọc",
  groomParents: "Ông Nguyễn Văn An\nBà Trần Thị Bình",
  brideParents: "Ông Lê Văn Hòa\nBà Phạm Thị Mai",
  venueName: "Nhà hàng Hoa Sen, sảnh A",
  venueAddress: "12 Lê Lợi, Quận 1, TP.HCM",
};
const noPhotos = (f: Form) => !f.album.length && !Object.keys(f.slots).length;
const BLANKS: { key: string; label: string; empty: (f: Form) => boolean }[] = [
  { key: "groom", label: "tên chú rể", empty: (f) => !f.groom.trim() },
  { key: "bride", label: "tên cô dâu", empty: (f) => !f.bride.trim() },
  { key: "groomParents", label: "bố mẹ chú rể", empty: (f) => !f.families.groom.trim() },
  { key: "brideParents", label: "bố mẹ cô dâu", empty: (f) => !f.families.bride.trim() },
  { key: "date", label: "ngày cưới", empty: (f) => !f.date },
  { key: "venueName", label: "tên địa điểm", empty: (f) => !f.venueName.trim() },
  { key: "venueAddress", label: "địa chỉ", empty: (f) => !f.venueAddress.trim() },
  { key: "photos", label: "ảnh cưới", empty: noPhotos },
];
/** What still shows sample data. */
export const blanksOf = (f: Form) => BLANKS.filter((b) => b.empty(f));

/** The form with the sample in every empty field (photos aside: those come from the template). */
export const filled = (f: Form): Form => ({
  ...f,
  groom: f.groom.trim() || SAMPLE.groom,
  bride: f.bride.trim() || SAMPLE.bride,
  families: {
    groom: f.families.groom.trim() || SAMPLE.groomParents,
    bride: f.families.bride.trim() || SAMPLE.brideParents,
  },
  date: f.date || sampleDate(),
  time: f.time || "11:00",
  venueName: f.venueName.trim() || SAMPLE.venueName,
  venueAddress: f.venueAddress.trim() || SAMPLE.venueAddress,
});

export const slotsOf = (templateId: string) =>
  TEMPLATES.find((t) => t.id === templateId)?.photos ?? [];

/** "Mẫu 2 · Nắng đồng hoa" -> "Nắng đồng hoa" */
export const templateName = (id: string) => {
  if (id === "t01") return "Chuyện tình"; // the shop only knows it as "Mẫu 1"
  const name = TEMPLATES.find((t) => t.id === id)?.name ?? "";
  return name.split(" · ")[1] ?? name;
};

const shift = (time: string, minutes: number) => {
  const [h, m] = time.split(":").map(Number);
  const t = (((h * 60 + m + minutes) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
};

export const timelineOf = (f: Form): TimelineStep[] =>
  f.timeline ?? [
    { time: shift(f.time || "11:00", -30), label: "ĐÓN KHÁCH" },
    { time: f.time || "11:00", label: "LỄ CƯỚI" },
    { time: shift(f.time || "11:00", 30), label: "KHAI TIỆC" },
    { time: shift(f.time || "11:00", 90), label: "TIỆC NHẠC" },
  ];

const lines = (text: string) =>
  text
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);

// a week before the wedding, "09.05"
const deadline = (date: string) => {
  const d = new Date(new Date(`${date}T00:00:00Z`).getTime() - 7 * 86400000);
  return `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}`;
};

const calendar = (iso: string) => {
  const fmt = (t: number) => new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const start = new Date(iso).getTime();
  return `${fmt(start)}/${fmt(start + 4 * 3600000)}`;
};

/** Every photo spot any template may ask for, filled with the couple's own photos (none: the template's sample shows). */
const placePhotos = (f: Form) => {
  const chosen = slotsOf(f.templateId).map((k) => f.slots[k]).filter(Boolean);
  const all = chosen.length || f.album.length ? [...chosen, ...f.album] : Object.values(f.slots);
  if (!all.length) return undefined;
  const slot = (key: string, label: string, pic: Pic): PhotoSlot => ({ key, label, ratio: pic.ratio, src: pic.src });
  return {
    photos: Object.fromEntries(
      Object.keys(PHOTO_LABELS).map((key, i) => [
        key,
        slot(key, "Ảnh cưới", f.slots[key] ?? all[i % all.length]),
      ]),
    ),
    album: (f.album.length ? f.album : all).map((pic, i) => slot(`album${i}`, "Ảnh cưới", pic)),
  };
};

const giftsOf = (f: Form) => {
  const one = (g: Gift): GiftAccount => ({
    bank: g.bank.trim(),
    account: g.account.trim(),
    owner: g.owner.trim(),
    qr: g.qr?.src ?? "",
  });
  return { groom: one(f.gifts.groom), bride: one(f.gifts.bride) };
};

/** What the template draws, for the preview, the slideshow and the finished card alike. */
export const previewData = (form: Form): Partial<WeddingData> => {
  const f = filled(form);
  const iso = `${f.date}T${f.time}:00+07:00`;
  return {
    groom: f.groom,
    bride: f.bride,
    weddingISO: iso,
    calendarDates: calendar(iso),
    rsvpDeadline: deadline(f.date),
    venueName: f.venueName,
    venueAddress: f.venueAddress,
    families: { groom: lines(f.families.groom), bride: lines(f.families.bride) },
    timeline: timelineOf(f),
    gifts: giftsOf(f),
    music: f.music,
    ...placePhotos(f),
  };
};

/** Extra note kept with the card, to edit it again later: which photos the couple placed, which fields are samples. */
type Saved = WeddingData & { web?: { slots: string[]; album: boolean; autoTimeline: boolean; sample?: string[] } };

/** Complete data for a real card. */
export const cardData = (form: Form): Saved => {
  const f = filled(form);
  return {
    ...(previewData(form) as WeddingData),
    eventTitle: `Lễ thành hôn ${f.groom} & ${f.bride}`,
    venueQuery: `${f.venueName} ${f.venueAddress}`,
    introImage: "",
    dressColors: ["#cf2a34", "#f0a35e", "#fff6e9", "#5a3a32"],
    web: {
      slots: Object.keys(f.slots),
      album: f.album.length > 0,
      autoTimeline: !f.timeline,
      sample: blanksOf(form).map((b) => b.key),
    },
  };
};

/** A saved card back into the form. */
export const formFromCard = (templateId: string, d: Saved): Form => {
  const sample = d.web?.sample ?? [];
  const own = (key: string, value: string) => (sample.includes(key) ? "" : value);
  const [, date = "", time = "11:00"] = d.weddingISO.match(/^(\S{10})T(\d{2}:\d{2})/) ?? [];
  const pic = (p: PhotoSlot): Pic => ({ id: p.src, ratio: p.ratio, src: p.src });
  const gift = (g: GiftAccount): Gift => ({ ...g, qr: g.qr ? { id: g.qr, ratio: "1/1", src: g.qr } : null });
  return {
    templateId,
    groom: own("groom", d.groom),
    bride: own("bride", d.bride),
    date: own("date", date),
    time,
    families: {
      groom: own("groomParents", d.families.groom.join("\n")),
      bride: own("brideParents", d.families.bride.join("\n")),
    },
    venueName: own("venueName", d.venueName),
    venueAddress: own("venueAddress", d.venueAddress),
    timeline: d.web?.autoTimeline ? null : d.timeline,
    gifts: { groom: gift(d.gifts.groom), bride: gift(d.gifts.bride) },
    music: d.music ?? "",
    slots: Object.fromEntries((d.web?.slots ?? []).filter((k) => d.photos?.[k]).map((k) => [k, pic(d.photos[k])])),
    album: d.web?.album ? d.album.map(pic) : [],
  };
};

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** Shrinks a photo on the device before it is kept or uploaded. */
export const readPic = async (file: File, max = 1400): Promise<Pic> => {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((ok, fail) => {
      img.onload = ok;
      img.onerror = () => fail(new Error("unreadable"));
      img.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d")!;
    // see-through pictures (QR codes) get white paper behind them, not black
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.8));
    if (!blob) throw new Error("unreadable");
    const g = gcd(canvas.width, canvas.height);
    return {
      id: crypto.randomUUID(),
      ratio: `${canvas.width / g}/${canvas.height / g}`,
      src: URL.createObjectURL(blob),
      blob,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
};

/** Reads photos one after another; tells how many could not be read. */
export const readPics = async (files: File[], place: (pic: Pic) => void, max?: number) => {
  let bad = 0;
  for (const file of files) {
    try {
      place(await readPic(file, max));
    } catch {
      bad += 1;
    }
  }
  return bad;
};

/** Runs `fn` on every photo in the form, wherever it sits. */
export const mapPics = (f: Form, fn: (p: Pic) => Pic): Form => {
  const gift = (g: Gift): Gift => ({ ...g, qr: g.qr && fn(g.qr) });
  return {
    ...f,
    slots: Object.fromEntries(Object.entries(f.slots).map(([k, p]) => [k, fn(p)])),
    album: f.album.map(fn),
    gifts: { groom: gift(f.gifts.groom), bride: gift(f.gifts.bride) },
  };
};
