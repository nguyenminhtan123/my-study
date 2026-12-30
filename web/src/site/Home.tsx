import { useEffect, useState } from "react";

import { TEMPLATES } from "../../../admin/src/catalog";
import { templateName } from "./form";
import { Draft, loadDraft, myCards } from "./store";
import { PAID, PRICE, TERMS, TRIAL_DAYS, money } from "../plan";
import day from "./art/day.webp";
import phoneOpen from "./art/phone-t34.webp";
import phoneField from "./art/phone-t33.webp";
import phoneLantern from "./art/phone-t28.webp";
import phoneRed from "./art/phone-t26.webp";
import phoneRose from "./art/phone-t32.webp";
import place from "./art/place.webp";
import reply from "./art/reply.webp";
import stage from "./art/stage.webp";
import { QuickStart } from "./Quick";
import { pageOf } from "./templates";
import { Header, Link, thumbOf } from "./ui";

// real cards, the red one in the middle; a phone screen has room for the three in the middle
const PHONES = [phoneLantern, phoneField, phoneRed, phoneRose, phoneOpen];

const TILES = [
  { img: reply, title: "Biết trước bao nhiêu khách đến", text: "Khách xác nhận ngay trên thiệp, hai bạn xem trong một danh sách để đặt bàn cho vừa." },
  { img: day, title: "Khách nhớ đúng ngày, đến đúng giờ", text: "Có đếm ngược, ngày âm lịch và giờ đón khách, làm lễ, khai tiệc." },
  { img: place, title: "Không ai phải gọi hỏi đường", text: "Bấm một nút là bản đồ dẫn tới đúng nhà hàng." },
];

const MORE = [
  { title: "Thiệp ghi tên riêng từng khách", text: "Mỗi người mở ra đều thấy tên mình ở phần kính mời." },
  { title: "Đổi giờ, đổi chỗ, sửa là xong", text: "Link khách đang giữ tự cập nhật, không cần gửi lại." },
  { title: "Nhận mừng cưới qua mã QR", text: "Khách ở xa vẫn gửi mừng được. Không muốn hiện thì để trống." },
];

const FAQ = [
  ...(PAID
    ? [
        {
          q: "Dùng thử thế nào?",
          a: `Tạo thiệp xong là gửi được ngay và dùng miễn phí ${TRIAL_DAYS} ngày. Hai bạn cưới ngay trong tuần thì thời gian thử kết thúc trước ngày cưới 1 ngày. Trong lúc thử, thiệp và slide có dòng "Bản dùng thử" và chưa tải được video.`,
        },
        {
          q: "Thanh toán bằng cách nào?",
          a: `Quét mã QR bằng app ngân hàng hoặc MoMo, ${money(PRICE)} một lần cho mỗi thiệp. Nhận được tiền là thiệp tự mở, không cần gửi ảnh chuyển khoản.`,
        },
        { q: "Hết thời gian thử mà chưa thanh toán thì sao?", a: "Khách tạm thời không mở được thiệp. Thông tin và ảnh vẫn còn đủ, thanh toán xong là mở lại ngay với đúng link cũ." },
      ]
    : []),
  { q: "Chiếu slide ở tiệc ra sao?", a: "Mở link slide trên máy tính nối với màn hình của nhà hàng rồi bấm phát. Slide nhận đến 200 ảnh và nhiều bài nhạc. Muốn chắc hơn thì tải về thành video MP4 để chép vào USB." },
  { q: "Thiệp mở đến khi nào?", a: "Đến 30 ngày sau ngày cưới. Hai bạn có thể xóa thiệp cùng toàn bộ ảnh bất cứ lúc nào." },
  {
    q: "Ai xem được thông tin của chúng tôi?",
    a: `Ai có link thiệp đều xem được thiệp. Lời chúc và xác nhận tham dự chỉ hai bạn đọc được, qua link quản lý. Trang có đếm lượt truy cập (quốc gia, loại máy, trình duyệt), không ghi tên hay nội dung thiệp.${PAID ? " Khi thanh toán, trang chỉ lưu mã thiệp và số tiền." : ""}`,
  },
];

