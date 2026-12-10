import album1 from "@/static/t33/demo/album1.webp";
import album2 from "@/static/t33/demo/album2.webp";
import album3 from "@/static/t33/demo/album3.webp";
import album4 from "@/static/t33/demo/album4.webp";
import cover from "@/static/t33/demo/cover.webp";
import destiny from "@/static/t33/demo/destiny.webp";
import { PhotoSlot, WeddingData } from "@/core/types";
import { sharedDemo as base } from "@/templates/t28/demo-data";

// the couple of the mockup, with t33's outdoor photos: the cover is the big photo in the middle of the heart; the
// album and the last photo are the ones that travel from page to page (any number of them; the hearts repeat them)
export const demoData: WeddingData = {
  ...base,
  groom: "Minh Khôi",
  bride: "Thu Hà",
  eventTitle: "Lễ thành hôn Minh Khôi & Thu Hà",
  dressColors: ["#1d1d1f", "#fbfaf8", "#c8322b", "#7d7a76"],
  photos: {
    cover: { key: "cover", label: "Ảnh bìa (giữa trái tim)", ratio: "1/1", src: cover },
    destiny: { key: "destiny", label: "Ảnh cuối thiệp", ratio: "3/4", src: destiny },
  } as Record<string, PhotoSlot>,
  album: [
    { key: "album1", label: "Ảnh album 1", ratio: "3/4", src: album1 },
    { key: "album2", label: "Ảnh album 2", ratio: "3/4", src: album2 },
    { key: "album3", label: "Ảnh album 3", ratio: "3/4", src: album3 },
    { key: "album4", label: "Ảnh album 4", ratio: "3/4", src: album4 },
  ] as PhotoSlot[],
};
