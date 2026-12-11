import { ComponentType } from "react";

import { WeddingData } from "@/core/types";
import Template01 from "@/templates/t01";
import thumb01 from "@/static/thumbs/t01.jpg";
import { demoData as demoData01 } from "@/templates/t01/demo-data";
import Template03 from "@/templates/t03";
import thumb03 from "@/static/thumbs/t03.jpg";
import { demoData as demoData03 } from "@/templates/t03/demo-data";
import Template10 from "@/templates/t10";
import thumb10 from "@/static/thumbs/t10.jpg";
import { demoData as demoData10 } from "@/templates/t10/demo-data";
import Template11 from "@/templates/t11";
import thumb11 from "@/static/thumbs/t11.jpg";
import { demoData as demoData11 } from "@/templates/t11/demo-data";
import Template13 from "@/templates/t13";
import thumb13 from "@/static/thumbs/t13.jpg";
import { demoData as demoData13 } from "@/templates/t13/demo-data";
import Template14 from "@/templates/t14";
import thumb14 from "@/static/thumbs/t14.jpg";
import { demoData as demoData14 } from "@/templates/t14/demo-data";
import Template15 from "@/templates/t15";
import thumb15 from "@/static/thumbs/t15.jpg";
import { demoData as demoData15 } from "@/templates/t15/demo-data";
import Template16 from "@/templates/t16";
import thumb16 from "@/static/thumbs/t16.jpg";
import { demoData as demoData16 } from "@/templates/t16/demo-data";
import Template17 from "@/templates/t17";
import thumb17 from "@/static/thumbs/t17.jpg";
import { demoData as demoData17 } from "@/templates/t17/demo-data";
import Template19 from "@/templates/t19";
import thumb19 from "@/static/thumbs/t19.jpg";
import { demoData as demoData19 } from "@/templates/t19/demo-data";
import Template20 from "@/templates/t20";
import thumb20 from "@/static/thumbs/t20.jpg";
import { demoData as demoData20 } from "@/templates/t20/demo-data";
import Template22 from "@/templates/t22";
import thumb22 from "@/static/thumbs/t22.jpg";
import { demoData as demoData22 } from "@/templates/t22/demo-data";
import Template25 from "@/templates/t25";
import thumb25 from "@/static/thumbs/t25.jpg";
import { demoData as demoData25 } from "@/templates/t25/demo-data";
import Template26 from "@/templates/t26";
import thumb26 from "@/static/thumbs/t26.jpg";
import { demoData as demoData26 } from "@/templates/t26/demo-data";
import Template27 from "@/templates/t27";
import thumb27 from "@/static/thumbs/t27.jpg";
import { demoData as demoData27 } from "@/templates/t27/demo-data";
import Template28 from "@/templates/t28";
import thumb28 from "@/static/thumbs/t28.jpg";
import { demoData as demoData28 } from "@/templates/t28/demo-data";
import Template29 from "@/templates/t29";
import thumb29 from "@/static/thumbs/t29.jpg";
import { demoData as demoData29 } from "@/templates/t29/demo-data";
import Template30 from "@/templates/t30";
import thumb30 from "@/static/thumbs/t30.jpg";
import { demoData as demoData30 } from "@/templates/t30/demo-data";
import Template31 from "@/templates/t31";
import thumb31 from "@/static/thumbs/t31.jpg";
import { demoData as demoData31 } from "@/templates/t31/demo-data";
import Template32 from "@/templates/t32";
import thumb32 from "@/static/thumbs/t32.jpg";
import { demoData as demoData32 } from "@/templates/t32/demo-data";
import Template33 from "@/templates/t33";
import thumb33 from "@/static/thumbs/t33.jpg";
import { demoData as demoData33 } from "@/templates/t33/demo-data";
import Template34 from "@/templates/t34";
import thumb34 from "@/static/thumbs/t34.jpg";
import { demoData as demoData34 } from "@/templates/t34/demo-data";
import Template35 from "@/templates/t35";
import thumb35 from "@/static/thumbs/t35.jpg";
import { demoData as demoData35 } from "@/templates/t35/demo-data";
import Template36 from "@/templates/t36";
import thumb36 from "@/static/thumbs/t36.jpg";
import { demoData as demoData36 } from "@/templates/t36/demo-data";
import Template38 from "@/templates/t38";
import thumb38 from "@/static/thumbs/t38.jpg";
import { demoData as demoData38 } from "@/templates/t38/demo-data";

export interface TemplateEntry {
  id: string;
  name: string;
  thumbnail: string;
  Component: ComponentType<{ data: WeddingData }>;
  demoData: WeddingData;
}

