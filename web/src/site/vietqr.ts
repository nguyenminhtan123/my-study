import qrcode from "qrcode-generator";

// A transfer QR that every Vietnamese bank app, and MoMo, reads: the NAPAS "VietQR" format (EMVCo, merchant presented).
const field = (id: string, value: string) => id + String(value.length).padStart(2, "0") + value;

/** CRC-16/CCITT-FALSE, as the format asks */
const crc = (s: string) => {
  let c = 0xffff;
  for (let i = 0; i < s.length; i += 1) {
    c ^= s.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b += 1) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
  }
  return c.toString(16).toUpperCase().padStart(4, "0");
};

export interface Transfer {
  bin: string;
  bank: string;
  account: string;
  holder: string;
  amount: number;
  /** what the transfer says: the card's code */
  code: string;
}

export const vietQr = ({ bin, account, amount, code }: Transfer) => {
  const to = field("00", "A000000727") + field("01", field("00", bin) + field("01", account)) + field("02", "QRIBFTTA");
  const body =
    field("00", "01") + field("01", "12") + field("38", to) + field("53", "704") + field("54", String(amount)) +
    field("58", "VN") + field("62", field("08", code)) + "6304";
  return body + crc(body);
};

/** The QR as a picture to scan, or to keep in the phone's photos and pick from the bank app. */
export const qrPicture = (t: Transfer, lines: string[]) => {
  const qr = qrcode(0, "M");
  qr.addData(vietQr(t));
  qr.make();
  const n = qr.getModuleCount();
  const cell = Math.floor(560 / n);
  const side = cell * n;
  const [w, pad] = [720, 60];
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = pad + side + (lines.length ? 70 + lines.length * 44 : pad);
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#fffdf8";
  ctx.fillRect(0, 0, w, cv.height);
  ctx.fillStyle = "#3a120e";
  const x0 = Math.round((w - side) / 2);
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) if (qr.isDark(y, x)) ctx.fillRect(x0 + x * cell, pad + y * cell, cell, cell);
  ctx.textAlign = "center";
  lines.forEach((l, i) => {
    ctx.font = `${i ? 500 : 700} ${i ? 28 : 34}px "Be Vietnam Pro", system-ui, sans-serif`;
    ctx.fillStyle = i ? "#4b1c17" : "#a91d28";
    ctx.fillText(l, w / 2, pad + side + 60 + i * 44, w - 40);
  });
  return cv.toDataURL("image/png");
};
