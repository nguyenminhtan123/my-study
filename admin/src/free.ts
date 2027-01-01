import { supabase } from "./supabase";

/** A card somebody made by themselves on the public site (free_list). */
export interface Card {
  code: string;
  template_id: string;
  groom: string;
  bride: string;
  wedding: string;
  created_at: string;
  expires_at: string;
  views: number;
  seen_at: string | null;
  /** closes by itself then */
  due: string | null;
  closed_at: string | null;
  published: boolean;
  hidden: boolean;
  unfinished: boolean;
  /** paid for; and until then, when its free look ends (null: made before the site charged, free for good) */
  paid_at: string | null;
  trial_ends: string | null;
  /** what the couple writes in the transfer, and what has come in with it */
  pay_code: string;
  got: number;
  /** what the couple logs in with */
  phone: string | null;
  social: string | null;
  rsvps: number;
  /** cards made from the same address on the same day, this one included */
  same_ip: number;
}

/** A transfer that carried a card's code. */
export interface Payment {
  id: string;
  pay_code: string;
  code: string | null;
  amount: number;
  at: string;
  skipped: boolean;
}

export type State = "trial" | "paid" | "ended" | "gift" | "off";
export const STATE: Record<State, { label: string; badge: string }> = {
  trial: { label: "Đang xem thử", badge: "draft" },
  paid: { label: "Đã trả tiền", badge: "active" },
  ended: { label: "Hết hạn xem thử", badge: "expired" },
  gift: { label: "Miễn phí", badge: "active" },
  off: { label: "Đã đóng", badge: "" },
};
const past = (iso: string) => new Date(iso) < new Date();
export const stateOf = (c: Card): State =>
  c.hidden || c.closed_at || past(c.expires_at) ? "off"
  : c.paid_at ? "paid"
  : !c.trial_ends ? "gift"
  : past(c.trial_ends) ? "ended"
  : "trial";

/** a finished card whose free look ends within two days */
export const endsSoon = (c: Card) => stateOf(c) === "trial" && !c.unfinished && c.published && new Date(c.trial_ends!).getTime() - Date.now() < 2 * 864e5;
/** some money came, not all of it */
export const isShort = (c: Card) => !c.paid_at && c.got > 0;
/** money nobody has said what it is for */
export const isLost = (p: Payment) => !p.code && !p.skipped;

export const names = (c: Card) => `${c.groom} & ${c.bride}`;
export const money = (n: number) => `${n.toLocaleString("vi-VN")}đ`;
const zone = { timeZone: "Asia/Ho_Chi_Minh" };
export const day = (iso: string) => new Date(iso).toLocaleDateString("vi-VN", zone);
export const time = (iso: string) => new Date(iso).toLocaleString("vi-VN", { ...zone, dateStyle: "short", timeStyle: "short" });

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase();
/** Finds by names (accents do not matter), phone number, transfer code, or a card's link. */
export const findCards = (cards: Card[], q: string) => {
  const link = q.match(/(?:\/t\/|sua=)([a-z0-9-]+)/)?.[1];
  if (link) return cards.filter((c) => c.code === link);
  const words = plain(q).split(/[\s&]+/).filter(Boolean);
  if (!words.length) return cards;
  const one = words.join("").replace(/^\+?84(?=\d{9}$)/, "0");
  return cards.filter((c) => {
    const all = plain(`${c.groom} ${c.bride}`);
    return words.every((w) => all.includes(w)) || [c.pay_code, c.phone ?? "", c.code].some((x) => one.length > 2 && x.toLowerCase().includes(one));
  });
};

const ask = async <T>(call: PromiseLike<{ data: unknown; error: { message: string } | null }>) => {
  const { data, error } = await call;
  if (error) throw new Error(error.message);
  return data as T;
};
export const getCards = () => ask<Card[]>(supabase.rpc("free_list"));
export const getPayments = () =>
  ask<Payment[]>(supabase.from("free_payments").select("id, pay_code, code, amount, at, skipped").order("at", { ascending: false }).limit(1000));
export const sortPayment = (id: string, code: string | null, skip = false) =>
  ask<"paid" | "part" | "none">(supabase.rpc("free_sort_payment", { p_id: id, p_code: code, p_skip: skip }));
