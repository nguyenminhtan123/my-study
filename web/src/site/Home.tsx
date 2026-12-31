import { useEffect, useState } from "react";

import { TEMPLATES } from "../../../admin/src/catalog";
import { templateName } from "./form";
import { Draft, loadDraft, myCards, recallCards } from "./store";
import { PAID, PRICE, SOCIAL, TERMS, TRIAL_DAYS, money } from "../plan";
import { SOCIAL_NAME } from "./Account";
import day from "./art/day.webp";
import phoneBouquet from "./art/phone-t17.webp";
import phoneSunset from "./art/phone-t01.webp";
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
const PHONES = [phoneSunset, phoneLantern, phoneRed, phoneRose, phoneBouquet];

const TILES = [
  { img: reply, title: "Xác nhận tham dự", text: "Khách phản hồi ngay trên thiệp. Hai bạn theo dõi số lượng khách trong một danh sách." },
  { img: day, title: "Ngày cưới và lịch trình", text: "Đếm ngược đến ngày cưới, kèm ngày âm lịch và thời gian của từng nghi thức." },
  { img: place, title: "Chỉ đường đến tiệc cưới", text: "Khách mở bản đồ đến địa điểm chỉ với một lần chạm." },
];

const MORE = [
  { title: "Thiệp riêng cho từng khách mời", text: "Tên khách hiển thị trang trọng tại phần kính mời." },
  { title: "Chỉnh sửa sau khi gửi", text: "Thông tin mới tự động cập nhật trên đường link đã gửi." },
  { title: "Mừng cưới qua mã QR", text: "Hiển thị tài khoản của cô dâu, chú rể, hoặc ẩn nếu không cần." },
];

const FAQ = [
  ...(PAID
    ? [
        {
          q: "Xem thử miễn phí gồm những gì?",
          a: `Trong ${TRIAL_DAYS} ngày kể từ khi tạo, hai bạn được tạo, chỉnh sửa và xem toàn bộ thiệp cùng slide. Nếu đám cưới diễn ra trong tuần, thời gian xem thử kết thúc trước ngày cưới 1 ngày. Người mở link sẽ thấy thông báo "Bản xem thử"; phần mừng cưới, xác nhận tham dự và tải video được mở sau khi kích hoạt.`,
        },
        {
          q: "Khi nào cần thanh toán?",
          a: "Trước khi gửi thiệp cho khách mời. Ngay sau khi thanh toán, thông báo xem thử được gỡ bỏ và mọi tính năng hoạt động trên đường link cũ, hai bạn không cần gửi lại link.",
        },
        {
          q: "Thanh toán bằng hình thức nào?",
          a: `Quét mã QR bằng ứng dụng ngân hàng hoặc MoMo, ${money(PRICE)} một lần cho mỗi thiệp. Hệ thống tự động kích hoạt ngay khi nhận được thanh toán, không cần gửi ảnh chuyển khoản.`,
        },
        { q: "Hết thời gian xem thử, thiệp có bị xóa không?", a: "Không. Thiệp tạm khóa với khách mời, toàn bộ thông tin và ảnh được giữ nguyên. Sau khi thanh toán, thiệp hoạt động trở lại trên đường link cũ." },
      ]
    : []),
  {
    q: "Làm sao mở lại thiệp trên điện thoại khác?",
    a: PAID
      ? `${SOCIAL.length ? `Khi thanh toán, hai bạn chọn tài khoản ${SOCIAL.map((s) => SOCIAL_NAME[s]).join(", ")} hoặc đặt số điện thoại và mật khẩu.` : "Khi thanh toán, hai bạn đặt số điện thoại và mật khẩu."} Sau đó chọn Đăng nhập trên bất kỳ thiết bị nào để mở lại thiệp. Trong thời gian xem thử, thiệp được lưu trên trình duyệt đã tạo; để mở ở thiết bị khác, hai bạn dùng link quản lý.`
      : "Thiệp được lưu trên trình duyệt đã tạo. Để mở ở thiết bị khác, hai bạn dùng link quản lý.",
  },
  { q: "Trình chiếu slide tại tiệc như thế nào?", a: "Mở đường link slide trên máy tính kết nối với màn hình của nhà hàng và nhấn phát. Slide hỗ trợ tối đa 200 ảnh và nhiều bài nhạc. Hai bạn nên tải sẵn video MP4 vào USB để dự phòng khi mạng yếu." },
  { q: "Thiệp hoạt động đến khi nào?", a: "Đến 30 ngày sau ngày cưới. Hai bạn có thể xóa thiệp cùng toàn bộ ảnh bất cứ lúc nào tại trang quản lý." },
  {
    q: "Thông tin của chúng tôi được bảo mật ra sao?",
    a: `Người có đường link thiệp có thể xem thiệp. Lời chúc và xác nhận tham dự chỉ hiển thị cho hai bạn qua link quản lý. Trang thống kê lượt truy cập (quốc gia, thiết bị, trình duyệt), không ghi nhận tên hay nội dung thiệp.${PAID ? " Khi thanh toán, hệ thống lưu tài khoản đăng nhập, mã thiệp và số tiền. Số điện thoại không hiển thị trên thiệp." : ""}`,
  },
];

const HomePage = () => {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [cards, setCards] = useState(myCards);
  const [all, setAll] = useState(false);
  useEffect(() => {
    loadDraft().then(setDraft);
    recallCards().then(setCards);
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
            Thiệp cưới online và slide cưới, <span>{PAID ? `trọn gói ${money(PRICE)}` : "miễn phí"}</span>
          </h1>
          <p>Nhập tên và thêm ảnh để xem ngay thiệp mời cùng slide trình chiếu của hai bạn.</p>
          <QuickStart />
          <p className="terms">{TERMS || "Miễn phí."}</p>
          <div className="phones" aria-hidden="true">
            {PHONES.map((src) => (
              <img key={src} src={src} alt="" width="520" height="1117" />
            ))}
          </div>
        </section>

        {(draft || cards.length > 0) && (
          <section id="thiep-cua-ban" className="band mine">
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
          <h2>{TEMPLATES.length} mẫu thiệp cưới</h2>
          <p className="lead">Tất cả mẫu cùng một mức giá. Hai bạn có thể đổi mẫu bất cứ lúc nào.</p>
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
          <h2>Trọn gói cho ngày cưới</h2>
          <article className="tile stage">
            <div>
              <h3>Slide cưới đồng bộ với thiệp</h3>
              <p>Ảnh cưới trình chiếu theo nhạc trong suốt buổi tiệc. Phát trực tiếp từ trình duyệt hoặc tải về dưới dạng video MP4.</p>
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
                <h2>Trọn gói thiệp và slide</h2>
                <p className="sum">{money(PRICE)}</p>
                <p>Chỉ bằng một ly cà phê. Thanh toán một lần, không phát sinh chi phí.</p>
                <a className="btn" href="#mau">
                  Xem thử miễn phí
                </a>
                <p className="terms">
                  Xem thử {TRIAL_DAYS} ngày, thanh toán khi gửi khách mời.
                </p>
              </div>
              <ul className="has">
                <li>Sử dụng toàn bộ {TEMPLATES.length} mẫu thiệp</li>
                <li>Slide tối đa 200 ảnh, tải về video MP4</li>
                <li>Không giới hạn số lượt gửi thiệp</li>
                <li>Nhận xác nhận tham dự và lời chúc của khách</li>
                <li>Thiệp hoạt động đến 30 ngày sau ngày cưới</li>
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
