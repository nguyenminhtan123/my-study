// The slideshow's content, taken from the card: names, date, photos and song.
import { musicUrl } from "@/core/music";
import { WeddingData } from "@/core/types";

import { TEMPLATES } from "../../../admin/src/catalog";
import { fontsReady } from "../../../admin/src/slide/fonts";
import { SlideText, buildScene, loadImage } from "../../../admin/src/slide/render";
import { themeOf } from "../../../admin/src/slide/themes";
import { ownPhotos, withPhotos } from "../card/photos";
import { code, fetchCard, samples } from "../card/row";

/** "/slide/t33": the template's sample instead of a couple's card */
const isSample = /^t\d\d$/.test(code);

export interface Show {
  template: string;
  text: SlideText;
  photos: string[];
  song: string;
}

export const showOf = async (template: string, own: Partial<WeddingData>): Promise<Show> => {
  const { data, sample } = await withPhotos(template, own);
  const slots = TEMPLATES.find((t) => t.id === template)?.photos ?? [];
  const all = [...slots.map((k) => data.photos?.[k]), ...(data.album ?? []), ...Object.values(data.photos ?? {})]
    .map((p) => p?.src)
    .filter((src): src is string => !!src);
  const [y, m, d] = (data.weddingISO ?? "").slice(0, 10).split("-");
  return {
    template,
    photos: ownPhotos([...new Set(all)], sample || isSample ? template : "").srcs,
    song: musicUrl(data.music),
    text: {
      opening: "Lễ thành hôn",
      groom: data.groom ?? "",
      bride: data.bride ?? "",
      date: d ? `${d} · ${m} · ${y}` : "",
      closingWord: "Cảm ơn",
      closing: "Cảm ơn quý khách đã đến chung vui cùng gia đình",
    },
  };
};

export const load = async (): Promise<Show | null> => {
  if (!isSample) {
    const row = await fetchCard();
    return row && showOf(row.template_id, row.data);
  }
  const sample = Object.entries(samples).find(([path]) => path.includes(`/${code}/`))?.[1];
  return sample ? showOf(code, (await sample()).demoData) : null;
};

/** The show drawn for a screen of this size. A photo that does not load is left out. */
export const prepare = async (show: Show, width: number, height: number) => {
  const theme = themeOf(show.template);
  const [tried] = await Promise.all([Promise.allSettled(show.photos.map(loadImage)), fontsReady(theme)]);
  const photos = show.photos.filter((_, i) => tried[i].status === "fulfilled");
  return buildScene(theme, show.text, photos, { width, height, perPhoto: 5, card: 5 });
};
