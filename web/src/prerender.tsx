// Runs once after the build (see prerender.mjs), never in the browser: the site's public pages as plain HTML,
// for search engines and for apps that show a preview of a link.
import { renderToStaticMarkup } from "react-dom/server";

import HomePage from "./site/Home";
import TemplatePage, { titleOf } from "./site/TemplatePage";
import { GreetList, GreetMaker, LIST_TITLE, titleOf as greetTitle } from "./greet/Greet";
import { GREET, OCCASIONS, pathOf } from "./greet/occasions";
import { PAID, TERMS } from "./plan";
import { PAGES } from "./site/templates";

export const pages = [
  {
    path: "/",
    title: `Tự làm thiệp cưới online${PAID ? ", xem thử" : ""} miễn phí · Thiệp Cưới Nhà Tee`,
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
  {
    path: GREET,
    title: `${LIST_TITLE} · Tự làm online miễn phí`,
    about: `Thiệp ${OCCASIONS.map((o) => o.name).join(", ")}: viết lời chúc rồi gửi đường link qua Zalo, Messenger. Miễn phí, không cần đăng nhập.`,
    image: "/mung/sinh-nhat.jpg",
    html: renderToStaticMarkup(<GreetList />),
  },
  ...OCCASIONS.map((o) => ({
    path: pathOf(o),
    title: greetTitle(o),
    about: `Viết lời chúc ${o.name}, ghi tên người nhận rồi gửi thiệp bằng một đường link. Miễn phí, không cần đăng nhập.`,
    image: `/mung/${o.id}.jpg`,
    // the link of a finished card is this same page: what a chat app shows is for the one who receives it
    share: { title: o.title, about: `Một tấm thiệp ${o.name} dành cho bạn. Chạm để mở.` },
    html: renderToStaticMarkup(<GreetMaker occasion={o} />),
  })),
];
export const thumbs = PAGES.map((t) => t.id);
