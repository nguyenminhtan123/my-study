import { PhotoSlot, WeddingData } from "@/core/types";
import sunsetWalk from "@/static/album1.jpeg";
import { sharedDemo as base } from "@/templates/t28/demo-data";

// same couple and shared demo photos as t28/t30; the card's colours for the dress code. The last page shows the
// sunset walk on the beach (warm, like the cover) instead of the grey studio photo, which stays in the album.
export const demoData: WeddingData = {
  ...base,
  dressColors: ["#7d2230", "#e7c3b9", "#fbf6ef", "#c99a8c"],
  photos: {
    ...base.photos,
    destiny: { key: "destiny", label: "Ảnh cuối thiệp", ratio: "2/3", src: sunsetWalk },
  } as Record<string, PhotoSlot>,
  album: [...base.album] as PhotoSlot[],
};
