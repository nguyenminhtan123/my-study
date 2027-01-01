// Which game each card opens with, and its words. Keyed by the card's picture (Look.art).
import { bgOf } from "../occasions";
import { cam, cat, cay, cham, den, doi, ghep, hung, nen, phao, qua, trong } from "./games";
import { Fall, Play, Stage } from "./stage";

export type Theme = {
  game: (s: Stage) => Play;
  hint: string;
  /** under the title, after the sender's name: "<from> gửi …" */
  sends: string;
  /** what is counted */
  unit: string;
  /** edges of the letters and the dark of the buttons */
  deep: string;
  fall: Fall;
  /** the thing to open at the end: its picture and what to say under it. Without one the letter comes at once */
  gift?: [string, string];
  /** on what was caught, from few to many */
  praise?: [string, string, string];
};

const RED = "#9c101b";
const ROSE = "#a81c34";
const RUST = "#a3271a";

const LIXI: [string, string] = ["bao", "Chạm để mở lì xì"];
const LETTER: [string, string] = ["letter", "Chạm để mở thư"];
const GIFT: [string, string] = ["gift", "Chạm để mở quà"];
const FLOWERS = ["hoa1", "hoa3", "hoa4", "hoa5", "hoa2"];
/** a hero who carries the basket overhead */
const OVER: [number, number, number] = [0.5, 0.07, 0.42];
const puzzle = (art: string, top: number, end: string) => ghep({ url: bgOf({ art }), top, end });
const PUZZLE_HINT = "Kéo mảnh ghép về đúng chỗ";

const HER = ["Xinh", "Vui", "Khỏe", "Yêu", "Tươi", "An", "Rạng rỡ"];
const TEACHER = ["Khỏe", "Vui", "An", "Biết ơn", "Thương", "Quý"];

