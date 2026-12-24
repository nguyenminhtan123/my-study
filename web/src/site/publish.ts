import { ApiError, removeFiles, rpc, uploadFile } from "../api";
import { Form, Pic, cardData, mapPics } from "./form";
import { CardKey } from "./store";

// "Nguyễn Minh Khôi" -> "khoi"
const slug = (name: string) =>
  (name.trim().split(/\s+/).pop() ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 16);

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
const random = (n: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => ALPHABET[b % ALPHABET.length]).join("");

const reserve = async (form: Form): Promise<CardKey> => {
  const bare = mapPics({ ...form, slots: {}, album: [] }, (p) => ({ ...p, src: "" }));
  for (let tries = 0; ; tries += 1) {
    const head = [slug(form.groom), slug(form.bride)].filter(Boolean).join("-") || "thiep";
    const card = { code: `${head}-${random(6)}`, key: random(40) };
    try {
      await rpc("free_create", {
        p_code: card.code,
        p_key: card.key,
        p_template: form.templateId,
        p_data: cardData(bare),
      });
      return card;
    } catch (e) {
      if (!(e instanceof ApiError && e.code === "taken") || tries >= 3) throw e;
    }
  }
};

/**
 * Puts the card online, or saves changes to one that already is. `onProgress` hears of every step that must
 * survive a failure halfway (the reserved code, each uploaded photo), so trying again picks up from there.
 */
export const publish = async (
  start: Form,
  card: CardKey | undefined,
  onProgress: (form: Form, card: CardKey, label: string) => void,
): Promise<CardKey> => {
  let form = start;
  const mine = card ?? (await reserve(form));
  onProgress(form, mine, "Đang tạo thiệp…");

  const waiting = new Map<string, Pic>();
  mapPics(form, (p) => {
    if (p.blob) waiting.set(p.id, p);
    return p;
  });
  const pics = [...waiting.values()];
  for (let i = 0; i < pics.length; i += 1) {
    onProgress(form, mine, `Đang tải ảnh ${i + 1}/${pics.length}…`);
    const [path] = await rpc<string[]>("free_upload", { p_code: mine.code, p_key: mine.key, p_count: 1 });
    const src = await uploadFile(path, pics[i].blob!);
    form = mapPics(form, (p) => (p.id === pics[i].id ? { id: p.id, ratio: p.ratio, src } : p));
  }
  onProgress(form, mine, "Đang lưu…");
  const unused = await rpc<string[]>("free_save", {
    p_code: mine.code,
    p_key: mine.key,
    p_template: form.templateId,
    p_data: cardData(form),
  });
  await removeFiles(unused);
  return mine;
};
