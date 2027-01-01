import { useEffect, useMemo, useState } from "react";

import { Card, Payment, STATE, findCards, getCards, getPayments, isLost, money, names, sortPayment, stateOf, time } from "../free";
import { supabase } from "../supabase";
import { Head, Stats, Thumb, usePages } from "../ui";

interface Plan {
  starts_at: string | null;
  price: number;
  bank: string | null;
  account: string | null;
  holder: string | null;
}

/** Which card a transfer with a wrong code was for. */
const Pick = ({ pay, cards, onPick }: { pay: Payment; cards: Card[]; onPick: (c: Card) => void }) => {
  const [q, setQ] = useState("");
  const found = useMemo(() => findCards(cards.filter((c) => !c.paid_at && c.trial_ends), q).slice(0, 6), [cards, q]);
  return (
    <div className="pick">
      <input
        className="search"
        type="search"
        autoFocus
        aria-label={`Tìm thiệp cho khoản ${money(pay.amount)}`}
        placeholder="Tên cô dâu chú rể, link thiệp"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {found.map((c) => (
        <button key={c.code} type="button" onClick={() => onPick(c)}>
          <Thumb id={c.template_id} />
          <span>
            {names(c)}
            <small>
              {c.pay_code} · {STATE[stateOf(c)].label}
            </small>
          </span>
        </button>
      ))}
      {!found.length && <p className="muted small">Không có thiệp chưa trả tiền nào khớp.</p>}
    </div>
  );
};

/** The money that came in, and the transfers that did not find their card. */
const PayPage = () => {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [picking, setPicking] = useState("");
  const [said, setSaid] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    const [p, m, c] = await Promise.all([
      supabase.from("free_plan").select("starts_at, price, bank, account, holder").single(),
      getPayments(),
      getCards(),
    ]);
    if (p.error) throw new Error(p.error.message);
    setPayments(m);
    setCards(c);
    setPlan(p.data);
  };
  const fail = (e: Error) => setError(e.message);
  useEffect(() => {
    load().catch(fail);
  }, []);

  const byCode = useMemo(() => new Map(cards.map((c) => [c.code, c])), [cards]);
  const lost = payments.filter(isLost);
  const rest = payments.filter((p) => !isLost(p));
  const { shown, pager } = usePages(rest, 10);

  const sort = async (p: Payment, c: Card | null, skip = false) => {
    setError("");
    setSaid("");
    try {
      const did = await sortPayment(p.id, c?.code ?? null, skip);
      setPicking("");
      if (c) setSaid(did === "paid" ? `Đã mở thiệp ${names(c)}.` : `Đã ghi cho ${names(c)}, nhưng chưa đủ tiền nên thiệp chưa mở.`);
      await load();
    } catch (e) {
      fail(e as Error);
    }
  };

  if (!plan) return error ? <p className="error">{error}</p> : <p className="muted">Đang tải…</p>;
  const month = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).slice(0, 7);
  const sum = (rows: Payment[]) => money(rows.reduce((n, p) => n + (p.skipped ? 0 : p.amount), 0));
  return (
    <section>
      <Head title="Tiền" />
      <Stats
        items={[
          { label: "Tháng này", value: sum(payments.filter((p) => month(p.at) === month(new Date().toISOString()))), good: true },
          { label: "Tất cả", value: sum(payments) },
        ]}
      />
      {error && <p className="error">{error}</p>}
      {said && (
        <p className="ok" role="status">
          {said}
        </p>
      )}

      {lost.length > 0 && (
        <div className="card money">
          <h3>Chưa khớp thiệp nào</h3>
          <p className="muted small">Khách ghi sai mã trong nội dung chuyển khoản. Xem tên người chuyển trong app ngân hàng, rồi gán vào đúng thiệp.</p>
          <ul>
            {lost.map((p) => (
              <li key={p.id}>
                <b>{money(p.amount)}</b>
                <span>
                  Khách ghi {p.pay_code}
                  <small>{time(p.at)}</small>
                </span>
                <div className="row">
                  <button className="primary" aria-expanded={picking === p.id} onClick={() => setPicking(picking === p.id ? "" : p.id)}>
                    Gán vào thiệp
                  </button>
                  <button onClick={() => sort(p, null, true)}>Bỏ qua</button>
                </div>
                {picking === p.id && (
                  <Pick
                    pay={p}
                    cards={cards}
                    onPick={(c) => window.confirm(`Ghi ${money(p.amount)} này cho thiệp ${names(c)}?`) && sort(p, c)}
                  />
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="card money">
        <h3>Đã vào</h3>
        <ul>
          {shown.map((p) => {
            const c = p.code ? byCode.get(p.code) : undefined;
            return (
              <li key={p.id}>
                <b className={p.skipped ? "muted" : "ok"}>{money(p.amount)}</b>
                <span>
                  {c ? names(c) : p.skipped ? "Không phải tiền thiệp" : "Thiệp cũ"}
                  <small>
                    {time(p.at)} · {p.pay_code}
                  </small>
                </span>
                {(p.skipped || (c && c.pay_code !== p.pay_code)) && (
                  <button className="link" onClick={() => (p.skipped || window.confirm(`Gỡ ${money(p.amount)} khỏi thiệp ${names(c!)}?`)) && sort(p, null)}>
                    {p.skipped ? "Xem lại" : "Gỡ"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {!rest.length && <p className="muted small">Chưa có khoản nào.</p>}
        {pager}
      </div>

      {plan.account && (
        <div className="card money">
          <h3>Tài khoản nhận tiền</h3>
          <p>
            <b>
              {plan.bank} {plan.account}
            </b>{" "}
            {plan.holder}
          </p>
          <p className="muted small">
            {plan.starts_at ? `Đang thu ${money(plan.price)} mỗi thiệp, thiệp tự mở khi tiền vào.` : "Chưa bật thu tiền."} Tài khoản đã khóa, không ai đổi được từ trang này.
          </p>
        </div>
      )}
    </section>
  );
};

export default PayPage;
