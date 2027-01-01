const scenes = import.meta.glob<string>("./play/bg/*.webp", { eager: true, query: "?url", import: "default" });
/** the scene behind the game */
export const bgOf = (l: Pick<Look, "art">) => scenes[`./play/bg/${l.art}.webp`];
const urls = import.meta.glob<string>("./art/**/*.webp", { eager: true, query: "?url", import: "default" });
export const artOf = (l: Look) => urls[`./art/${l.art}.webp`];
/** for the lists, where a card is small, and under the large one until that has come */
export const smallOf = (l: Look) => urls[`./art/small/${l.art}.webp`];

/** one cover to choose */
export type Look = {
  /** the picture: src/art, and 400 px wide in src/art/small (`python3 small.py`) */
  art: string;
  /** the cover's colours: its paper, and a title that reads well on it */
  paper: string;
  ink: string;
  /** a cover lettered in its own way (greet.css), with its own words */
  kind?: string;
  title?: string;
  sub?: string;
  /** the game it opens with for the receiver (src/play/themes.ts, under the name of `art`), as its button says it */
  play: string;
};
export type Occasion = {
  /** the address (/<id>) and the name of the picture a shared link shows: public/anh */
  id: string;
  /** as in "Thiệp <name>" */
  name: string;
  /** on the cover */
  title: string;
  /** a link keeps the number of its cover: add new ones at the end, never reorder or remove */
  looks: Look[];
  /** ready wishes, the first one is there from the start */
  wishes: string[];
};

const LIGHT = "#fff6ec";
const WINE = "#6d0d18";

