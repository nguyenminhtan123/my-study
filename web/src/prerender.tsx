// Runs once after the build (see prerender.mjs), never in the browser: the site's public pages as plain HTML,
// for search engines and for apps that show a preview of a link.
import { renderToStaticMarkup } from "react-dom/server";

import HomePage from "./site/Home";
import TemplatePage, { titleOf } from "./site/TemplatePage";
import { PAID, TERMS } from "./plan";
import { PAGES } from "./site/templates";

export const pages = [
  {
    path: "/",
    title: `Tự làm thiệp cưới online${PAID ? ", dùng thử" : ""} miễn phí · Thiệp Cưới Nhà Tee`,
    about: `Tự làm thiệp cưới online${PAID ? "" : " miễn phí"} với ${PAGES.length} mẫu: chọn mẫu, điền thông tin, thêm ảnh cưới rồi gửi đường link cho khách mời. ${TERMS || "Không cần đăng nhập."}`,
    image: "/thumbs/t26.jpg",
    html: renderToStaticMarkup(<HomePage />),
  },
  ...PAGES.map((t) => ({
    path: t.path,
    title: titleOf(t),
    about: t.about,
    image: `/thumbs/${t.id}.jpg`,
    html: renderToStaticMarkup(<TemplatePage template={t} />),
  })),
];
export const thumbs = PAGES.map((t) => t.id);
