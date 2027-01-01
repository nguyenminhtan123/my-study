import album1 from "@/static/t33/demo/album1.webp";
import album2 from "@/static/t33/demo/album2.webp";
import album3 from "@/static/t33/demo/album3.webp";
import album4 from "@/static/t33/demo/album4.webp";
import cover from "@/static/t34/demo/cover.webp";
import destiny from "@/static/t33/demo/destiny.webp";
import flip from "@/static/t33/demo/cover.webp";
import flip2 from "@/static/t33/demo/album4.webp";
import { PhotoSlot, WeddingData } from "@/core/types";
import { sharedDemo as base } from "@/templates/t28/demo-data";

// same couple as t28; the cover is the owner's greenhouse photo, in the middle of the lenticular cover, which turns to
// t33's hug on the hill ("flip2", tilted left) and its veil photo ("flip", tilted right); the album and the last photo
// are t33's outdoor photos
export const demoData: WeddingData = {
  ...base,
  dressColors: ["#c4704e", "#4b3428", "#f9f4ea", "#8a6f5f"],
  photos: {
    ...base.photos,
    cover: { key: "cover", label: "Ảnh bìa", ratio: "4/5", src: cover },
    flip2: { key: "flip2", label: "Ảnh nghiêng trái", ratio: "4/5", src: flip2 },
    flip: { key: "flip", label: "Ảnh nghiêng phải", ratio: "4/5", src: flip },
    destiny: { key: "destiny", label: "Ảnh cuối thiệp", ratio: "1/1", src: destiny },
  } as Record<string, PhotoSlot>,
  album: [
    { key: "album1", label: "Ảnh album 1", ratio: "4/5", src: album1 },
    { key: "album2", label: "Ảnh album 2", ratio: "4/5", src: album2 },
    { key: "album3", label: "Ảnh album 3", ratio: "1/1", src: album3 },
    { key: "album4", label: "Ảnh album 4", ratio: "4/5", src: album4 },
  ] as PhotoSlot[],
};
