// Runs once after the build (see prerender.mjs), never in the browser: every page as plain HTML.
import { renderToStaticMarkup } from "react-dom/server";

import { GreetList, GreetMaker, LIST_TITLE, titleOf } from "./Greet";
import { OCCASIONS, bgOf, pathOf } from "./occasions";

export const pages = [
  {
    path: "/",
    title: `${LIST_TITLE} · Thiệp Mừng Nhà Tee`,
    about: `Thiệp ${OCCASIONS.map((o) => o.name).join(", ")}: người nhận chơi một trò nhỏ rồi mở lời chúc. Gửi bằng đường link qua Zalo, Messenger. Miễn phí, không cần đăng nhập.`,
    image: "/anh/sinh-nhat.jpg",
    html: renderToStaticMarkup(<GreetList />),
  },
  ...OCCASIONS.map((o) => ({
    path: pathOf(o),
    title: titleOf(o),
    about: `Viết lời chúc ${o.name}, chọn trò chơi (${o.looks.map((l) => l.play.toLowerCase()).join(", ")}) rồi gửi bằng một đường link. Miễn phí, không cần đăng nhập.`,
    image: `/anh/${o.id}.jpg`,
    // the link of a finished card is this same page: what a chat app shows is for the one who receives it
    share: { title: o.title, about: `Một tấm thiệp ${o.name} dành cho bạn, có trò chơi bên trong. Chạm để mở.` },
    covers: o.looks.map(bgOf),
    html: renderToStaticMarkup(<GreetMaker occasion={o} />),
  })),
];
