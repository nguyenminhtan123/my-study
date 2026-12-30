import { FormEvent, ReactNode, useEffect, useState } from "react";

import { explain, rpc } from "../api";
import { SOCIAL } from "../plan";
import { CardKey, MyCard, keepAll } from "./store";
import { Header, Link, go } from "./ui";

/** "0901234567" → "0901 234 567" */
export const spaced = (phone: string) => phone.replace(/^(\d{4})(\d{3})(\d{3})$/, "$1 $2 $3");

export const SOCIAL_NAME = { google: "Google", zalo: "Zalo" };
const LOGO = {
  google: (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  ),
  zalo: <b aria-hidden="true">Zalo</b>,
};

/** Google refuses to log anyone in inside the browser of another app. */
const inApp = () => /Zalo|FBAN|FBAV|FB_IAB|Instagram|BytedanceWebview|musical_ly|TikTok|; wv\)/i.test(navigator.userAgent);

/** Google, Zalo. `card`: the one to put in the account; without it, logging in. */
const Social = ({ card }: { card?: CardKey }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ways = SOCIAL.filter((s) => s !== "google" || !inApp());
  if (!SOCIAL.length) return null;
  const leave = async (by: string) => {
    setBusy(true);
    setError("");
    const r = await fetch("/api/vao", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ by, ...card }) })
      .then((res) => (res.ok ? (res.json() as Promise<{ to: string }>) : null))
      .catch(() => null);
    if (r) return location.assign(r.to);
    setError("Chưa mở được trang đăng nhập. Vui lòng thử lại, hoặc dùng số điện thoại.");
    setBusy(false);
  };
  return (
    <div className="social">
      {ways.length > 0 && <p className="or">hoặc tiếp tục với</p>}
      <div>
        {ways.map((by) => (
          <button key={by} type="button" className={by} aria-label={`Tiếp tục với ${SOCIAL_NAME[by]}`} disabled={busy} onClick={() => leave(by)}>
            {LOGO[by]}
          </button>
        ))}
      </div>
      {ways.length < SOCIAL.length && !card && <p className="note">Để đăng nhập bằng Google, vui lòng mở trang này bằng Chrome hoặc Safari.</p>}
      {error && <p role="alert" className="error">{error}</p>}
    </div>
  );
};

/** Phone number and password. `send` returns what went wrong, or nothing. */
export const AccountForm = ({ action, fresh, card, phone: known = "", send, children }: {
  action: string;
  /** the card being put in an account */
  card?: CardKey;
  /** choosing a password, not giving one */
  fresh?: boolean;
  phone?: string;
  send: (phone: string, pass: string) => Promise<string | void>;
  children?: ReactNode;
}) => {
  const [phone, setPhone] = useState(known);
  const [pass, setPass] = useState("");
  const [seen, setSeen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "").replace(/^(0084|84)/, "0");
    if (!/^0[35789]\d{8}$/.test(digits)) return setError("Số điện thoại cần đủ 10 số, bắt đầu bằng 0.");
    if (fresh && pass.length < 6) return setError("Mật khẩu cần ít nhất 6 ký tự.");
    if (!pass) return setError("Vui lòng nhập mật khẩu.");
    setError("");
    setBusy(true);
    const wrong = await send(digits, pass).catch(explain);
    // when it went well the page has moved on
    if (wrong) {
      setError(wrong);
      setBusy(false);
    }
  };
  return (
    <form className="account" onSubmit={submit} noValidate>
      <label className="field">
        <span>Số điện thoại</span>
        <input type="tel" name="username" autoComplete="username" inputMode="tel" maxLength={16} placeholder="0901 234 567" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </label>
      <label className="field">
        <span>{fresh ? "Mật khẩu (ít nhất 6 ký tự)" : "Mật khẩu hoặc mã chuyển khoản"}</span>
        <input type={seen ? "text" : "password"} name="password" autoComplete={fresh ? "new-password" : "current-password"} maxLength={64} autoCapitalize="none" value={pass} onChange={(e) => setPass(e.target.value)} />
      </label>
      <label className="see">
        <input type="checkbox" checked={seen} onChange={(e) => setSeen(e.target.checked)} />
        Hiện mật khẩu
      </label>
      {error && <p role="alert" className="error">{error}</p>}
      <button type="submit" className="btn main" disabled={busy}>
        {busy ? "Vui lòng đợi" : action}
      </button>
      <Social card={card} />
      {children}
    </form>
  );
};

const WAIT = "Đã nhập sai nhiều lần. Vui lòng thử lại sau 15 phút.";

/** Puts a card in an account, made on the spot if the number is new. */
export const join = async (card: { code: string; key: string }, phone: string, pass: string) => {
  const said = await rpc<"ok" | "wrong" | "wait">("free_account", { p_code: card.code, p_key: card.key, p_phone: phone, p_pass: pass });
  if (said === "wait") return WAIT;
  if (said === "wrong") return "Số điện thoại này đã có tài khoản. Vui lòng nhập đúng mật khẩu đã đặt.";
};

const enter = (cards: MyCard[]) => {
  keepAll(cards);
  go(cards.length === 1 ? `/?sua=${cards[0].code}#${cards[0].key}` : "/#thiep-cua-ban", true);
};

/** Back from Google or Zalo with the cards after the #: done before the page is drawn. */
export const arrive = () => {
  if (new URLSearchParams(location.search).get("vao") !== "xong") return;
  try {
    enter(JSON.parse(decodeURIComponent(location.hash.slice(1))) as MyCard[]);
  } catch {
    go("/?vao=loi", true);
  }
};

/** "/?vao=1": back to one's cards from any device. */
const LoginPage = ({ said }: { said: string }) => {
  useEffect(() => {
    const before = document.title;
    document.title = "Đăng nhập · Thiệp Cưới Nhà Tee";
    return () => {
      document.title = before;
    };
  }, []);
  return (
    <>
      <Header />
      <main className="manage login">
        <h1>Đăng nhập</h1>
        <p className="lead">Dùng tài khoản đã chọn khi thanh toán để mở lại thiệp của hai bạn.</p>
        {said === "trong" && <p role="alert" className="error">Tài khoản này chưa lưu thiệp nào. Vui lòng chọn tài khoản khác, hoặc dùng số điện thoại.</p>}
        {said === "loi" && <p role="alert" className="error">Chưa đăng nhập được. Vui lòng thử lại.</p>}
        <AccountForm
          action="Đăng nhập"
          send={async (phone, pass) => {
            const r = await rpc<{ said: "ok" | "wrong" | "wait"; cards?: MyCard[] }>("free_login", { p_phone: phone, p_pass: pass });
            if (r.said === "wait") return WAIT;
            if (r.said === "wrong") return "Số điện thoại hoặc mật khẩu chưa đúng.";
            const cards = r.cards ?? [];
            if (!cards.length) return "Tài khoản này chưa có thiệp nào.";
            enter(cards);
          }}
        />
        <p className="note">
          Quên mật khẩu: nhập mã chuyển khoản, gồm chữ TC và 8 số, có trong lịch sử giao dịch của ngân hàng hoặc MoMo khi hai bạn thanh toán.
        </p>
        <p className="note">
          Thiệp đang dùng thử chưa có tài khoản. Vui lòng mở lại trên trình duyệt đã tạo thiệp, hoặc dùng link quản lý đã lưu.{" "}
          <Link href="/">Về trang chủ</Link>
        </p>
      </main>
    </>
  );
};

export default LoginPage;
