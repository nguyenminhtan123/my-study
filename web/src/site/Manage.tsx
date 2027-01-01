import { useEffect, useState } from "react";

import { explain, removeFiles, rpc } from "../api";
import Editor from "./Editor";
import { Form, blanksOf, filled, formFromCard } from "./form";
import { forgetMine } from "../slide/mine";
import Pay, { PayInfo } from "./Pay";
import { SOCIAL_NAME, spaced } from "./Account";
import { CardKey, forgetCard, logOut, loggedIn, markSaved, rememberCard, saveToAccount } from "./store";
import { money } from "../plan";
import { CopyButton, Header, Link, Sheet, go } from "./ui";

interface Rsvp {
  name: string;
  attending: boolean;
  party: number;
  side: "groom" | "bride" | null;
  message: string | null;
  at: string;
}

const day = (iso: string) => new Date(iso).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });

// Opens in Excel with Vietnamese intact. A leading = + - @ would run as a formula there, so it gets a quote.
const toCsv = (rows: Rsvp[]) => {
  const cell = (v: string | number) => {
    const s = String(v);
    return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  };
  const body = rows.map((r) => [
    r.name,
    r.attending ? "Có" : "Không",
    r.attending ? r.party : 0,
    r.side === "bride" ? "Cô dâu" : r.side === "groom" ? "Chú rể" : "",
    r.message ?? "",
    day(r.at),
  ]);
  return `\ufeff${[["Tên", "Tham dự", "Số người", "Khách của", "Lời chúc", "Ngày gửi"], ...body]
    .map((r) => r.map(cell).join(","))
    .join("\r\n")}`;
};

const namesOf = (f: Form) => {
  const { groom, bride } = filled(f);
  return `${groom} & ${bride}`;
};

