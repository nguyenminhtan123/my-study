// Which photos of a card are the couple's own. Used where they are shown one after another: the left page of the
// card on a computer (desk.tsx) and the slideshow.
import { WeddingData } from "@/core/types";
import beach1 from "@/static/album1.jpeg";
import beach2 from "@/static/album2.jpeg";
import beachCover from "@/static/cover.webp";
import beachCouple from "@/static/couple.jpeg";
import beachHands from "@/static/destiny.webp";
import studio from "@/static/destiny.jpeg";

import { samples } from "./row";

/** A card made before any photo was added shows the template's sample photos. */
export const withPhotos = async (template: string, data: Partial<WeddingData>) => {
  if (data.album?.length || Object.keys(data.photos ?? {}).length) return { data, sample: false };
  const load = Object.entries(samples).find(([path]) => path.includes(`/${template}/`))?.[1];
  if (!load) return { data, sample: false };
  const { photos, album } = (await load()).demoData;
  return { data: { ...data, photos, album }, sample: true };
};

/** Samples to start from the first photo: their second is a detail, or colder. */
const FROM_FIRST = ["t01", "t14", "t17", "t27", "t28", "t32"];

/**
 * Samples fill some places with stock photos of other couples: keep to the sample's own couple. `sample` is the
 * template whose sample photos these are, "" for a couple's own.
 */
export const ownPhotos = (all: string[], sample: string) => {
  if (!sample) return { srcs: all, from: 1 };
  // the samples with the whole beach album are about that couple
  const stock = all.includes(beach2) ? [studio] : [studio, beachCover, beach1, beachCouple, beachHands];
  const own = all.filter((src) => !stock.includes(src));
  const from = all[0] !== own[0] || FROM_FIRST.includes(sample) ? 0 : 1;
  return own.length ? { srcs: own, from } : { srcs: all, from: 0 };
};
