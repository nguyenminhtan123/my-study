/**
 * What the site says about its price. Turn on together with `starts_at` in the database (table free_plan, see
 * my-wed/supabase/free.sql), which is what really counts the days; the price and the days are the same there.
 */
export const PAID = true;
export const PRICE = 29_000;
export const TRIAL_DAYS = 7;

export const money = (n: number) => `${String(n).replace(/\B(?=(\d{3})+$)/g, ".")}đ`;

/** Said wherever a card is made, before the link is. */
export const TERMS = PAID ? `Tạo và xem thử miễn phí ${TRIAL_DAYS} ngày. Kích hoạt ${money(PRICE)} khi gửi khách mời.` : "";
/** Only for a wedding so near that the free days end before it: `date` is what the form holds, "2027-04-04" or nothing. */
export const termsFor = (date: string) => {
  const days = (new Date(`${date}T00:00:00+07:00`).getTime() - Date.now()) / 864e5;
  return PAID && days < TRIAL_DAYS + 1 ? `Tạo và xem thử miễn phí đến trước ngày cưới 1 ngày. Kích hoạt ${money(PRICE)} khi gửi khách mời.` : TERMS;
};

/** Which round buttons show next to phone and password. Turn one on once its keys are set on the host (api/social.js). */
export const SOCIAL: ("google" | "zalo")[] = ((import.meta.env.VITE_SOCIAL as string | undefined) ?? "").split(",").filter((s) => s === "google" || s === "zalo");