export const templates: TemplateEntry[] = [
  // shown first in the gallery (owner's picks), then the rest in number order
  {
    id: "t01",
    name: "Mẫu 1",
    thumbnail: thumb01,
    Component: Template01,
    demoData: demoData01,
  },
  {
    id: "t33",
    name: "Mẫu 2 · Nắng đồng hoa",
    thumbnail: thumb33,
    Component: Template33,
    demoData: demoData33,
  },
  {
    id: "t32",
    name: "Mẫu 3 · Hoa hồng pastel",
    thumbnail: thumb32,
    Component: Template32,
    demoData: demoData32,
  },
  {
    id: "t31",
    name: "Mẫu 4 · Lễ đường",
    thumbnail: thumb31,
    Component: Template31,
    demoData: demoData31,
  },
  {
    id: "t03",
    name: "Mẫu 5 · Trầu cau",
    thumbnail: thumb03,
    Component: Template03,
    demoData: demoData03,
  },
  {
    id: "t10",
    name: "Mẫu 6 · Nhẫn cưới",
    thumbnail: thumb10,
    Component: Template10,
    demoData: demoData10,
  },
  {
    id: "t11",
    name: "Mẫu 7 · Đỏ rượu & kem",
    thumbnail: thumb11,
    Component: Template11,
    demoData: demoData11,
  },
  {
    id: "t15",
    name: "Mẫu 8 · Hỷ đỏ",
    thumbnail: thumb15,
    Component: Template15,
    demoData: demoData15,
  },
  {
    id: "t19",
    name: "Mẫu 9 · Tiệc cưới lung linh",
    thumbnail: thumb19,
    Component: Template19,
    demoData: demoData19,
  },
  {
    id: "t22",
    name: "Mẫu 10 · Champagne",
    thumbnail: thumb22,
    Component: Template22,
    demoData: demoData22,
  },
  {
    id: "t13",
    name: "Mẫu 11 · Xanh cổ điển",
    thumbnail: thumb13,
    Component: Template13,
    demoData: demoData13,
  },
  {
    id: "t14",
    name: "Mẫu 12 · Lối vào lễ đường",
    thumbnail: thumb14,
    Component: Template14,
    demoData: demoData14,
  },
  {
    id: "t16",
    name: "Mẫu 13 · Oải hương",
    thumbnail: thumb16,
    Component: Template16,
    demoData: demoData16,
  },
  {
    id: "t17",
    name: "Mẫu 14 · Bó hoa cô dâu",
    thumbnail: thumb17,
    Component: Template17,
    demoData: demoData17,
  },
  {
    id: "t20",
    name: "Mẫu 15 · Bánh cưới",
    thumbnail: thumb20,
    Component: Template20,
    demoData: demoData20,
  },
  {
    id: "t25",
    name: "Mẫu 16 · Lụa Be",
    thumbnail: thumb25,
    Component: Template25,
    demoData: demoData25,
  },
  {
    id: "t26",
    name: "Mẫu 17 · Song Hỷ đỏ",
    thumbnail: thumb26,
    Component: Template26,
    demoData: demoData26,
  },
  {
    id: "t27",
    name: "Mẫu 18 · Vườn Xanh",
    thumbnail: thumb27,
    Component: Template27,
    demoData: demoData27,
  },
  {
    id: "t28",
    name: "Mẫu 19 · Đèn lồng Hội An",
    thumbnail: thumb28,
    Component: Template28,
    demoData: demoData28,
  },
  {
    id: "t29",
    name: "Mẫu 20 · Sen hồng",
    thumbnail: thumb29,
    Component: Template29,
    demoData: demoData29,
  },
  {
    id: "t30",
    name: "Mẫu 21 · Bình minh biển",
    thumbnail: thumb30,
    Component: Template30,
    demoData: demoData30,
  },
  {
    id: "t34",
    name: "Mẫu 22 · Ô cửa vòm",
    thumbnail: thumb34,
    Component: Template34,
    demoData: demoData34,
  },
  {
    id: "t35",
    name: "Mẫu 23 · Ngày ấy",
    thumbnail: thumb35,
    Component: Template35,
    demoData: demoData35,
  },
  {
    id: "t36",
    name: "Mẫu 24 · Bảng ký tên",
    thumbnail: thumb36,
    Component: Template36,
    demoData: demoData36,
  },
  {
    id: "t38",
    name: "Mẫu 25 · Thư tay bướm vàng",
    thumbnail: thumb38,
    Component: Template38,
    demoData: demoData38,
  },
];

export const getTemplate = (id: string) =>
  templates.find((template) => template.id === id);
