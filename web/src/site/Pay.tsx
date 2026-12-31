import { useEffect, useState } from "react";

import { rpc } from "../api";
import { money } from "../plan";
import { visit } from "../track";
import { AccountForm, SOCIAL_NAME, join, spaced } from "./Account";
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
const left = (iso: string) => {
  const hours = Math.max(1, Math.ceil((new Date(iso).getTime() - Date.now()) / 3600_000));
  return hours > 24 ? `${Math.ceil(hours / 24)} ngày` : `${hours} giờ`;
};

/** First step of paying: a way back to the card from any device. */
const AccountSheet = ({ card, pay, phone, failed, onDone, onClose }: { card: CardKey; pay: PayInfo; phone: string; failed: boolean; onDone: (phone: string) => void; onClose: () => void }) => (
  <Sheet label="Tạo tài khoản" onClose={onClose}>
    <div className="pay">
      <h2>Lưu thiệp vào tài khoản</h2>
      <p className="lead">Hai bạn dùng số điện thoại và mật khẩu này để mở lại thiệp trên mọi thiết bị.</p>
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
      >
        <button type="button" className="btn" onClick={onClose}>
          Để sau
        </button>
      </AccountForm>
      <p className="note">Đã có tài khoản thì nhập đúng mật khẩu đã đặt. Số điện thoại chỉ dùng để đăng nhập và hỗ trợ, không hiển thị trên thiệp.</p>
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
  const [qr, setQr] = useState("");
  const wide = useWide();
  const amount = Math.max(1000, pay.price - got);
  const { bin, bank, account, holder, code } = pay;

  useEffect(() => {
    let gone = false;
    const to: Transfer = { bin, bank, account, holder, amount, code };
    import("./vietqr").then(({ qrPicture }) => !gone && setQr(qrPicture(to, [money(amount), `${bank} · ${account}`, holder, `Nội dung: ${code}`])));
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
    <Sheet label="Thanh toán" onClose={onClose}>
      <div className="pay">
        <h2>Thanh toán {money(amount)}</h2>
        <p className="lead">{wide ? "Quét mã bằng ứng dụng ngân hàng hoặc MoMo." : "Lưu ảnh QR và chọn ảnh trong ứng dụng ngân hàng hoặc MoMo, hoặc quét bằng thiết bị khác."}</p>
        <p className="who">
          Đăng nhập: <b>{name}</b>
          <button type="button" onClick={onPhone}>
            Đổi
          </button>
        </p>
        {got > 0 && <p className="lead">Đã nhận {money(got)}, còn thiếu {money(amount)}.</p>}
        <div className="pay-qr">{qr && <img src={qr} alt={`Mã QR chuyển ${money(amount)} tới ${bank}, số tài khoản ${account}, nội dung ${code}`} />}</div>
        {qr && (
          <a className="btn small" href={qr} download={`thanh-toan-${code}.png`}>
            Lưu ảnh QR
          </a>
        )}
        <dl>
          <div>
            <dt>Số tài khoản</dt>
            <dd>
              {account}
              <small>
                {bank}, {holder}
              </small>
            </dd>
            <CopyButton text={account} />
          </div>
          <div>
            <dt>Nội dung chuyển khoản</dt>
            <dd>
              {code}
              <small>Vui lòng giữ nguyên nội dung này</small>
            </dd>
            <CopyButton text={code} />
          </div>
        </dl>
        <p className="pay-wait" role="status">
          Đang chờ thanh toán. Thiệp được kích hoạt tự động ngay khi hệ thống nhận được tiền.
        </p>
        <button type="button" className="btn" onClick={onClose}>
          Để sau
        </button>
      </div>
    </Sheet>
  );
};

/** On the couple's page: how long the free days last, and the way to keep the card. */
const Pay = ({ card, pay, phone, social, back, closes, onPhone, onPaid }: {
  card: CardKey;
  pay: PayInfo;
  /** the account the card is in, "" when none */
  phone: string;
  social: "" | keyof typeof SOCIAL_NAME;
  back: string;
  closes: string;
  onPhone: (phone: string) => void;
  onPaid: () => void;
}) => {
  const [open, setOpen] = useState(!!back && !pay.paid_at);
  const name = phone ? spaced(phone) : social && SOCIAL_NAME[social];
  // the address is for coming back once, not for a reload
  useEffect(() => {
    if (back) history.replaceState(null, "", `/?sua=${card.code}#${card.key}`);
  }, []);
  const [editing, setEditing] = useState(back === "loi");
  const [thanks, setThanks] = useState(false);
  if (pay.paid_at || !pay.trial_ends) {
    return thanks ? (
      <div className="sample" role="status">
        <p>
          <b>Đã nhận thanh toán, cảm ơn hai bạn.</b> Thiệp và slide mở đến ngày {closes}.
        </p>
      </div>
    ) : null;
  }
  return (
    <div className={pay.locked ? "sample due locked" : "sample due"}>
      <p>
        <b>{pay.locked ? "Thiệp đã hết thời gian xem thử." : `Bản xem thử, còn ${left(pay.trial_ends)}.`}</b>{" "}
        {pay.locked
          ? `Thiệp đang tạm khóa với khách mời, thông tin và ảnh được giữ nguyên. Thiệp hoạt động trở lại ngay sau khi thanh toán ${money(pay.price)}.`
          : `Khách mời mở link sẽ thấy thông báo "Bản xem thử". Thanh toán ${money(pay.price)} một lần để gỡ thông báo, mở phần mừng cưới, xác nhận tham dự, tải video slide và duy trì thiệp đến ngày ${closes}.`}
      </p>
      <button
        type="button"
        className="btn main"
        onClick={() => {
          visit("/thanh-toan");
          setOpen(true);
        }}
      >
        Thanh toán {money(pay.price)}
      </button>
      {open && (!name || editing) && (
        <AccountSheet
          card={card}
          pay={pay}
          phone={phone}
          failed={back === "loi"}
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
            setThanks(true);
            onPaid();
          }}
        />
      )}
    </div>
  );
};

export default Pay;
