import { useEffect, useMemo, useState } from "react";

import { SITE, TEMPLATES } from "../catalog";
import { Card, STATE, State, day, endsSoon, findCards, getCards, isShort, money, names, stateOf } from "../free";
import { supabase } from "../supabase";
import { Head, Thumb, usePages } from "../ui";

type Filter = State | "soon" | "short" | "";
/** reached from the to-do list only */
const EXTRA = { soon: { label: "Sắp hết hạn xem thử", is: endsSoon }, short: { label: "Chuyển thiếu", is: isShort } };
const passes = (c: Card, f: Filter) => !f || (f in EXTRA ? EXTRA[f as keyof typeof EXTRA].is(c) : stateOf(c) === f);

const left = (iso: string) => {
  const h = (new Date(iso).getTime() - Date.now()) / 36e5;
  return h < 24 ? `còn ${Math.max(1, Math.round(h))} giờ` : `còn ${Math.round(h / 24)} ngày`;
};

/** When it closes, or why it is closed. */
const until = (c: Card, state: State) => {
  if (c.hidden) return "Shop đã hủy link";
  if (c.closed_at) return `Tự đóng ngày ${day(c.closed_at)} vì không dùng`;
  if (state === "off") return "Đã qua ngày cưới 30 ngày";
  if (!c.published) return "Tạo dở dang, tự xóa sau 1 ngày";
  if (state === "trial") return `Xem thử đến ${day(c.trial_ends!)}, ${left(c.trial_ends!)}`;
  if (state === "ended") return `Khóa với khách mời từ ${day(c.trial_ends!)}, mở lại khi trả tiền`;
  return `Hoạt động đến ${day(c.expires_at)}`;
};

