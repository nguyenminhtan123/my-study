import { WeddingData } from "@/core/types";

import { rpc } from "../api";
import { readParam } from "./params";

type Row = { template_id: string; data: Partial<WeddingData> } | null;

export const code = readParam("thiep").toLowerCase();

/** The couple's card, made on this site or by the shop in the admin web; null when there is none. */
export const fetchCard = async (): Promise<Row> =>
  (await rpc<Row>("free_get", { p_code: code })) ?? (await rpc<Row>("get_invitation", { p_code: code }));

export const samples = import.meta.glob<{ demoData: WeddingData }>("@/templates/t*/demo-data.ts");