const ManagePage = ({ card, back }: { card: CardKey; /** from Google or Zalo: "qr" when the card is in the account, "loi" when it failed */ back: string }) => {
  const [form, setForm] = useState<Form | null>(null);
  const [draft, setDraft] = useState<Form | null>(null);
  const [rsvps, setRsvps] = useState<Rsvp[]>([]);
  const [closes, setCloses] = useState("");
  const [due, setDue] = useState("");
  const [views, setViews] = useState(0);
  const [pay, setPay] = useState<PayInfo | null>(null);
  const [phone, setPhone] = useState("");
  const [social, setSocial] = useState<"" | keyof typeof SOCIAL_NAME>("");
  const [error, setError] = useState("");
  /** the link being copied while the card is not paid for */
  const [asking, setAsking] = useState("");
  /** "pay now" pressed there: opens the payment again each time */
  const [payNow, setPayNow] = useState(0);
  const [guests, setGuests] = useState("");

  const load = () =>
    rpc<{ template_id: string; data: Parameters<typeof formFromCard>[1]; expires_at: string; due?: string | null; views?: number; phone?: string | null; social?: keyof typeof SOCIAL_NAME | "" | null; pay?: PayInfo | null; rsvps: Rsvp[] }>(
      "free_manage",
      { p_code: card.code, p_key: card.key },
    ).then(
      (row) => {
        const f = formFromCard(row.template_id, row.data);
        setForm(f);
        setRsvps(row.rsvps);
        setCloses(day(row.expires_at));
        setDue(row.due ? day(row.due) : "");
        setViews(row.views ?? 0);
        setPay(row.pay ?? null);
        setPhone(row.phone ?? "");
        setSocial(row.social || "");
        // opened from the edit link on another phone: keep it there too
        rememberCard({ ...card, names: namesOf(f) });
      },
      (e) => setError(explain(e)),
    );
  useEffect(() => {
    if (back === "qr") markSaved(card.code);
    // made while logged in: into the account first, so that paying does not ask for one
    Promise.race([saveToAccount(card.code), new Promise((ok) => setTimeout(ok, 5000))]).then(load);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // changes to a card that is already online are not kept as a draft
  useEffect(() => {
    if (!draft) return undefined;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", ask);
    return () => removeEventListener("beforeunload", ask);
  }, [draft]);

  if (!form) {
    return (
      <>
        <Header />
        <main className="manage">
          <p className={error ? "error" : "note"}>{error || "Đang mở thiệp…"}</p>
          {error && (
            <p className="row">
              <Link className="btn main" href="/?vao=1">
                Đăng nhập
              </Link>
              <Link className="btn" href="/">
                Về trang chủ
              </Link>
            </p>
          )}
        </main>
      </>
    );
  }

  if (draft) {
    return (
      <>
        <Header>
          <span className="note">Đang sửa thiệp đã gửi</span>
        </Header>
        <Editor
          form={draft}
          card={card}
          action="Lưu thay đổi"
          onChange={(f) => setDraft(f)}
          onCancel={() => setDraft(null)}
          onDone={() => {
            setDraft(null);
            window.scrollTo(0, 0);
            load();
          }}
        />
      </>
    );
  }

  const blanks = blanksOf(form);
  const link = `${location.origin}/t/${card.code}`;
  const slide = `${location.origin}/slide/${card.code}`;
  const editLink = `${location.origin}/?sua=${card.code}#${card.key}`;
  const names = guests.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 300);
  const coming = rsvps.filter((r) => r.attending);
  const people = coming.reduce((n, r) => n + r.party, 0);

  const trial = !!pay?.trial_ends && !pay.paid_at;
  const guestLink = (text: string, label = "Sao chép") =>
    trial ? (
      <button type="button" className="btn small" onClick={() => setAsking(text)}>
        {label}
      </button>
    ) : (
      <CopyButton text={text} label={label} />
    );

  const remove = async () => {
    const paid = pay?.paid_at ? " Thiệp đã thanh toán, xóa rồi không khôi phục được." : "";
    if (!window.confirm(`Xóa hẳn thiệp này cùng ảnh và lời chúc? Khách mời sẽ không mở được link nữa.${paid}`)) return;
    try {
      const files = await rpc<string[]>("free_delete", { p_code: card.code, p_key: card.key });
      await removeFiles(files);
      forgetCard(card.code);
      forgetMine(card.code);
      go("/", true);
    } catch (e) {
      setError(explain(e));
    }
  };

  const download = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([toCsv(rsvps)], { type: "text/csv;charset=utf-8" }));
    a.download = `khach-moi-${card.code}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <>
      <Header />
      <main className="manage">
        <h1>Thiệp của {namesOf(form)}</h1>
        <p className="lead">
          {pay?.locked ? "Thiệp và slide đang tạm khóa" : trial ? "Thiệp và slide đã tạo xong, chưa kích hoạt" : "Thiệp và slide đã sẵn sàng"}
          {views > 0 && `, khách đã mở ${views} lần`}.{!pay?.trial_ends && ` Thiệp tự đóng vào ngày ${closes}.`}
        </p>
        {pay && <Pay key={payNow} card={card} pay={pay} phone={phone} social={social} back={payNow ? "1" : back} closes={closes} onPhone={setPhone} onPaid={load} />}
        {asking && pay && (
          <Sheet label="Kích hoạt thiệp" onClose={() => setAsking("")}>
            <div className="pay">
              <h2>Kích hoạt trước khi gửi khách</h2>
              <p className="lead">
                Thiệp chưa kích hoạt. Khách mời mở link sẽ thấy thông báo "Bản xem thử", chưa gửi được mừng cưới và xác nhận tham dự.
              </p>
              <button
                type="button"
                className="btn main"
                onClick={() => {
                  setAsking("");
                  setPayNow((n) => n + 1);
                }}
              >
                Kích hoạt {money(pay.price)}
              </button>
              <CopyButton text={asking} label="Sao chép link xem thử" />
              <button type="button" className="btn" onClick={() => setAsking("")}>
                Để sau
              </button>
            </div>
          </Sheet>
        )}
        {blanks.length > 0 && (
          <div className="sample">
            <p>
              <b>Đang dùng dữ liệu mẫu:</b> {blanks.map((b) => b.label).join(", ")}. Vui lòng thay bằng thông tin thật trước khi
              gửi khách.{due && ` Nếu tên và ngày cưới vẫn chưa điền thật, link tự hủy vào ngày ${due}.`}
            </p>
            <button type="button" className="btn small" onClick={() => setDraft(form)}>
              Điền thông tin
            </button>
          </div>
        )}

        <section className="part">
          <h2>Link gửi khách mời</h2>
          <div className="linkbox">
            <a href={link} target="_blank" rel="noreferrer">
              {link}
            </a>
            {guestLink(link)}
          </div>
          <div className="row">
            <a className="btn" href={link} target="_blank" rel="noreferrer">
              Mở thiệp
            </a>
            <button type="button" className="btn" onClick={() => setDraft(form)}>
              Sửa thiệp
            </button>
          </div>
        </section>

        <section className="part">
          <h2>Slide cưới</h2>
          <p className="lead">
            Ảnh cưới của hai bạn chạy có nhạc suốt buổi tiệc, cùng kiểu với mẫu thiệp. Mở slide để thêm đến 200 ảnh và
            nhiều bài nhạc, sau đó trình chiếu trực tiếp hoặc tải về video MP4.
          </p>
          <div className="row">
            <a className="btn main" href={slide} target="_blank" rel="noreferrer">
              Mở slide
            </a>
            <CopyButton text={slide} label="Sao chép link slide" />
          </div>
        </section>

        <section className="part keep">
          <h2>{phone || social ? "Mở lại trên thiết bị khác" : "Giữ lại link quản lý"}</h2>
          {phone || social ? (
            <>
              <p>
                Chọn Đăng nhập ở trang chủ, rồi{" "}
                {phone && (
                  <>
                    nhập số <b>{spaced(phone)}</b> và mật khẩu đã đặt
                  </>
                )}
                {phone && social && ", hoặc "}
                {social && (
                  <>
                    chọn <b>{SOCIAL_NAME[social]}</b>
                  </>
                )}
                .
                {phone && pay?.paid_at && (
                  <>
                    {" "}
                    Nếu quên mật khẩu, nhập mã chuyển khoản <b>{pay.code}</b> thay cho mật khẩu.
                  </>
                )}
              </p>
              <p>Hai bạn cũng có thể dùng link quản lý. Không gửi link này cho khách: ai có link đều sửa được thiệp.</p>
            </>
          ) : (
            <p>
              Thiệp được lưu trên trình duyệt này. Để mở ở thiết bị khác, hai bạn cần link quản lý, nên lưu lại trong Zalo của mình. Không
              gửi cho khách: ai có link này đều sửa được thiệp.
            </p>
          )}
          <CopyButton text={editLink} label="Sao chép link quản lý" />
        </section>

        <section className="part">
          <h2>Link ghi tên từng khách</h2>
          <label className="field">
            <span>Tên khách, mỗi người một dòng</span>
            <textarea
              rows={3}
              value={guests}
              onChange={(e) => setGuests(e.target.value)}
              placeholder={"Anh Tuấn và gia đình\nEm Hiền"}
            />
            <small>Tên hiện ở phần kính mời trên thiệp. Danh sách này không được lưu lại.</small>
          </label>
          {names.length > 0 && (
            <ul className="guests">
              {names.map((n, i) => (
                <li key={`${n}-${i}`}>
                  <span>{n}</span>
                  {guestLink(`${link}?khach=${encodeURIComponent(n)}`, "Chép link")}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="part">
          <h2>Khách trả lời</h2>
          {rsvps.length === 0 ? (
            <p className="lead">Chưa có ai trả lời. Khi khách xác nhận tham dự trên thiệp, câu trả lời hiện ở đây.</p>
          ) : (
            <>
              <p className="lead">
                {coming.length} khách sẽ đến ({people} người), {rsvps.length - coming.length} khách không đến được.
              </p>
              <ul className="answers">
                {rsvps.map((r, i) => (
                  <li key={i}>
                    <b>{r.name}</b>
                    <span>
                      {r.attending ? `Sẽ đến, ${r.party} người` : "Không đến được"}
                      {r.side && ` · khách của ${r.side === "bride" ? "cô dâu" : "chú rể"}`}
                    </span>
                    {r.message && <p>{r.message}</p>}
                  </li>
                ))}
              </ul>
              <button type="button" className="btn" onClick={download}>
                Tải danh sách (mở bằng Excel)
              </button>
            </>
          )}
        </section>

        {error && <p className="error">{error}</p>}
        <div className="row end">
          <Link href="/">Về trang mẫu thiệp</Link>
          {(phone || social) && (
            <button
              type="button"
              className="btn"
              onClick={async () => {
                if (loggedIn()) await logOut();
                forgetCard(card.code);
                go("/", true);
              }}
            >
              Đăng xuất
            </button>
          )}
          <button type="button" className="btn danger" onClick={remove}>
            Xóa thiệp
          </button>
        </div>
      </main>
    </>
  );
};

export default ManagePage;
