import { useEffect, useMemo, useState } from "react";

import { SITE, TEMPLATES } from "../catalog";
import { supabase } from "../supabase";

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
  rsvps: number;
  /** cards made from the same address on the same day, this one included */
  same_ip: number;
}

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

  const shown = cards?.filter((c) => !only || stateOf(c) === only) ?? [];
  return (
    <section>
      <h2>Thiệp miễn phí ({cards?.length ?? "…"})</h2>
      <p className="muted small">
        Thiệp còn tên hoặc ngày cưới mẫu tự hủy sau 7 ngày, xóa hẳn sau 30 ngày nữa. Thiệp điền đủ mà 90 ngày không ai mở
        cũng tự hủy, nhưng không bị xóa: cô dâu chú rể mở link quản lý là dùng lại được.
      </p>
      <div className="row" style={{ marginBottom: 14 }}>
        <button className={only ? "" : "primary"} onClick={() => setOnly("")}>
          Tất cả
        </button>
        {(Object.keys(LABEL) as State[]).map((s) => (
          <button key={s} className={only === s ? "primary" : ""} onClick={() => setOnly(s)}>
            {LABEL[s]} ({count[s]})
          </button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
      {!cards && !error && <p className="muted">Đang tải…</p>}
      <div className="list">
        {shown.map((c) => {
          const state = stateOf(c);
          return (
            <article key={c.code} className="card item">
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
                {c.same_ip > 2 && <p className="small warn">Cùng mạng tạo {c.same_ip} thiệp trong ngày đó</p>}
              </div>
              <div className="actions">
                {state !== "off" && c.published && (
                  <a className="button" href={`${SITE}/t/${c.code}`} target="_blank" rel="noreferrer">
                    Mở thiệp
                  </a>
                )}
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
    </section>
  );
};

export default FreePage;
