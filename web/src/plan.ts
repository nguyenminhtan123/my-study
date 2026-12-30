/**
 * What the site says about its price. Turn on together with `starts_at` in the database (table free_plan, see
 * my-wed/supabase/free.sql), which is what really counts the days; the price and the days are the same there.
 */
export const PAID = true;
export const PRICE = 29_000;
export const TRIAL_DAYS = 7;

export const money = (n: number) => `${String(n).replace(/\B(?=(\d{3})+$)/g, ".")}đ`;

/** Said wherever a card is made, before the link is. */
export const TERMS = PAID ? `Dùng thử miễn phí ${TRIAL_DAYS} ngày, hoặc đến trước ngày cưới 1 ngày nếu cưới sớm hơn. Sau đó ${money(PRICE)} một lần cho cả thiệp và slide.` : "";
/** the same where there is only one line for it */
export const TERMS_SHORT = PAID ? `Miễn phí ${TRIAL_DAYS} ngày hoặc đến sát ngày cưới, sau đó ${money(PRICE)} một lần.` : "";
