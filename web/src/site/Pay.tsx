import { useEffect, useState } from "react";

import { rpc } from "../api";
import { money } from "../plan";
import { visit } from "../track";
import { AccountForm, SOCIAL_NAME, join, spaced } from "./Account";
import { managePath } from "./paths";
import { CardKey } from "./store";
import { CopyButton, Sheet, useWide } from "./ui";
import type { Transfer } from "./vietqr";

/** `pay` of free_manage: null on a card that is free for good */
export interface PayInfo {
  paid_at: string | null;
  trial_ends: string | null;
  locked: boolean;
  price: number;
  /** what has come in so far */
  got: number;
  bank: string;
  bin: string;
  account: string;
  holder: string;
  code: string;
}

/** "còn 5 ngày", "còn 3 giờ" */
export const left = (iso: string) => {
  const hours = Math.max(1, Math.ceil((new Date(iso).getTime() - Date.now()) / 3600_000));
  return hours > 24 ? `${Math.ceil(hours / 24)} ngày` : `${hours} giờ`;
};

/** First step of paying: a way back to the card from any device. */
const AccountSheet = ({ card, pay, phone, failed, onDone, onClose }: { card: CardKey; pay: PayInfo; phone: string; failed: boolean; onDone: (phone: string) => void; onClose: () => void }) => (
  <Sheet label="Tạo tài khoản" onClose={onClose} cross>
    <div className="pay">
      <h2>Lưu thiệp vào tài khoản</h2>
      <p className="lead">Để mở lại thiệp trên mọi thiết bị.</p>
      {failed && <p role="alert" className="error">Chưa kết nối được tài khoản. Vui lòng thử lại, hoặc dùng số điện thoại.</p>}
      <AccountForm
        action={`Tiếp tục thanh toán ${money(Math.max(1000, pay.price - pay.got))}`}
        fresh
        card={card}
        phone={phone}
        send={async (number, pass) => {
          const wrong = await join(card, number, pass);
          if (wrong) return wrong;
          onDone(number);
        }}
      />
    </div>
  </Sheet>
);

const PaySheet = ({ card, pay, name, onPhone, onPaid, onClose }: {
  card: CardKey;
  pay: PayInfo;
  /** what the couple logs in with */
  name: string;
  /** the number was wrong */
  onPhone: () => void;
  onPaid: () => void;
  onClose: () => void;
}) => {
  const [got, setGot] = useState(pay.got);
  const [qr, setQr] = useState({ shown: "", kept: "" });
  const wide = useWide();
  const amount = Math.max(1000, pay.price - got);
  const { bin, bank, account, holder, code } = pay;

  useEffect(() => {
    let gone = false;
    const to: Transfer = { bin, bank, account, holder, amount, code };
    import("./vietqr").then(({ qrPicture }) => {
      // the one to keep says what it is for
      if (!gone) setQr({ shown: qrPicture(to, []), kept: qrPicture(to, [money(amount), `${bank} · ${account}`, holder, `Nội dung: ${code}`]) });
    });
    return () => {
      gone = true;
    };
  }, [bin, bank, account, holder, amount, code]);

  // the bank tells the site within seconds; asked again at once when the person comes back from the bank app
  useEffect(() => {
    let t = 0;
    let gone = false;
    const ask = async () => {
      window.clearTimeout(t);
      if (document.hidden) return;
      const s = await rpc<{ paid: boolean; got: number }>("free_pay_state", { p_code: card.code, p_key: card.key }).catch(() => null);
      if (gone) return;
      if (s?.paid) return void onPaid();
      if (s) setGot(s.got);
      t = window.setTimeout(ask, 4000);
    };
    ask();
    document.addEventListener("visibilitychange", ask);
    return () => {
      gone = true;
      window.clearTimeout(t);
      document.removeEventListener("visibilitychange", ask);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card.code, card.key]);

  return (
    <Sheet label="Thanh toán" onClose={onClose} cross>
      <div className="pay by-qr">
        <h2>Thanh toán {money(amount)}</h2>
        {got > 0 && <p className="lead">Đã nhận {money(got)}, còn thiếu {money(amount)}.</p>}
        <div className="pay-qr">{qr.shown && <img src={qr.shown} alt={`Mã QR chuyển ${money(amount)} tới ${bank}, số tài khoản ${account}, nội dung ${code}`} />}</div>
        <dl>
          <dt>{bank}</dt>
          <dd>
            {account}
            <CopyButton icon text={account} label="Sao chép số tài khoản" />
          </dd>
          <dt>Nội dung</dt>
          <dd>
            {code}
            <CopyButton icon text={code} label="Sao chép nội dung chuyển khoản" />
          </dd>
        </dl>
        {qr.kept && !wide && (
          <a className="btn main" href={qr.kept} download={`thanh-toan-${code}.png`}>
            Lưu ảnh QR
          </a>
        )}
        <p className="lead" role="status">
          {wide ? "Quét bằng ứng dụng ngân hàng hoặc MoMo." : "Lưu ảnh, rồi chọn trong ứng dụng ngân hàng hoặc MoMo."}
          <br />
          Thiệp tự kích hoạt khi nhận được tiền.
        </p>
        <p className="who note">
          Lưu vào tài khoản {name}
          <button type="button" onClick={onPhone}>
            Đổi
          </button>
        </p>
      </div>
    </Sheet>
  );
};

/** On the couple's page: the button that turns the card on, and what it opens. */
const Pay = ({ card, pay, main, phone, social, back, onPhone, onPaid }: {
  card: CardKey;
  pay: PayInfo;
  /** it is the next thing to do */
  main: boolean;
  /** the account the card is in, "" when none */
  phone: string;
  social: "" | keyof typeof SOCIAL_NAME;
  back: string;
  onPhone: (phone: string) => void;
  onPaid: () => void;
}) => {
  const [open, setOpen] = useState(!!back && !pay.paid_at);
  const name = phone ? spaced(phone) : social && SOCIAL_NAME[social];
  // the address is for coming back once, not for a reload
  useEffect(() => {
    if (back) history.replaceState(null, "", managePath(card));
  }, []);
  const [editing, setEditing] = useState(back === "failed");
  return (
    <>
      <button
        type="button"
        className={main ? "btn main" : "btn"}
        onClick={() => {
          visit("/thanh-toan");
          setOpen(true);
        }}
      >
        Kích hoạt {money(pay.price)}
      </button>
      {open && (!name || editing) && (
        <AccountSheet
          card={card}
          pay={pay}
          phone={phone}
          failed={back === "failed"}
          onDone={(number) => {
            onPhone(number);
            setEditing(false);
          }}
          onClose={() => {
            setOpen(false);
            setEditing(false);
          }}
        />
      )}
      {open && name && !editing && (
        <PaySheet
          card={card}
          pay={pay}
          name={name}
          onPhone={() => setEditing(true)}
          onClose={() => setOpen(false)}
          onPaid={() => {
            visit("/thanh-toan-xong");
            setOpen(false);
            onPaid();
          }}
        />
      )}
    </>
  );
};

export default Pay;