/** The cards people make by themselves on the public site. */
const FreePage = ({ filter }: { filter: string }) => {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [error, setError] = useState("");
  const [only, setOnly] = useState<Filter>(filter in STATE || filter in EXTRA ? (filter as Filter) : "");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState("");

  const load = () => getCards().then(setCards, (e: Error) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  const found = useMemo(() => findCards(cards ?? [], q), [cards, q]);
  const shown = useMemo(() => found.filter((c) => passes(c, only)), [found, only]);
  const { shown: here, pager } = usePages(shown, 10, only + q);

  const change = async (c: Card, what: object) => {
    setError("");
    const { error } = await supabase.from("free_invitations").update(what).eq("code", c.code);
    if (error) setError(error.message);
    else load();
  };
  const now = () => new Date().toISOString();

  const turn = (c: Card, off: boolean) => {
    if (off && !window.confirm(`Hủy link thiệp ${names(c)}? Khách sẽ không mở được nữa. Bạn mở lại được bất cứ lúc nào.`)) return;
    change(c, off ? { hidden: true } : { hidden: false, closed_at: null, active_at: now() });
  };
  // money that came without the code in the transfer, or in cash
  const settle = (c: Card, paid: boolean) => {
    if (!window.confirm(paid ? `Xác nhận ${names(c)} đã trả tiền? Thiệp mở ngay.` : `Bỏ đánh dấu đã trả tiền của ${names(c)}?`)) return;
    change(c, paid ? { paid_at: now(), closed_at: null, active_at: now() } : { paid_at: null });
  };
  // The couple cannot get in any more and asks for help.
  const newLink = async (c: Card) => {
    if (!window.confirm(`Cấp link quản lý mới cho ${names(c)}? Link quản lý cũ hết hiệu lực. Chỉ gửi cho đúng cô dâu chú rể.`)) return;
    const { data, error } = await supabase.rpc("free_new_link", { p_code: c.code });
    if (error) setError(error.message);
    else window.prompt("Link quản lý mới, sao chép và gửi cho khách:", `${SITE}/manage/${c.code}#${data}`);
  };
  const newPass = async (c: Card) => {
    if (!window.confirm(`Đặt lại mật khẩu cho số ${c.phone}? Chỉ làm khi chính số này nhắn cho bạn.`)) return;
    const { data, error } = await supabase.rpc("free_new_pass", { p_phone: c.phone });
    if (error) setError(error.message);
    else window.prompt(`Mật khẩu mới của số ${c.phone}, sao chép và gửi cho khách:`, data as string);
  };

  const count = (s: State) => found.filter((c) => stateOf(c) === s).length;
  return (
    <section>
      <Head title="Thiệp khách" />
      <input
        className="search"
        type="search"
        aria-label="Tìm thiệp"
        placeholder="Tìm tên, số điện thoại, mã TC, link thiệp"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          // what is looked for may be under any filter
          setOnly("");
        }}
      />
      <div className="chips">
        <button aria-pressed={!only} onClick={() => setOnly("")}>
          Tất cả <b>{found.length}</b>
        </button>
        {only in EXTRA && (
          <button aria-pressed onClick={() => setOnly("")}>
            {EXTRA[only as keyof typeof EXTRA].label} <b>{shown.length}</b>
          </button>
        )}
        {(Object.keys(STATE) as State[])
          .filter((s) => s !== "gift" || only === s || count(s))
          .map((s) => (
            <button key={s} aria-pressed={only === s} onClick={() => setOnly(s)}>
              {STATE[s].label} <b>{count(s)}</b>
            </button>
          ))}
      </div>
      {error && <p className="error">{error}</p>}
      {!cards && !error && <p className="muted">Đang tải…</p>}
      <div className="list">
        {here.map((c) => {
          const state = stateOf(c);
          const more = open === c.code;
          return (
            <article key={c.code} className="card item guest">
              <Thumb id={c.template_id} />
              <div>
                <h3>{names(c)}</h3>
                <p className="small">
                  <span className={`badge ${STATE[state].badge}`}>{STATE[state].label}</span>
                  {c.unfinished && state !== "off" && <span className="muted"> Còn thông tin mẫu</span>}
                </p>
                <p className="small">{until(c, state)}</p>
                {isShort(c) && <p className="small warn">Mới chuyển {money(c.got)}, chưa đủ</p>}
                <p className="muted small">
                  Cưới {day(c.wedding)} · Khách mở {c.views} lần · {c.rsvps} phản hồi
                </p>
              </div>
              <div className="actions">
                {state !== "off" && c.published && (
                  <a className="button" href={`${SITE}/t/${c.code}`} target="_blank" rel="noreferrer">
                    Mở thiệp
                  </a>
                )}
                <button aria-expanded={more} onClick={() => setOpen(more ? "" : c.code)}>
                  {more ? "Thu gọn" : "Thêm"}
                </button>
              </div>
              {more && (
                <div className="more">
                  <dl className="small">
                    <div>
                      <dt>Mã chuyển khoản</dt>
                      <dd>{c.pay_code}</dd>
                    </div>
                    <div>
                      <dt>Thanh toán</dt>
                      <dd>{c.paid_at ? `${c.got ? money(c.got) : "Shop tự đánh dấu"}, ngày ${day(c.paid_at)}` : c.got ? money(c.got) : "Chưa có"}</dd>
                    </div>
                    <div>
                      <dt>Đăng nhập</dt>
                      <dd>{[c.phone, c.social && (c.social === "zalo" ? "Zalo" : "Google")].filter(Boolean).join(", ") || "Chưa có"}</dd>
                    </div>
                    <div>
                      <dt>Tạo</dt>
                      <dd>
                        {day(c.created_at)}, {TEMPLATES.find((t) => t.id === c.template_id)?.name ?? c.template_id}
                      </dd>
                    </div>
                  </dl>
                  {c.same_ip > 2 && <p className="small warn">Cùng mạng tạo {c.same_ip} thiệp trong ngày đó</p>}
                  {c.due && c.published && state !== "off" && <p className="muted small">Tự đóng ngày {day(c.due)} nếu không ai dùng</p>}
                  <div className="row">
                    {!c.paid_at && c.trial_ends && (
                      <button className="primary" onClick={() => settle(c, true)}>
                        Đã trả tiền
                      </button>
                    )}
                    {c.paid_at && !c.got && <button onClick={() => settle(c, false)}>Bỏ đánh dấu đã trả</button>}
                    {!c.hidden && c.published && <button onClick={() => newLink(c)}>Cấp link quản lý</button>}
                    {c.phone && <button onClick={() => newPass(c)}>Đặt lại mật khẩu</button>}
                    {c.hidden || c.closed_at ? (
                      <button onClick={() => turn(c, false)}>Mở lại thiệp</button>
                    ) : (
                      <button className="danger" onClick={() => turn(c, true)}>
                        Hủy link
                      </button>
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })}
        {cards && !shown.length && <p className="muted">{q ? "Không tìm thấy thiệp nào." : "Chưa có thiệp nào."}</p>}
      </div>
      {pager}
    </section>
  );
};

export default FreePage;
