import album1 from "@/static/t13/demo/album1.webp";
import album2 from "@/static/t13/demo/album2.webp";
import album3 from "@/static/t13/demo/album3.webp";
import album4 from "@/static/t13/demo/album4.webp";
import now from "@/static/t13/demo/cover.webp";
import kids from "@/static/t35/demo/kids.webp";
import { PhotoSlot, WeddingData } from "@/core/types";
import { sharedDemo as base } from "@/templates/t28/demo-data";

// The cover photo is the couple as children, cut out as a sticker (scripts/design/sticker.py makes one from any
// photo). Until the owner's generated childhood photo arrives, the demo uses t13's beach photo cut out the same way.
// "destiny" is the couple now, set beside the childhood photo; the album is t13's beach set.
export const demoData: WeddingData = {
  ...base,
  groom: "Minh Khôi",
  bride: "Thu Hà",
  eventTitle: "Lễ thành hôn Minh Khôi & Thu Hà",
  dressColors: ["#8e1430", "#5c3a26", "#f7f3ec", "#c98a8f"],
  photos: {
    ...base.photos,
    cover: { key: "cover", label: "Ảnh hồi bé (đã tách nền)", ratio: "4/5", src: kids },
    destiny: { key: "destiny", label: "Ảnh bây giờ", ratio: "3/4", src: now },
  } as Record<string, PhotoSlot>,
  album: [
    { key: "album1", label: "Ảnh album 1", ratio: "3/4", src: album1 },
    { key: "album2", label: "Ảnh album 2", ratio: "3/4", src: album2 },
    { key: "album3", label: "Ảnh album 3", ratio: "3/4", src: album3 },
    { key: "album4", label: "Ảnh album 4", ratio: "3/4", src: album4 },
  ] as PhotoSlot[],
};
