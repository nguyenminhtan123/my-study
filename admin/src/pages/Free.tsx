import { useEffect, useMemo, useState } from "react";

import { SITE, TEMPLATES } from "../catalog";
import { supabase } from "../supabase";
import { Head, Stats, Thumb, usePages } from "../ui";

interface Card {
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
  /** paid for; and until then, when its free days end (null: free for good) */
  paid_at: string | null;
  trial_ends: string | null;
  /** what the couple writes in the transfer, and what has come in with it */
  pay_code: string;
  got: number;
  /** what the couple logs in with, set when paying */
  phone: string | null;
  social: string | null;
  rsvps: number;
  /** cards made from the same address on the same day, this one included */
  same_ip: number;
}

const money = (n: number) => `${n.toLocaleString("vi-VN")}đ`;
const day = (iso: string) => new Date(iso).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });

type State = "used" | "quiet" | "blank" | "off";
const LABEL: Record<State, string> = { used: "Đang dùng", quiet: "Khách chưa mở", blank: "Chưa điền thật", off: "Đã hủy" };
const BADGE: Record<State, string> = { used: "active", quiet: "draft", blank: "draft", off: "expired" };
const stateOf = (c: Card): State =>
  c.hidden || c.closed_at || new Date(c.expires_at) < new Date() ? "off"
  : c.rsvps ? "used"
  : c.unfinished || !c.published ? "blank"
  : c.views ? "used"
  : "quiet";

const reason = (c: Card) => {
  if (c.hidden) return "Shop đã hủy";
  if (c.closed_at) return `Tự hủy ngày ${day(c.closed_at)}`;
  if (new Date(c.expires_at) < new Date()) return "Đã qua ngày cưới 30 ngày";
  if (!c.published) return "Tạo dở dang, tự xóa sau 1 ngày";
  return c.due ? `Tự hủy ngày ${day(c.due)} nếu không dùng` : `Đóng ngày ${day(c.expires_at)}`;
};

