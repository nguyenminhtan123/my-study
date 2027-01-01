// Runs once after the build (see prerender.mjs), never in the browser: every page as plain HTML.
import { renderToStaticMarkup } from "react-dom/server";

import { GreetList, GreetMaker, LIST_TITLE, titleOf } from "./Greet";
import gameArt from "./tet/nen.webp";
import { OCCASIONS, artOf, pathOf } from "./occasions";

export const pages = [
  {
    path: "/",
    title: `${LIST_TITLE} · Thiệp Mừng Nhà Tee`,
    about: `Thiệp ${OCCASIONS.map((o) => o.name).join(", ")}: viết lời chúc rồi gửi đường link qua Zalo, Messenger. Miễn phí, không cần đăng nhập.`,
    image: "/anh/sinh-nhat.jpg",
    html: renderToStaticMarkup(<GreetList />),
  },
  ...OCCASIONS.map((o) => ({
    path: pathOf(o),
    title: titleOf(o),
    about: `Viết lời chúc ${o.name}, ghi tên người nhận rồi gửi thiệp bằng một đường link. Miễn phí, không cần đăng nhập.`,
    image: `/anh/${o.id}.jpg`,
    // the link of a finished card is this same page: what a chat app shows is for the one who receives it
    share: { title: o.title, about: `Một tấm thiệp ${o.name} dành cho bạn. Chạm để mở.` },
    covers: o.looks.map((l) => (l.game ? gameArt : artOf(l))),
    html: renderToStaticMarkup(<GreetMaker occasion={o} />),
  })),
];
