/**
 * What the site says about its price. Turn on together with `starts_at` in the database (table free_plan, see
 * my-wed/supabase/free.sql), which is what really counts the days; the price and the days are the same there.
 */
export const PAID = true;
export const PRICE = 29_000;
export const TRIAL_DAYS = 7;

export const money = (n: number) => `${String(n).replace(/\B(?=(\d{3})+$)/g, ".")}đ`;

/** Said wherever a card is made, before the link is. */
export const TERMS = PAID ? `Tạo và xem thử miễn phí. Kích\u00a0hoạt ${money(PRICE)} khi gửi khách mời.` : "";
/** The same in one line, where there is work to do on the screen. */
export const TERMS_SHORT = PAID ? `Tạo miễn phí, ${money(PRICE)} khi gửi khách mời.` : "";
/** Which round buttons show next to phone and password. Turn one on once its keys are set on the host (api/social.js). */
export const SOCIAL: ("google" | "zalo")[] = ((import.meta.env.VITE_SOCIAL as string | undefined) ?? "").split(",").filter((s) => s === "google" || s === "zalo");
