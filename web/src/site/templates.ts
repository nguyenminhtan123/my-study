import { TEMPLATES } from "../../../admin/src/catalog";
import { templateName } from "./form";

/** What each template looks like, for its own page and for search engines. */
const ABOUT: Record<string, string> = {
  t01: "Ảnh cưới lớn mở đầu thiệp, tên hai bạn đặt ngay trên ảnh, phía dưới là chuyện tình của hai bạn bên ngày cưới. Chữ đỏ rượu trên nền kem ấm, hợp với ảnh chụp ngoài trời lúc hoàng hôn.",
  t33: "Đồng hoa dại ngập nắng chuyển động phía sau, ảnh cưới bay lên trong khung kính bo góc rồi tên hai bạn tự viết ra. Hợp với ảnh chụp ngoài trời, giữa hoa lá.",
  t32: "Bó hoa hồng phấn đi suốt tấm thiệp, cánh hồng rơi nhẹ, hoa kết thành trái tim quanh ngày cưới. Tông hồng kem mềm mại, dành cho cô dâu thích hoa.",
  t31: "Cửa lễ đường mở ra, khách bước vào lối đi trải hoa hồng và lan trắng. Nền ngà điểm vàng champagne, sang trọng cho tiệc trong nhà hàng hay lễ ở nhà thờ.",
  t03: "Mâm trầu cau và hoa trên nền đỏ đậm, chữ hỷ vàng đặt giữa. Mẫu truyền thống, hợp với lễ ăn hỏi, vu quy và thành hôn.",
  t10: "Hộp nhẫn cưới trong khung tròn, nền kem thoáng, chữ nhỏ thanh. Mẫu tối giản cho hai bạn thích sự nhẹ nhàng.",
  t11: "Bìa đỏ rượu với tấm thẻ ngày cưới, xuống dưới là nền kem và ảnh cưới viền răng cưa như con tem. Đậm màu, cổ điển và ấm.",
  t15: "Cô dâu chú rể trong áo cưới truyền thống nâng chén trà, dấu hỷ vàng trên nền đỏ. Dành cho ảnh áo dài, áo tấc và lễ gia tiên.",
  t19: "Bàn tiệc dài dưới giàn lá thắp đèn, tên hai bạn hiện lên giữa ánh đèn. Hợp với tiệc sân vườn và tiệc tối.",
  t22: "Hai ly champagne chạm nhau trong ánh đèn vàng, chữ vàng trên nền nâu tối. Dành cho tiệc cưới buổi tối.",
  t13: "Ảnh cưới như tấm polaroid ghim trên giấy kem, dấu tên lồng trong vòng tròn và nét vẽ tay màu xanh. Cổ điển, hợp với đám cưới gần biển.",
  t14: "Chùm bóng bay giữ tấm bảng tên trước cổng hoa, khách thả bóng để mở thiệp rồi bước vào lối đi. Vui và nhiều hoa.",
  t16: "Giàn hoa tím rủ xuống lối vào lễ cưới ngoài trời, tên hai bạn viết tay mềm mại. Dành cho đám cưới sân vườn.",
  t17: "Cô dâu ôm bó hoa hồng cam đào, dải ruy băng hồng ghi ngày cưới. Tông cam ấm và tươi.",
  t20: "Bàn hoa, nến và ly rượu trong khung vòm trên nền kem hồng. Ngọt ngào, nhẹ nhàng.",
  t25: "Ảnh chân dung hai bạn lấp đầy trang đầu, ngày cưới và lời nhắn đặt ngay bên dưới. Có ảnh riêng cho cô dâu và chú rể, hợp với bộ ảnh chụp studio.",
  t26: "Cửa đỏ mở ra với chữ Song Hỷ dát vàng, ngày cưới có cả âm lịch. Đỏ son và vàng, đúng không khí cưới Việt.",
  t27: "Phong bì giấy mở ra hai tấm polaroid, lá bạch đàn điểm quanh trang. Dành cho ảnh chụp trong vườn, ngoài đồng cỏ.",
  t28: "Đèn lồng và hoa giấy phố cổ vẽ màu nước, mở đầu bằng chiếc quạt xòe. Hợp với ảnh áo dài và ảnh chụp ở Hội An.",
  t29: "Đầm sen vẽ kiểu tranh thủy mặc trên lụa, búp sen nở để mở thiệp, ảnh cưới nằm trong khung tròn. Dịu dàng và rất Việt.",
  t30: "Mặt trời mọc trên biển vẽ như tranh sơn dầu, ảnh cưới phủ nắng vàng tràn màn hình. Dành cho ảnh chụp ở biển và tiệc cưới bãi biển.",
  t34: "Ảnh cưới nhìn qua ô cửa vòm khoét trên giấy, ngày cưới là con số lớn ở chân ô. Hiện đại, gọn, làm nổi ảnh.",
  t35: "Ảnh hồi bé của cô dâu và chú rể nằm trong khung vàng do chính hai bạn giơ lên, rồi tới ảnh cưới bây giờ. Dễ thương, khách nào cũng mỉm cười.",
  t36: "Bộ ảnh cưới xếp thành hình trái tim giữa những lời chúc viết tay, giống tấm bảng ký tên ở tiệc. Càng nhiều ảnh càng đẹp.",
};

const slugOf = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const PAGES = TEMPLATES.map((t) => {
  const name = templateName(t.id);
  return { id: t.id, name, about: ABOUT[t.id] ?? "", path: `/mau/${slugOf(name)}` };
});
export type TemplateInfo = (typeof PAGES)[number];
export const pageAt = (pathname: string) => PAGES.find((p) => p.path === pathname.replace(/\/$/, ""));
export const pageOf = (id: string) => PAGES.find((p) => p.id === id)!;
