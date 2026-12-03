import album1 from "@/static/t13/demo/album1.webp";
import album2 from "@/static/t13/demo/album2.webp";
import album3 from "@/static/t13/demo/album3.webp";
import album4 from "@/static/t13/demo/album4.webp";
import now from "@/static/t13/demo/cover.webp";
import groomKid from "@/static/t35/demo/groom-kid.webp";
import brideKid from "@/static/t35/demo/bride-kid.webp";
import together from "@/static/t35/demo/together.webp";
import { PhotoSlot, WeddingData } from "@/core/types";
import { sharedDemo as base } from "@/templates/t28/demo-data";

// "groom" and "bride" are their childhood photos (the owner's generated 90s film portraits), shown in the gold frames
// the drawn couple hold up in front of their faces; "destiny" is the couple now; "thanks" is the two of them as
// children, the last photo of the card; the album is t13's beach set.
export const demoData: WeddingData = {
  ...base,
  groom: "Minh Khôi",
  bride: "Thu Hà",
  eventTitle: "Lễ thành hôn Minh Khôi & Thu Hà",
  dressColors: ["#8e1430", "#5c3a26", "#f7f3ec", "#c98a8f"],
  photos: {
    ...base.photos,
    groom: { key: "groom", label: "Ảnh chú rể hồi bé", ratio: "1/1", src: groomKid },
    bride: { key: "bride", label: "Ảnh cô dâu hồi bé", ratio: "1/1", src: brideKid },
    destiny: { key: "destiny", label: "Ảnh bây giờ", ratio: "3/4", src: now },
    thanks: { key: "thanks", label: "Ảnh cuối thiệp: hai đứa hồi bé", ratio: "3/4", src: together },
  } as Record<string, PhotoSlot>,
  album: [
    { key: "album1", label: "Ảnh album 1", ratio: "3/4", src: album1 },
    { key: "album2", label: "Ảnh album 2", ratio: "3/4", src: album2 },
    { key: "album3", label: "Ảnh album 3", ratio: "3/4", src: album3 },
    { key: "album4", label: "Ảnh album 4", ratio: "3/4", src: album4 },
  ] as PhotoSlot[],
};
