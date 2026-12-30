import { FormEvent, ReactNode, useEffect, useState } from "react";

import { explain, rpc } from "../api";
import { MyCard, keepAll } from "./store";
import { Header, Link, go } from "./ui";

/** "0901234567" → "0901 234 567" */
export const spaced = (phone: string) => phone.replace(/^(\d{4})(\d{3})(\d{3})$/, "$1 $2 $3");

/** Phone number and password. `send` returns what went wrong, or nothing. */
export const AccountForm = ({ action, fresh, phone: known = "", send, children }: {
  action: string;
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
        <span>Mật khẩu{fresh && " (ít nhất 6 ký tự)"}</span>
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

/** "/?vao=1": back to one's cards from any device. */
const LoginPage = () => {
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
        <p className="lead">Nhập số điện thoại và mật khẩu đã đặt khi thanh toán để mở lại thiệp của hai bạn.</p>
        <AccountForm
          action="Đăng nhập"
          send={async (phone, pass) => {
            const r = await rpc<{ said: "ok" | "wrong" | "wait"; cards?: MyCard[] }>("free_login", { p_phone: phone, p_pass: pass });
            if (r.said === "wait") return WAIT;
            if (r.said === "wrong") return "Số điện thoại hoặc mật khẩu chưa đúng.";
            const cards = r.cards ?? [];
            if (!cards.length) return "Tài khoản này chưa có thiệp nào.";
            keepAll(cards);
            go(cards.length === 1 ? `/?sua=${cards[0].code}#${cards[0].key}` : "/#thiep-cua-ban", true);
          }}
        />
        <p className="note">
          Thiệp đang dùng thử chưa có tài khoản. Vui lòng mở lại trên trình duyệt đã tạo thiệp, hoặc dùng link quản lý đã lưu.{" "}
          <Link href="/">Về trang chủ</Link>
        </p>
      </main>
    </>
  );
};

export default LoginPage;