export const OCCASIONS: Occasion[] = [
  {
    id: "sinh-nhat",
    name: "sinh nhật",
    title: "Chúc mừng sinh nhật",
    looks: [
      { art: "sinh-nhat", paper: "#fb9479", ink: WINE, play: "Thổi nến" },
      { art: "sinh-nhat-2", paper: "#fdb493", ink: WINE, play: "Nổ bóng bay" },
      { art: "sinh-nhat-3", paper: "#f6b198", ink: WINE, play: "Hứng quà" },
    ],
    wishes: [
      "Chúc mừng sinh nhật! Chúc bạn tuổi mới thật nhiều sức khỏe, nhiều niềm vui và mọi điều ước hôm nay đều thành sự thật.",
      "Thêm một tuổi, thêm một năm rực rỡ. Chúc bạn luôn cười thật tươi và luôn có người thương ở bên.",
      "Sinh nhật vui vẻ! Chúc tuổi mới công việc thuận lợi, tiền đầy túi, tim đầy yêu thương.",
    ],
  },
  {
    id: "8-3",
    name: "8/3",
    title: "Mừng ngày 8 tháng 3",
    looks: [
      { art: "8-3", paper: "#fdd6bd", ink: WINE, play: "Trồng hoa" },
      { art: "8-3-2", paper: "#fdc4a0", ink: WINE, play: "Ghép tranh" },
      { art: "8-3-3", paper: "#fde0c4", ink: WINE, play: "Hứng hoa" },
    ],
    wishes: [
      "Nhân ngày Quốc tế Phụ nữ, chúc bạn luôn xinh đẹp, tự tin và hạnh phúc theo cách của riêng mình.",
      "Chúc mẹ 8/3 thật vui. Cảm ơn mẹ vì tất cả những yêu thương mẹ đã dành cho cả nhà.",
      "Gửi bạn một bó tulip và lời chúc ngọt ngào nhất: mong mỗi ngày của bạn đều dịu dàng như hôm nay.",
    ],
  },
  {
    id: "20-10",
    name: "20/10",
    title: "Mừng ngày 20 tháng 10",
    looks: [
      { art: "20-10", paper: "#ffb59c", ink: WINE, play: "Cắm hoa" },
      { art: "20-10-2", paper: "#fdaa8c", ink: WINE, play: "Tìm đôi" },
      { art: "20-10-3", paper: "#dc4b4e", ink: LIGHT, kind: "cut", play: "Mở quà" },
    ],
    wishes: [
      "Chúc mừng ngày Phụ nữ Việt Nam! Chúc bạn luôn rạng rỡ, khỏe mạnh và được yêu thương thật nhiều.",
      "Cảm ơn mẹ vì những bữa cơm, những lần chờ cửa và tất cả yêu thương. Chúc mẹ 20/10 thật vui.",
      "Chúc chị em mình 20/10 ngập tràn hoa, quà và những tiếng cười.",
    ],
  },
  {
    id: "20-11",
    name: "20/11",
    title: "Tri ân thầy cô",
    looks: [
      { art: "20-11", paper: "#f27c62", ink: WINE, play: "Hứng quà" },
      { art: "20-11-2", paper: "#f79274", ink: WINE, play: "Ghép tranh" },
      { art: "20-11-3", paper: "#f4754f", ink: LIGHT, kind: "cut", play: "Trồng hoa" },
    ],
    wishes: [
      "Nhân ngày Nhà giáo Việt Nam 20/11, em kính chúc thầy cô luôn mạnh khỏe, hạnh phúc và giữ mãi ngọn lửa yêu nghề.",
      "Em cảm ơn thầy cô vì những bài học trong sách và cả những bài học làm người. Chúc thầy cô một ngày 20/11 thật vui.",
      "Dù đi đến đâu, em vẫn nhớ lớp học có thầy cô. Kính chúc thầy cô và gia đình nhiều sức khỏe.",
    ],
  },
  {
    id: "noel",
    name: "Noel",
    title: "Giáng sinh an lành",
    looks: [
      { art: "noel", paper: "#e02a26", ink: LIGHT, play: "Trang trí cây" },
      { art: "noel-2", paper: "#dd3a36", ink: LIGHT, kind: "cut", play: "Hứng quà" },
      { art: "noel-3", paper: "#d0262a", ink: LIGHT, play: "Ghép tranh" },
    ],
    wishes: [
      "Chúc bạn một mùa Giáng sinh an lành, ấm áp bên gia đình và những người thân yêu.",
      "Merry Christmas! Chúc bạn đêm Noel thật nhiều quà, thật nhiều tiếng cười và một năm mới may mắn.",
      "Mong ông già Noel mang đến cho bạn đúng món quà bạn đang chờ. Giáng sinh vui vẻ nhé!",
    ],
  },
  {
    id: "tet",
    name: "Tết",
    title: "Chúc mừng năm mới",
    looks: [
      { art: "tet-de", paper: "#c0262a", ink: LIGHT, kind: "goat", title: "Chúc Mừng\nNăm Mới", sub: "ĐINH MÙI 2027", play: "Hứng lộc" },
      { art: "tet-mam", paper: "#d31a1f", ink: LIGHT, kind: "tray", title: "Tết", sub: "Sum vầy, đủ đầy", play: "Bổ dưa" },
      { art: "tet-nhu", paper: "#b81216", ink: LIGHT, kind: "foil", title: "Xuân\nĐinh Mùi", sub: "AN KHANG THỊNH VƯỢNG", play: "Bắn pháo hoa" },
    ],
    wishes: [
      "Năm mới chúc bạn và gia đình an khang thịnh vượng, vạn sự như ý, sức khỏe dồi dào.",
      "Chúc mừng năm mới! Tiền vào như nước, niềm vui đầy nhà, cả năm bình an.",
      "Con kính chúc ông bà, bố mẹ năm mới mạnh khỏe, sống lâu trăm tuổi, vui vầy bên con cháu.",
    ],
  },
  {
    id: "valentine",
    name: "Valentine",
    title: "Gửi người thương",
    looks: [
      { art: "valentine", paper: "#f37e70", ink: WINE, play: "Chạm tim" },
      { art: "valentine-2", paper: "#fb8f94", ink: LIGHT, kind: "cut", play: "Hứng tim" },
      { art: "valentine-3", paper: "#f78e7e", ink: WINE, play: "Ghép tranh" },
    ],
    wishes: [
      "Cảm ơn vì đã đến và ở lại. Valentine này và những mùa sau nữa, mình vẫn bên nhau nhé.",
      "Ngày nào có nhau cũng là ngày lễ tình nhân. Thương thật nhiều!",
      "Có một điều muốn nói từ lâu rồi: mình thích bạn. Valentine này đi chơi cùng mình nhé?",
    ],
  },
  {
    id: "trung-thu",
    name: "Trung thu",
    title: "Trung thu đoàn viên",
    looks: [
      { art: "trung-thu", paper: "#d5502d", ink: LIGHT, play: "Hứng bánh" },
      { art: "trung-thu-2", paper: "#f07a3e", ink: LIGHT, kind: "cut", play: "Thả đèn" },
      { art: "trung-thu-3", paper: "#cf4038", ink: LIGHT, kind: "cut", play: "Cắt bánh" },
    ],
    wishes: [
      "Chúc bạn và gia đình một mùa Trung thu đoàn viên, ấm áp và trọn vẹn như trăng rằm.",
      "Chúc bé Trung thu thật vui, rước đèn thật sáng, ăn bánh thật ngon và học thật giỏi.",
      "Trăng đã tròn, chỉ mong người đi xa sớm về. Trung thu an lành nhé!",
    ],
  },
];

export const pathOf = (o: Occasion) => `/${o.id}`;
export const occasionAt = (pathname: string) => OCCASIONS.find((o) => pathOf(o) === pathname.replace(/\/$/, ""));