const HomePage = () => {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [cards] = useState(myCards);
  const [all, setAll] = useState(false);
  useEffect(() => {
    loadDraft().then(setDraft);
    // from another page straight to "/#gia": the ready-made page was already there, and has just been drawn again
    if (location.hash) document.querySelector(`[id="${location.hash.slice(1)}"]`)?.scrollIntoView({ behavior: "instant" });
  }, []);
  const draftNames = draft && [draft.form.groom, draft.form.bride].map((s) => s.trim()).filter(Boolean).join(" & ");

  return (
    <>
      <Header nav />
      <main>
        <section className="hero">
          <h1>
            Trọn bộ thiệp cưới và slide, <span>{PAID ? `chỉ ${money(PRICE)}` : "miễn phí"}</span>
          </h1>
          <p>Nhập tên, thêm ảnh là có ngay thiệp mời online và slide chiếu tiệc của riêng hai bạn.</p>
          <QuickStart />
          <p className="terms">{TERMS || "Miễn phí."}</p>
          <div className="phones" aria-hidden="true">
            {PHONES.map((src) => (
              <img key={src} src={src} alt="" width="520" height="1117" />
            ))}
          </div>
        </section>

        {(draft || cards.length > 0) && (
          <section className="band mine">
            <h2>Thiệp của bạn</h2>
            <ul>
              {draft && (
                <li>
                  <span>
                    <b>{draftNames || "Thiệp chưa đặt tên"}</b>
                    <small>Đang làm dở, lưu trên máy này</small>
                  </span>
                  <Link className="btn small" href={`/?mau=${draft.form.templateId}`}>
                    Làm tiếp
                  </Link>
                </li>
              )}
              {cards.map((c) => (
                <li key={c.code}>
                  <span>
                    <b>{c.names}</b>
                    <small>Đã có link gửi khách</small>
                  </span>
                  <Link className="btn small" href={`/?sua=${c.code}#${c.key}`}>
                    Quản lý
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section id="mau" className="band">
          <h2>{TEMPLATES.length} mẫu thiệp, thích mẫu nào dùng mẫu đó</h2>
          <p className="lead">Mẫu nào cũng cùng một giá. Chọn rồi vẫn đổi sang mẫu khác được.</p>
          <div className={all ? "gallery all" : "gallery"}>
            {TEMPLATES.map((t) => (
              <article key={t.id}>
                <Link className="pic" href={`/?thu=${t.id}`} aria-label={`Xem thử mẫu ${templateName(t.id)}`}>
                  <img src={thumbOf(t.id)} alt="" loading="lazy" width="390" height="693" />
                </Link>
                <h3>
                  <Link href={pageOf(t.id).path}>{templateName(t.id)}</Link>
                </h3>
              </article>
            ))}
          </div>
          {!all && (
            <button type="button" className="btn" onClick={() => setAll(true)}>
              Xem tất cả {TEMPLATES.length} mẫu
            </button>
          )}
        </section>

        <section id="slide" className="band bento">
          <h2>Trả một lần, đủ dùng cho cả đám cưới</h2>
          <article className="tile stage">
            <div>
              <h3>Có luôn slide cưới, khỏi thuê dựng</h3>
              <p>Ảnh của hai bạn chạy theo nhạc suốt buổi tiệc, cùng kiểu với thiệp. Chiếu thẳng từ trình duyệt hoặc tải về thành video.</p>
              <a className="btn" href="/slide/t33" target="_blank" rel="noreferrer">
                Xem slide mẫu
              </a>
            </div>
            <img src={stage} alt="Slide ảnh cưới chiếu trên màn hình sân khấu tiệc cưới" loading="lazy" width="1600" height="947" />
          </article>
          {TILES.map((t) => (
            <article className="tile" key={t.title}>
              <h3>{t.title}</h3>
              <p>{t.text}</p>
              <img src={t.img} alt="" loading="lazy" width="620" />
            </article>
          ))}
          <ul className="more">
            {MORE.map((m) => (
              <li key={m.title}>
                <h3>{m.title}</h3>
                <p>{m.text}</p>
              </li>
            ))}
          </ul>
        </section>

        {PAID && (
          <section id="gia" className="band">
            <div className="price">
              <div>
                <h2>Bằng một ly cà phê</h2>
                <p className="sum">{money(PRICE)}</p>
                <p>Có cả thiệp mời và slide chiếu tiệc. Trả một lần, không phí thêm.</p>
                <a className="btn" href="#mau">
                  Thử miễn phí {TRIAL_DAYS} ngày
                </a>
                <p className="terms">
                  Ưng rồi hẵng trả. Không ưng thì thôi, không mất đồng nào.
                </p>
              </div>
              <ul className="has">
                <li>Đổi qua lại cả {TEMPLATES.length} mẫu thiệp</li>
                <li>Slide đến 200 ảnh, tải được video MP4</li>
                <li>Gửi bao nhiêu khách cũng được</li>
                <li>Khách xác nhận tham dự và gửi lời chúc</li>
                <li>Mở đến 30 ngày sau ngày cưới</li>
              </ul>
            </div>
          </section>
        )}

        <section id="hoi-dap" className="band faq">
          <h2>Hỏi đáp</h2>
          <div>
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="foot">
        <p>Thiệp Cưới Nhà Tee</p>
        <p>
          <a href="#mau">Mẫu thiệp</a>
          <a href="#hoi-dap">Hỏi đáp</a>
        </p>
      </footer>
    </>
  );
};

export default HomePage;
