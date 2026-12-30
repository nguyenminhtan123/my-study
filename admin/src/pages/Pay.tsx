import { FormEvent, useEffect, useState } from "react";

import { supabase } from "../supabase";

// where SePay tells the site that money came in (web/api/pay.js)
const HOOK = "https://thiepcuoinhatee.pages.dev/api/pay";

// banks SePay reads by itself for a personal account, with their NAPAS number, which the QR needs
const BANKS: Record<string, string> = {
  ACB: "970416",
  MB: "970422",
  VPBank: "970432",
  TPBank: "970423",
  VietinBank: "970415",
  BIDV: "970418",
  Sacombank: "970403",
  OCB: "970448",
  MSB: "970426",
  KienlongBank: "970452",
};

interface Plan {
  starts_at: string | null;
  price: number;
  trial_days: number;
  bank: string | null;
  account: string | null;
  holder: string | null;
  hook_hash: string | null;
}
interface Payment {
  id: string;
  pay_code: string;
  code: string | null;
  amount: number;
  at: string;
}

const money = (n: number) => `${n.toLocaleString("vi-VN")}đ`;
const time = (iso: string) => new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" });
/** as banks print a name: capitals, no accents */
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "D").toUpperCase();

/** the same as free_hash in the database, which keeps only this of the key */
const hash = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const newKey = () => [...crypto.getRandomValues(new Uint8Array(20))].map((b) => b.toString(16).padStart(2, "0")).join("");

const Copy = ({ text }: { text: string }) => {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard.writeText(text).then(() => {
          setDone(true);
          window.setTimeout(() => setDone(false), 1500);
        })
      }
    >
      {done ? "Đã chép" : "Chép"}
    </button>
  );
};

/** Where the money of the public site goes, and the key SePay proves itself with. */
const PayPage = () => {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [bank, setBank] = useState("ACB");
  const [account, setAccount] = useState("");
  const [holder, setHolder] = useState("");
  const [key, setKey] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    const [p, m] = await Promise.all([
      supabase.from("free_plan").select("starts_at, price, trial_days, bank, account, holder, hook_hash").single(),
      supabase.from("free_payments").select("id, pay_code, code, amount, at").order("at", { ascending: false }).limit(30),
    ]);
    if (p.error || m.error) return void setError((p.error ?? m.error)!.message);
    setPlan(p.data);
    setPayments(m.data);
    return p.data as Plan;
  };
  useEffect(() => {
    load().then((p) => {
      if (!p?.account) return;
      setBank(p.bank ?? "ACB");
      setAccount(p.account);
      setHolder(p.holder ?? "");
    });
  }, []);

  const change = async (what: object) => {
    setError("");
    // asks for the row back: a change the database refuses quietly would otherwise look saved
    const { error } = await supabase.from("free_plan").update(what).eq("one", true).select("one").single();
    if (error) setError(`Chưa lưu được: ${error.message}`);
    else await load();
    return !error;
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const name = plain(holder).trim().replace(/\s+/g, " ");
    if (!(await change({ bank, bin: BANKS[bank], account, holder: name }))) return;
    setHolder(name);
    setSaved(true);
  };

  const makeKey = async () => {
    if (plan?.hook_hash && !window.confirm("Tạo khóa mới? Khóa cũ hết dùng ngay, bạn phải dán khóa mới vào SePay.")) return;
    const k = newKey();
    if (await change({ hook_hash: await hash(k) })) setKey(k);
  };

  if (!plan) return error ? <p className="error">{error}</p> : <p className="muted">Đang tải…</p>;
  return (
    <section className="pay">
      <h2>Thanh toán</h2>
      <p className="small">
        {plan.starts_at ? (
          <>
            <b className="ok">Đang thu tiền</b> từ {time(plan.starts_at)}: {money(plan.price)} sau {plan.trial_days} ngày dùng thử.
          </>
        ) : (
          <>
            <b>Chưa bật thu tiền.</b> Điền ở đây chưa ảnh hưởng gì tới khách.
          </>
        )}
      </p>
      {error && <p className="error">{error}</p>}

      <form className="card" onSubmit={save} onChange={() => setSaved(false)}>
        <h3>1. Tài khoản nhận tiền</h3>
        <label>
          Ngân hàng
          <select value={bank} onChange={(e) => setBank(e.target.value)}>
            {Object.keys(BANKS).map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </label>
        <label>
          Số tài khoản
          <input value={account} onChange={(e) => setAccount(e.target.value.replace(/\s/g, ""))} pattern="[0-9A-Za-z]{4,19}" title="4 đến 19 chữ số" autoComplete="off" required />
        </label>
        <label>
          Tên chủ tài khoản
          <input value={holder} onChange={(e) => setHolder(e.target.value)} autoCapitalize="characters" autoComplete="off" required />
        </label>
        <div className="row">
          <button className="primary">Lưu</button>
          {saved && <span className="ok small">Đã lưu</span>}
        </div>
      </form>

      <div className="card">
        <h3>2. Nối với SePay</h3>
        <p className="small">
          Trên my.sepay.vn mở <b>Webhooks</b>, bấm <b>Thêm webhook</b>, rồi điền:
        </p>
        <ul className="small">
          <li>
            Sự kiện: <b>Có tiền vào</b>
          </li>
          <li>
            URL: <span className="code">{HOOK}</span> <Copy text={HOOK} />
          </li>
          <li>Tài khoản ngân hàng: tài khoản ở mục 1, không lọc gì thêm</li>
          <li>
            Bảo mật: <b>API Key</b>, dán khóa dưới đây
          </li>
          <li>
            Bật <b>Tự động gửi lại khi server trả lỗi</b>
          </li>
        </ul>
        {key ? (
          <>
            <p>
              <span className="code">{key}</span> <Copy text={key} />
            </p>
            <p className="small warn">Khóa chỉ hiện một lần. Dán vào SePay xong rồi mới rời trang này, và không gửi cho ai.</p>
          </>
        ) : (
          <div className="row">
            <button type="button" className={plan.hook_hash ? "" : "primary"} onClick={makeKey}>
              {plan.hook_hash ? "Tạo khóa mới" : "Tạo khóa"}
            </button>
            {plan.hook_hash && <span className="muted small">Đã có khóa.</span>}
          </div>
        )}
      </div>

      <div className="card">
        <h3>3. Tiền đã vào</h3>
        <p className="muted small">Chỉ ghi các khoản có mã thiệp (TC và 8 số) trong nội dung chuyển khoản.</p>
        {payments.map((m) => (
          <p key={m.id} className="small">
            <b>{money(m.amount)}</b> · {time(m.at)} · {m.pay_code}
            {!m.code && <span className="warn"> · không thấy thiệp có mã này</span>}
          </p>
        ))}
        {!payments.length && <p className="small">Chưa có khoản nào.</p>}
      </div>
    </section>
  );
};

export default PayPage;
