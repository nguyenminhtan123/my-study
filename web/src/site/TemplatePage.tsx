import { useEffect } from "react";

import { PAID, TERMS } from "../plan";
import { PAGES, TemplateInfo } from "./templates";
import { Header, Link, thumbOf } from "./ui";

export const titleOf = (t: TemplateInfo) => `Mẫu thiệp cưới ${t.name}, ${PAID ? "tự làm online, dùng thử miễn phí" : "tự làm online miễn phí"}`;

/** One template on a page of its own, so it can be found by name and shared. */
const TemplatePage = ({ template: t }: { template: TemplateInfo }) => {
  useEffect(() => {
    const before = document.title;
    document.title = titleOf(t);
    return () => {
      document.title = before;
    };
  }, [t]);
  const at = PAGES.indexOf(t);
  const others = [1, 2, 3, 4].map((n) => PAGES[(at + n) % PAGES.length]);

  return (
    <>
      <Header />
      <main className="home">
        <section className="about">
          <Link className="cover" href={`/?thu=${t.id}`} aria-label={`Xem thử mẫu ${t.name}`}>
            <img src={thumbOf(t.id)} alt={`Mẫu thiệp cưới online ${t.name}`} width="390" height="693" />
          </Link>
          <div>
            <h1>Mẫu thiệp cưới {t.name}</h1>
            <p>{t.about}</p>
            <div className="row">
              <Link className="btn main" href={`/?thu=${t.id}`}>
                Xem thử với tên hai bạn
              </Link>
              <a className="btn" href={`/slide/${t.id}`} target="_blank" rel="noreferrer">
                Xem slide cưới
              </a>
            </div>
            <h2>Trong thiệp có gì</h2>
            <ul className="has">
              <li>Tên hai bạn, gia đình hai bên, ngày cưới dương lịch và âm lịch</li>
              <li>Đếm ngược tới ngày cưới và lịch trình buổi tiệc</li>
              <li>Địa điểm cưới có nút chỉ đường</li>
              <li>Album ảnh cưới và nhạc nền</li>
              <li>Khách xác nhận tham dự và gửi lời chúc ngay trên thiệp</li>
              <li>Số tài khoản và mã QR mừng cưới, nếu hai bạn muốn</li>
              <li>Slide ảnh cưới cùng kiểu, có nhạc, để chiếu ở tiệc hoặc tải về thành video</li>
            </ul>
            <p className="lead">
              {TERMS || "Miễn phí."} Không cần đăng nhập. Muốn thử thì bấm tạo ngay, chưa cần điền gì. Điền thông tin, thêm ảnh là có đường link gửi khách qua Zalo, Messenger hay
              tin nhắn. Gửi rồi vẫn sửa được.
            </p>
          </div>
        </section>

        <section id="mau">
          <h2>Mẫu khác</h2>
          <div className="gallery">
            {others.map((o) => (
              <article key={o.id}>
                <Link href={o.path} className="pic">
                  <img src={thumbOf(o.id)} alt="" loading="lazy" width="390" height="693" />
                  <h3>{o.name}</h3>
                </Link>
              </article>
            ))}
          </div>
          <p className="lead">
            <Link href="/">Xem cả {PAGES.length} mẫu thiệp</Link>
          </p>
        </section>
      </main>
    </>
  );
};

export default TemplatePage;
