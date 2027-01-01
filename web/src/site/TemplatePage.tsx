import { useEffect } from "react";

import { PAID, TERMS } from "../plan";
import { tryPath } from "./paths";
import { PAGES, TemplateInfo } from "./templates";
import { Header, Link, thumbOf } from "./ui";

export const titleOf = (t: TemplateInfo) => `Mẫu thiệp cưới ${t.name}, ${PAID ? "tự làm online, xem thử miễn phí" : "tự làm online miễn phí"}`;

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
      <Header nav />
      <main>
        <section className="band about">
          <Link className="cover" href={tryPath(t.id)} aria-label={`Xem thử mẫu ${t.name}`}>
            <img src={thumbOf(t.id)} alt={`Mẫu thiệp cưới online ${t.name}`} width="390" height="693" />
          </Link>
          <div>
            <h1>Mẫu thiệp cưới {t.name}</h1>
            <p>{t.about}</p>
            <div className="row">
              <Link className="btn main" href={tryPath(t.id)}>
                Xem thử với tên hai bạn
              </Link>
              <a className="btn" href={`/slide/${t.id}`} target="_blank" rel="noreferrer">
                Xem slide cưới
              </a>
            </div>
            <h2>Nội dung thiệp</h2>
            <ul className="has">
              <li>Tên hai bạn, gia đình hai bên, ngày cưới dương lịch và âm lịch</li>
              <li>Đếm ngược tới ngày cưới và lịch trình buổi tiệc</li>
              <li>Địa điểm cưới có nút chỉ đường</li>
              <li>Album ảnh cưới và nhạc nền</li>
              <li>Khách xác nhận tham dự và gửi lời chúc ngay trên thiệp</li>
              <li>Số tài khoản và mã QR mừng cưới (tùy chọn)</li>
              <li>Slide ảnh cưới đồng bộ với thiệp, có nhạc, trình chiếu tại tiệc hoặc tải về video MP4</li>
            </ul>
            <p className="lead">
              {TERMS || "Miễn phí."} Không cần đăng nhập. Sau khi điền thông tin và thêm ảnh, hai bạn nhận đường link để gửi khách qua Zalo, Messenger hoặc
              tin nhắn, và có thể chỉnh sửa sau khi gửi.
            </p>
          </div>
        </section>

        <section className="band">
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
          <a className="btn" href="/#templates">
            Xem tất cả {PAGES.length} mẫu
          </a>
        </section>
      </main>
    </>
  );
};

export default TemplatePage;
