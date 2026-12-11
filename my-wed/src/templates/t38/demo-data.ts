import { PhotoSlot, WeddingData } from "@/core/types";
import { sharedDemo as base } from "@/templates/t28/demo-data";

// same couple and shared demo photos as t28/t30; the card's colours for the dress code
export const demoData: WeddingData = {
  ...base,
  dressColors: ["#7d2230", "#e7c3b9", "#fbf6ef", "#c99a8c"],
  photos: { ...base.photos } as Record<string, PhotoSlot>,
  album: [...base.album] as PhotoSlot[],
};
