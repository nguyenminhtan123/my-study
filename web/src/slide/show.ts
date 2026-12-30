// The slideshow's content, taken from the card: names, date, photos and song.
import { musicUrl } from "@/core/music";
import { WeddingData } from "@/core/types";

import { fontsReady } from "../../../admin/src/slide/fonts";
import { slideOrder } from "../../../admin/src/slide/order";
import { Scene, SlidePhoto, SlideText, buildScene, loadShape, want } from "../../../admin/src/slide/render";
import { themeOf } from "../../../admin/src/slide/themes";
import { ownPhotos, withPhotos } from "../card/photos";
import { code, fetchCard, samples } from "../card/row";
import { PAID } from "../plan";

/** "/slide/t33": the template's sample instead of a couple's card */
const isSample = /^t\d\d$/.test(code);

export interface Show {
  template: string;
  text: SlideText;
  photos: SlidePhoto[];
  /** the photos are the template's, not the couple's */
  sample: boolean;
  /** played one after another, then from the first again */
  songs: string[];
  /** not paid for yet */
  trial?: boolean;
  /** a template's own sample: to look at, not to save */
  demo?: boolean;
}

export const showOf = async (template: string, own: Partial<WeddingData>): Promise<Show> => {
  const { data, sample } = await withPhotos(template, own);
  const all = slideOrder(data.photos, data.album).map((p) => p.src);
  const [y, m, d] = (data.weddingISO ?? "").slice(0, 10).split("-");
  const stock = sample || isSample;
  return {
    template,
    sample: stock,
    photos: ownPhotos(all, stock ? template : "").srcs.map((src) => ({ src })),
    songs: [musicUrl(data.music)].filter(Boolean),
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
    return row && { ...(await showOf(row.template_id, row.data)), trial: row.trial };
  }
  const sample = Object.entries(samples).find(([path]) => path.includes(`/${code}/`))?.[1];
  return sample ? { ...(await showOf(code, (await sample()).demoData)), demo: PAID } : null;
};

/** With the photos and songs the couple added on this device. Their photos take the place of a sample's. */
export const withMine = (show: Show, mine: SlidePhoto[], songs: string[], noCardSong: boolean): Show => ({
  ...show,
  photos: [...(show.sample && mine.length ? [] : show.photos), ...mine.map(({ src, ar }) => ({ src, ar }))],
  songs: [...(noCardSong ? [] : show.songs), ...songs],
});

/** The show drawn for a screen of this size, without end or as a video. A photo that does not load is left out. */
export const prepare = async (show: Show, width: number, height: number, loop: boolean) => {
  const theme = themeOf(show.template);
  const build = async () => {
    const photos = await Promise.all(
      show.photos.map(({ src, ar }, i) => (ar ? { src, ar } : loadShape(src, !i).then((shape) => ({ src, ar: shape }), () => null))),
    );
    const good = photos.filter((p) => !!p);
    return buildScene(theme, show.text, good, { width, height, perPhoto: 5, card: 7, loop });
  };
  return (await Promise.all([build(), fontsReady(theme)]))[0];
};

/** Resolves once the page at `at()` seconds can be drawn whole. */
export const settled = async (scene: Scene, at: () => number) => {
  while (want(scene, at())) await new Promise((r) => window.setTimeout(r, 30));
};
