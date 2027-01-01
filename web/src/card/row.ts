import { WeddingData } from "@/core/types";

import { rpc } from "../api";
import { managePath } from "../site/paths";
import { myCards } from "../site/store";
import { readParam } from "./params";

/** The function that served this page has just looked the card up: no need to ask again (api/card.js). */
declare global {
  interface Window {
    __card?: { code: string; row: NonNullable<Row> & { locked?: boolean }; shop: boolean };
  }
}

type Row = { template_id: string; data: Partial<WeddingData>; trial?: boolean } | null;

export const code = readParam("thiep").toLowerCase();

/** The couple's own page of this card, when it was made on this device. */
export const manageLink = () => {
  const mine = myCards().find((c) => c.code === code);
  return mine && managePath(mine);
};

/** The free days of this card are over: it is there, but not shown until it is paid for. */
export let locked = false;

/** The couple's card, made on this site or by the shop in the admin web; null when there is none. */
export const fetchCard = async (): Promise<Row> => {
  const told = window.__card?.code === code ? window.__card : undefined;
  if (told?.shop) return told.row;
  const free = told ? told.row : await rpc<Row & { locked?: boolean }>("free_get", { p_code: code });
  if (free?.locked) {
    locked = true;
    return null;
  }
  // a card nobody opens closes after a while (free_due); within the book on a computer, the book has told already
  if (free && window.top === window)
    rpc("free_open", { p_code: code, p_guest: !myCards().some((c) => c.code === code) }).catch(() => undefined);
  return free ?? (await rpc<Row>("get_invitation", { p_code: code }));
};

export const samples = import.meta.glob<{ demoData: WeddingData }>("@/templates/t*/demo-data.ts");