export const THEMES: Record<string, Theme> = {
  "sinh-nhat": { game: nen("Điều ước đã bay đi rồi!"), hint: "Ước một điều rồi chạm để thổi nến", sends: "một chiếc bánh", unit: "nến", deep: RUST, fall: "rocket" },
  "sinh-nhat-2": {
    game: cham({ items: ["bong1", "bong2", "bong3", "bong4"], size: 84, words: ["Vui", "Khỏe", "Xinh", "Giàu", "May", "Yêu", "Trẻ mãi"] }),
    hint: "Chạm bóng bay cho nổ",
    sends: "cả chùm bóng bay",
    unit: "bóng",
    deep: RUST,
    fall: "rocket",
    gift: GIFT,
    praise: ["Tuổi mới nhẹ nhàng, thong thả", "Tuổi mới rộn ràng niềm vui", "Tuổi mới bùng nổ!"],
  },
  "sinh-nhat-3": {
    game: hung({ hero: "bear", at: OVER, items: ["qua", "cup", "keo2", "dau"], gold: "sao2", words: ["Vui", "Khỏe", "Xinh", "Giàu", "May", "Yêu"], goldWord: "Ngôi sao +5" }),
    hint: "Kéo gấu qua lại để hứng quà",
    sends: "cả rổ quà",
    unit: "quà",
    deep: RUST,
    fall: "rocket",
    gift: GIFT,
    praise: ["Ít mà chất, tuổi mới an vui", "Quà đầy tay, tuổi mới thật vui", "Quà chất đầy nhà luôn!"],
  },

  "8-3": { game: trong({ items: FLOWERS, soil: 0.66, words: HER, end: "Cả vườn hoa nở vì bạn!" }), hint: "Chạm xuống đất để trồng hoa", sends: "một vườn hoa", unit: "hoa", deep: ROSE, fall: "petal", gift: LETTER },
  "8-3-2": { game: puzzle("8-3-2", 170, "Một bình hoa tặng bạn!"), hint: PUZZLE_HINT, sends: "một bức tranh hoa", unit: "mảnh", deep: ROSE, fall: "petal" },
  "8-3-3": {
    game: hung({ hero: "bunny", at: OVER, items: ["hoa1", "hoa2", "hoa3", "hoa5"], gold: "hoa4", words: HER, goldWord: "Hoa nắng +5" }),
    hint: "Kéo thỏ qua lại để hứng hoa",
    sends: "cả rổ hoa",
    unit: "hoa",
    deep: ROSE,
    fall: "petal",
    gift: LETTER,
    praise: ["Một bó nhỏ xinh, yêu thương thật lớn", "Hoa đầy rổ, niềm vui đầy ngày", "Cả vườn hoa về tay bạn!"],
  },

  "20-10": { game: cam({ items: FLOWERS, words: HER, end: "Bình hoa đẹp như bạn!" }), hint: "Chạm để cắm hoa vào bình", sends: "một bình hoa", unit: "hoa", deep: ROSE, fall: "petal", gift: LETTER },
  "20-10-2": {
    game: doi({ items: ["hoa1", "hoa2", "hoa3", "hoa4", "hoa5", "tim1"], words: HER, end: "Đủ đôi, trọn vẹn yêu thương!" }),
    hint: "Lật tìm hai hình giống nhau",
    sends: "những đóa hoa",
    unit: "đôi",
    deep: ROSE,
    fall: "petal",
    gift: LETTER,
  },
  "20-10-3": {
    game: qua({ items: ["hoa1", "hoa3", "tim3", "hoa5", "tim2"], words: HER, end: "Bất ngờ chưa!" }),
    hint: "Chạm liên tục để mở quà",
    sends: "một hộp quà",
    unit: "lần",
    deep: ROSE,
    fall: "petal",
  },

  "20-11": {
    game: hung({ hero: "owl", at: OVER, items: ["tao", "sach", "but", "hong2", "hd"], gold: "huychuong", words: TEACHER, goldWord: "Huy chương +5" }),
    hint: "Kéo cú mèo qua lại để hứng quà",
    sends: "lời tri ân",
    unit: "quà",
    deep: RUST,
    fall: "petal",
    gift: LETTER,
    praise: ["Quà nhỏ, lòng biết ơn thật lớn", "Một rổ đầy lòng biết ơn", "Điểm mười tròn trĩnh!"],
  },
  "20-11-2": { game: puzzle("20-11-2", 60, "Tri ân thầy cô!"), hint: PUZZLE_HINT, sends: "một bức tranh", unit: "mảnh", deep: RUST, fall: "petal" },
  "20-11-3": {
    game: trong({ items: ["hd", "hong2", "hoa5", "hd", "hoa1"], soil: 0.76, words: TEACHER, end: "Ơn thầy cô, mầm xanh nở hoa!" }),
    hint: "Chạm xuống đất để trồng hoa",
    sends: "một vườn hoa",
    unit: "hoa",
    deep: RUST,
    fall: "petal",
    gift: LETTER,
  },

  noel: {
    game: cay({ items: ["cau1", "cau2", "keo", "chuong", "banhgung"], words: ["Ấm áp", "An lành", "Vui", "May", "Yêu", "Bình an"], end: "Cây thông sáng đèn rồi!" }),
    hint: "Chạm vào cây để treo đồ trang trí",
    sends: "một cây thông",
    unit: "món",
    deep: RED,
    fall: "snow",
    gift: GIFT,
  },
  "noel-2": {
    game: hung({ hero: "deer", at: OVER, items: ["cau1", "cau2", "keo", "chuong", "banhgung", "qua"], gold: "sao", words: ["Ấm áp", "An lành", "Vui", "May", "Yêu"], goldWord: "Sao Noel +5" }),
    hint: "Kéo tuần lộc qua lại để hứng quà",
    sends: "cả rổ quà Noel",
    unit: "quà",
    deep: RED,
    fall: "snow",
    gift: GIFT,
    praise: ["Quà nhỏ xinh, đêm Noel ấm áp", "Quà đầy rổ, Noel thật vui", "Ông già Noel cũng phải nể!"],
  },
  "noel-3": { game: puzzle("noel-3", 250, "Giáng sinh ấm áp nhé!"), hint: PUZZLE_HINT, sends: "một bức tranh Noel", unit: "mảnh", deep: RED, fall: "snow" },

  valentine: {
    game: cham({ items: ["tim1", "tim2", "tim3", "tim4"], size: 76, words: ["Thương", "Nhớ", "Yêu", "Ôm", "Cưng", "Bên nhau"] }),
    hint: "Chạm vào những trái tim",
    sends: "thật nhiều trái tim",
    unit: "tim",
    deep: ROSE,
    fall: "heart",
    gift: LETTER,
    praise: ["Tim ít nhưng thương nhiều", "Tim đập rộn ràng rồi nhé", "Trái tim này là của bạn hết!"],
  },
  "valentine-2": {
    game: hung({ hero: "cat", at: OVER, items: ["tim1", "tim2", "tim4", "hoa5"], gold: "tim3", words: ["Thương", "Nhớ", "Yêu", "Ôm", "Cưng"], goldWord: "Tim vàng +5" }),
    hint: "Kéo mèo qua lại để hứng tim",
    sends: "cả rổ yêu thương",
    unit: "tim",
    deep: ROSE,
    fall: "heart",
    gift: LETTER,
    praise: ["Tim ít nhưng thương nhiều", "Yêu thương đầy rổ rồi nhé", "Trái tim này là của bạn hết!"],
  },
  "valentine-3": { game: puzzle("valentine-3", 130, "Ghép trọn một trái tim!"), hint: PUZZLE_HINT, sends: "một trái tim", unit: "mảnh", deep: ROSE, fall: "heart" },

  "trung-thu": {
    game: hung({ hero: "rabbit", at: OVER, items: ["mt1", "mt2", "ca", "hong", "buoi"], gold: "mt3", words: ["Vui", "Đoàn viên", "Ngọt", "Ấm", "An"], goldWord: "Đèn sao +5" }),
    hint: "Kéo thỏ ngọc để hứng bánh",
    sends: "mâm cỗ trông trăng",
    unit: "món",
    deep: RED,
    fall: "petal",
    gift: LETTER,
    praise: ["Cỗ nhỏ mà ấm cúng", "Mâm cỗ đầy, trăng tròn vành vạnh", "Mâm cỗ to nhất xóm!"],
  },
  "trung-thu-2": {
    game: den({ items: ["den1", "den2", "den3", "den4", "den5", "den6"], words: ["Bình an", "Đoàn viên", "Sức khỏe", "May mắn", "Yêu thương"], end: "Điều ước bay tới trăng rồi!" }),
    hint: "Chạm để thả đèn lên trời",
    sends: "những ngọn đèn",
    unit: "đèn",
    deep: RED,
    fall: "petal",
    gift: LETTER,
  },
  "trung-thu-3": {
    game: cat({ whole: "mooncake", halves: ["moonin1", "moonin2"], juice: "#ffb648", words: ["Tròn", "Đầy", "Ngọt"], end: "Trăng tròn, nhà đủ đầy!" }),
    hint: "Vuốt ngang bánh để cắt",
    sends: "một chiếc bánh",
    unit: "nhát",
    deep: RED,
    fall: "petal",
  },

  "tet-de": {
    game: hung({
      hero: "goat",
      at: [0.31, 0.36, 0.3],
      side: true,
      items: ["lixi", "lixi", "xu", "mai", "chung", "dua"],
      gold: "vang",
      words: ["Phúc", "Lộc", "Thọ", "Tài", "An", "Khang", "Vui", "Khỏe"],
      goldWord: "Đại lộc +5",
    }),
    hint: "Kéo dê qua lại để hứng lộc",
    sends: "lộc đầu xuân",
    unit: "lộc",
    deep: RED,
    fall: "rocket",
    gift: LIXI,
    praise: ["Của ít lòng nhiều, lộc về từ từ", "Lộc rủng rỉnh cả năm", "Lộc đầy nhà, cả năm sung túc"],
  },
  "tet-mam": {
    game: cat({ whole: "melon", halves: ["melonin1", "melonin2"], juice: "#ff5a52", words: ["Phúc", "Lộc", "Thọ"], end: "Ruột đỏ au, may mắn cả năm!" }),
    hint: "Vuốt ngang quả dưa để bổ",
    sends: "quả dưa đầu năm",
    unit: "nhát",
    deep: RED,
    fall: "rocket",
  },
  "tet-nhu": {
    game: phao({ words: ["Phúc", "Lộc", "Thọ", "An khang", "Thịnh vượng", "Như ý", "Phát tài"], end: "Chúc mừng năm mới!" }),
    hint: "Chạm lên trời để bắn pháo hoa",
    sends: "đêm pháo hoa",
    unit: "pháo",
    deep: RED,
    fall: "rocket",
  },
};
