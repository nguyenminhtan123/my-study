import { useEffect, useState } from "react";

import { rpc } from "../api";
import { money } from "../plan";
import { visit } from "../track";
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

const PaySheet = ({ card, pay, onPaid, onClose }: { card: CardKey; pay: PayInfo; onPaid: () => void; onClose: () => void }) => {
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
        <p className="lead">{wide ? "Quét bằng app ngân hàng hoặc MoMo." : "Lưu ảnh QR rồi chọn ảnh đó trong app ngân hàng hoặc MoMo, hoặc dùng máy khác để quét."}</p>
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
              <small>Giữ đúng nội dung này để thiệp tự mở</small>
            </dd>
            <CopyButton text={code} />
          </div>
        </dl>
        <p className="pay-wait" role="status">
          Đang chờ tiền vào. Thiệp tự mở ngay khi nhận được, bạn không cần báo lại.
        </p>
        <button type="button" className="btn" onClick={onClose}>
          Để sau
        </button>
      </div>
    </Sheet>
  );
};

/** On the couple's page: how long the free days last, and the way to keep the card. */
const Pay = ({ card, pay, closes, onPaid }: { card: CardKey; pay: PayInfo; closes: string; onPaid: () => void }) => {
  const [open, setOpen] = useState(false);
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
    <div className={pay.locked ? "sample locked" : "sample"}>
      <p>
        <b>{pay.locked ? "Thiệp đã hết thời gian dùng thử." : `Dùng thử còn ${left(pay.trial_ends)}.`}</b>{" "}
        {pay.locked
          ? `Khách mời tạm thời không mở được. Thanh toán ${money(pay.price)} là thiệp mở lại ngay, thông tin và ảnh vẫn còn đủ.`
          : `Thanh toán ${money(pay.price)} một lần để bỏ dòng "Bản dùng thử", tải được video slide và giữ thiệp đến ngày ${closes}.`}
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
      {open && (
        <PaySheet
          card={card}
          pay={pay}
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
