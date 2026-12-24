import { useEffect, useState } from "react";

import { TEMPLATES } from "../../../admin/src/catalog";
import { templateName } from "./form";
import { Draft, loadDraft, myCards } from "./store";
import { Header, Link, Sheet, go, thumbOf } from "./ui";

const HERO = ["t28", "t26", "t32"];

const HomePage = () => {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [cards] = useState(myCards);
  const [viewing, setViewing] = useState("");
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
            <h1>Tự làm thiệp cưới online, miễn phí</h1>
            <p>
              Chọn một mẫu, điền thông tin và thêm ảnh cưới của hai bạn. Xong là có đường link để gửi khách mời, không
              cần đăng nhập.
            </p>
            <a className="btn main" href="#mau">
              Chọn mẫu thiệp
            </a>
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
                  <Link className="btn small" href={`?mau=${draft.form.templateId}`}>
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
                  <Link className="btn small" href={`?sua=${c.code}#${c.key}`}>
                    Quản lý
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section id="mau">
          <h2>{TEMPLATES.length} mẫu thiệp</h2>
          <p className="lead">Bấm vào ảnh để xem thử trọn thiệp. Chọn rồi vẫn đổi sang mẫu khác được.</p>
          <div className="gallery">
            {TEMPLATES.map((t) => (
              <article key={t.id}>
                <button type="button" onClick={() => setViewing(t.id)} aria-label={`Xem thử mẫu ${templateName(t.id)}`}>
                  <img src={thumbOf(t.id)} alt="" loading="lazy" width="390" height="693" />
                </button>
                <h3>{templateName(t.id)}</h3>
                <Link className="btn small" href={`?mau=${t.id}`} aria-label={`Dùng mẫu ${templateName(t.id)}`}>
                  Dùng mẫu này
                </Link>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="foot">
        <h2>Về thông tin của hai bạn</h2>
        <p>
          Ai có đường link thiệp đều xem được thiệp. Lời chúc và xác nhận tham dự chỉ hai bạn đọc được, qua link quản lý.
          Thiệp tự đóng sau ngày cưới 30 ngày, và hai bạn có thể xóa thiệp cùng toàn bộ ảnh bất cứ lúc nào.
        </p>
      </footer>

      {viewing && (
        <Sheet label={`Xem thử mẫu ${templateName(viewing)}`} onClose={() => setViewing("")}>
          <iframe src={`/?xem=${viewing}`} title={`Mẫu ${templateName(viewing)}`} allow="autoplay; gyroscope; accelerometer" />
          <div className="sheet-bar">
            <button type="button" className="btn" onClick={() => setViewing("")}>
              Đóng
            </button>
            <button type="button" className="btn main" onClick={() => go(`?mau=${viewing}`)}>
              Dùng mẫu này
            </button>
          </div>
        </Sheet>
      )}
    </>
  );
};

export default HomePage;
