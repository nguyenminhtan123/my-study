import { useEffect, useState } from "react";

import { TEMPLATES } from "../../../admin/src/catalog";
import { templateName } from "./form";
import { Draft, loadDraft, myCards } from "./store";
import { PAID, TERMS } from "../plan";
import { QuickStart } from "./Quick";
import { pageOf } from "./templates";
import { Header, Link, thumbOf } from "./ui";

const HERO = ["t28", "t26", "t32"];

const HomePage = () => {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [cards] = useState(myCards);
  useEffect(() => {
    loadDraft().then(setDraft);
  }, []);
  const draftNames = draft && [draft.form.groom, draft.form.bride].map((s) => s.trim()).filter(Boolean).join(" & ");

  return (
    <>
      <Header />
      <main className="home">
        <section className="hero">
          <div>
            <h1>{PAID ? "Tự làm thiệp cưới online, dùng thử miễn phí" : "Tự làm thiệp cưới online, miễn phí"}</h1>
            <p>
              Nhập tên, chọn vài ảnh là xem được ngay thiệp mời và slide chiếu tiệc của hai bạn. Không cần đăng nhập.
            </p>
            <QuickStart />
            {TERMS && <p className="terms">{TERMS}</p>}
          </div>
          <div className="fan" aria-hidden="true">
            {HERO.map((id) => (
              <img key={id} src={thumbOf(id)} alt="" />
            ))}
          </div>
        </section>

        {(draft || cards.length > 0) && (
          <section className="mine">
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

        <section id="mau">
          <h2>{TEMPLATES.length} mẫu thiệp</h2>
          <p className="lead">Bấm vào mẫu để xem thử thiệp và slide. Xem rồi vẫn đổi sang mẫu khác được.</p>
          <div className="gallery">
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
        </section>
      </main>

      <footer className="foot">
        <h2>Về thông tin của hai bạn</h2>
        <p>
          Ai có đường link thiệp đều xem được thiệp. Lời chúc và xác nhận tham dự chỉ hai bạn đọc được, qua link quản lý.
          Trang có đếm lượt truy cập (quốc gia, loại máy, trình duyệt), không ghi tên hay nội dung thiệp. Thiệp tự đóng sau
          ngày cưới 30 ngày, và hai bạn có thể xóa thiệp cùng toàn bộ ảnh bất cứ lúc nào.
          {PAID && " Khi thanh toán, trang chỉ lưu mã thiệp và số tiền."}
        </p>
      </footer>

    </>
  );
};

export default HomePage;