/** The cards people make by themselves on the public site: which are in use, which are only tries. */
const FreePage = () => {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [error, setError] = useState("");
  const [only, setOnly] = useState<State | "">("");

  const load = () =>
    supabase.rpc("free_list").then(({ data, error }) => (error ? setError(error.message) : setCards(data as Card[])));
  useEffect(() => {
    load();
  }, []);

  const count = useMemo(() => {
    const n: Record<State, number> = { used: 0, quiet: 0, blank: 0, off: 0 };
    cards?.forEach((c) => (n[stateOf(c)] += 1));
    return n;
  }, [cards]);

  const turn = async (c: Card, off: boolean) => {
    if (off && !window.confirm(`Hủy link thiệp ${c.groom} & ${c.bride}? Khách sẽ không mở được nữa. Bạn mở lại được bất cứ lúc nào.`)) return;
    const change = off ? { hidden: true } : { hidden: false, closed_at: null, active_at: new Date().toISOString() };
    const { error } = await supabase.from("free_invitations").update(change).eq("code", c.code);
    if (error) setError(error.message);
    else load();
  };

  // money that came without the right words in the transfer, or in cash
  const settle = async (c: Card, paid: boolean) => {
    if (!window.confirm(paid ? `Xác nhận ${c.groom} & ${c.bride} đã trả tiền? Thiệp mở ngay.` : `Bỏ đánh dấu đã trả tiền của ${c.groom} & ${c.bride}?`)) return;
    const change = paid ? { paid_at: new Date().toISOString(), closed_at: null, active_at: new Date().toISOString() } : { paid_at: null };
    const { error } = await supabase.from("free_invitations").update(change).eq("code", c.code);
    if (error) setError(error.message);
    else load();
  };

  // The couple cannot get in any more and asks for help.
  const newLink = async (c: Card) => {
    if (!window.confirm(`Cấp link quản lý mới cho ${c.groom} & ${c.bride}? Link quản lý cũ hết hiệu lực. Chỉ gửi cho đúng cô dâu chú rể.`)) return;
    const { data, error } = await supabase.rpc("free_new_link", { p_code: c.code });
    if (error) setError(error.message);
    else window.prompt("Link quản lý mới, sao chép và gửi cho khách:", `${SITE}/?sua=${c.code}#${data}`);
  };
  const newPass = async (c: Card) => {
    if (!window.confirm(`Đặt lại mật khẩu cho số ${c.phone}? Chỉ làm khi chính số này nhắn cho bạn.`)) return;
    const { data, error } = await supabase.rpc("free_new_pass", { p_phone: c.phone });
    if (error) setError(error.message);
    else window.prompt(`Mật khẩu mới của số ${c.phone}, sao chép và gửi cho khách:`, data as string);
  };
  const paid = cards?.filter((c) => c.paid_at) ?? [];

  const shown = cards?.filter((c) => !only || stateOf(c) === only) ?? [];
  const { shown: here, pager } = usePages(shown, 10, only);
  return (
    <section>
      <Head title="Thiệp khách tự làm" />
      {cards && (
        <Stats
          items={[
            { label: "Tổng số thiệp", value: cards.length },
            { label: "Đang xem thử", value: cards.filter((c) => !c.paid_at && c.trial_ends && new Date(c.trial_ends) > new Date() && stateOf(c) !== "off").length },
            { label: "Đã trả tiền", value: paid.length },
            { label: "Tiền đã nhận", value: money(cards.reduce((n, c) => n + (c.got ?? 0), 0)) },
          ]}
        />
      )}
      <p className="muted small">
        Thiệp còn tên hoặc ngày cưới mẫu tự hủy sau 7 ngày, xóa hẳn sau 30 ngày nữa. Thiệp điền đủ mà 90 ngày không ai mở
        cũng tự hủy, nhưng không bị xóa: cô dâu chú rể mở link quản lý là dùng lại được.
      </p>
      <div className="chips">
        <button aria-pressed={!only} onClick={() => setOnly("")}>
          Tất cả
        </button>
        {(Object.keys(LABEL) as State[]).map((s) => (
          <button key={s} aria-pressed={only === s} onClick={() => setOnly(s)}>
            {LABEL[s]} <b>{count[s]}</b>
          </button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
      {!cards && !error && <p className="muted">Đang tải…</p>}
      <div className="list">
        {here.map((c) => {
          const state = stateOf(c);
          return (
            <article key={c.code} className="card item">
              <Thumb id={c.template_id} />
              <div>
                <h3>
                  {c.groom} &amp; {c.bride}
                </h3>
                <p className="muted small">
                  <span className={`badge ${BADGE[state]}`}>{LABEL[state]}</span> · Khách mở {c.views} lần · {c.rsvps} phản hồi
                </p>
                <p className="muted small">
                  Tạo {day(c.created_at)} · Cưới {day(c.wedding)} ·{" "}
                  {TEMPLATES.find((t) => t.id === c.template_id)?.name ?? c.template_id}
                </p>
                <p className="small">{reason(c)}</p>
                {(c.phone || c.social) && (
                  <p className="small">Đăng nhập bằng {[c.phone && `số ${c.phone}`, c.social && (c.social === "zalo" ? "Zalo" : "Google")].filter(Boolean).join(", ")}</p>
                )}
                {c.paid_at ? (
                  <p className="small">
                    <b>Đã trả tiền</b> ngày {day(c.paid_at)}
                    {c.got ? `, ${money(c.got)}` : ", shop tự đánh dấu"}
                  </p>
                ) : (
                  c.trial_ends && (
                    <p className="small">
                      {new Date(c.trial_ends) < new Date() ? "Hết dùng thử" : "Dùng thử đến"} {day(c.trial_ends)} · Mã {c.pay_code}
                      {c.got > 0 && ` · Mới nhận ${money(c.got)}`}
                    </p>
                  )
                )}
                {c.same_ip > 2 && <p className="small warn">Cùng mạng tạo {c.same_ip} thiệp trong ngày đó</p>}
              </div>
              <div className="actions">
                {state !== "off" && c.published && (
                  <a className="button" href={`${SITE}/t/${c.code}`} target="_blank" rel="noreferrer">
                    Mở thiệp
                  </a>
                )}
                {!c.paid_at && c.trial_ends && <button onClick={() => settle(c, true)}>Đã trả tiền</button>}
                {c.paid_at && !c.got && <button onClick={() => settle(c, false)}>Bỏ đánh dấu</button>}
                {c.phone && <button onClick={() => newPass(c)}>Đặt lại mật khẩu</button>}
                {!c.hidden && c.published && <button onClick={() => newLink(c)}>Cấp link quản lý</button>}
                {c.hidden || c.closed_at ? (
                  <button onClick={() => turn(c, false)}>Mở lại</button>
                ) : (
                  <button className="danger" onClick={() => turn(c, true)}>
                    Hủy link
                  </button>
                )}
              </div>
            </article>
          );
        })}
        {cards && !shown.length && <p className="muted">Không có thiệp nào.</p>}
      </div>
      {pager}
    </section>
  );
};

export default FreePage;
