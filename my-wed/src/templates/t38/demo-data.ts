import { PhotoSlot, WeddingData } from "@/core/types";
import { sharedDemo as base } from "@/templates/t28/demo-data";

// same couple and shared demo photos as t28/t30; the letter's colours for the dress code
export const demoData: WeddingData = {
  ...base,
  dressColors: ["#b23a48", "#c9973f", "#f4e6cf", "#6b3a2e"],
  photos: { ...base.photos } as Record<string, PhotoSlot>,
  album: [...base.album] as PhotoSlot[],
};
