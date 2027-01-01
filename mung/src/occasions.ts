import art2010 from "./art/20-10.webp";
import art2011 from "./art/20-11.webp";
import art83 from "./art/8-3.webp";
import artNoel from "./art/noel.webp";
import artBirthday from "./art/sinh-nhat.webp";
import artGoat from "./art/tet-de.webp";
import artTray from "./art/tet-mam.webp";
import artFoil from "./art/tet-nhu.webp";
import artMoon from "./art/trung-thu.webp";
import artLove from "./art/valentine.webp";

/** one cover to choose */
export type Look = {
  art: string;
  /** the cover's colours: its paper, and a title that reads well on it */
  paper: string;
  ink: string;
  /** a cover lettered in its own way (greet.css), with its own words */
  kind?: string;
  title?: string;
  sub?: string;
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
  /** what falls when the card opens */
  fall: "confetti" | "petal" | "heart" | "snow";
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
    looks: [{ art: artBirthday, paper: "#fb9479", ink: WINE }],
    fall: "confetti",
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
    looks: [{ art: art83, paper: "#fdd6bd", ink: WINE }],
    fall: "petal",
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
    looks: [{ art: art2010, paper: "#ffb59c", ink: WINE }],
    fall: "petal",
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
    looks: [{ art: art2011, paper: "#f27c62", ink: WINE }],
    fall: "petal",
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
    looks: [{ art: artNoel, paper: "#e02a26", ink: LIGHT }],
    fall: "snow",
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
      { art: artGoat, paper: "#c0262a", ink: LIGHT, kind: "goat", title: "Chúc Mừng\nNăm Mới", sub: "ĐINH MÙI 2027" },
      { art: artTray, paper: "#d31a1f", ink: LIGHT, kind: "tray", title: "Tết", sub: "Sum vầy, đủ đầy" },
      { art: artFoil, paper: "#b81216", ink: LIGHT, kind: "foil", title: "Xuân\nĐinh Mùi", sub: "AN KHANG THỊNH VƯỢNG" },
    ],
    fall: "petal",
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
    looks: [{ art: artLove, paper: "#f37e70", ink: WINE }],
    fall: "heart",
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
    looks: [{ art: artMoon, paper: "#d5502d", ink: LIGHT }],
    fall: "confetti",
    wishes: [
      "Chúc bạn và gia đình một mùa Trung thu đoàn viên, ấm áp và trọn vẹn như trăng rằm.",
      "Chúc bé Trung thu thật vui, rước đèn thật sáng, ăn bánh thật ngon và học thật giỏi.",
      "Trăng đã tròn, chỉ mong người đi xa sớm về. Trung thu an lành nhé!",
    ],
  },
];

export const pathOf = (o: Occasion) => `/${o.id}`;
export const occasionAt = (pathname: string) => OCCASIONS.find((o) => pathOf(o) === pathname.replace(/\/$/, ""));
