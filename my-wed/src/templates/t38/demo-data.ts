import { PhotoSlot, WeddingData } from "@/core/types";
import sunsetWalk from "@/static/album1.jpeg";
import { sharedDemo as base } from "@/templates/t28/demo-data";

// same couple and shared demo photos as t28/t30; the card's colours for the dress code, and a full programme for the timeline. The last page shows the
// sunset walk on the beach (warm, like the cover) instead of the grey studio photo, which stays in the album.
export const demoData: WeddingData = {
  ...base,
  dressColors: ["#e06f78", "#f6b49a", "#f3d27a", "#a9c48f"],
  // a full day, so the winding path has a little picture at each stop
  timeline: [
    { time: "16:30", label: "ĐÓN KHÁCH & CHỤP ẢNH" },
    { time: "17:30", label: "LỄ THÀNH HÔN" },
    { time: "18:00", label: "KHAI TIỆC" },
    { time: "19:00", label: "CẮT BÁNH CƯỚI" },
    { time: "21:00", label: "TIỄN KHÁCH" },
  ],
  photos: {
    ...base.photos,
    destiny: { key: "destiny", label: "Ảnh cuối thiệp", ratio: "2/3", src: sunsetWalk },
  } as Record<string, PhotoSlot>,
  album: [...base.album] as PhotoSlot[],
};
