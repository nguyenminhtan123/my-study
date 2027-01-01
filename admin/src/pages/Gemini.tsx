import { useState } from "react";

import { Head } from "../ui";

// Prompts for drawing template art with Google Gemini, each with a copy button (copying from a chat on the phone is
// awkward) and a button that opens Gemini. Gemini itself cannot be shown inside this page: Google refuses to be
// framed by other sites, so it opens in a new tab.
const GEMINI = "https://gemini.google.com/app";

type Prompt = { title: string; note?: string; text: string };
type Group = { name: string; prompts: Prompt[] };

const GROUPS: Group[] = [
  {
    name: "Mẫu 25 · Tên kết hoa",
    prompts: [
      {
        title: "Hoa lấp vào lòng chữ",
        text: "Top-down photo of fresh blush pink and peach garden roses with soft pink hydrangea, bright and cheerful wedding flowers, warm sunny light, petals full of color, filling the whole frame edge to edge",
      },
      {
        title: "Hoa rời rải quanh chữ",
        text: "A few single fresh flowers far apart on a plain white background: small blush pink roses, peach rose buds, pink hydrangea florets, tiny bright green leaves, cheerful wedding style, top-down view",
      },
      {
        title: "Chùm hoa góc",
        text: "A light airy corner spray of fresh blush pink and peach roses with small green leaves and a few tiny white flowers, plenty of empty space, cheerful wedding style, on a plain white background, top-down",
      },
      {
        title: "Dải hoa dày ở đáy thiệp",
        note: "Giống mép dưới của tranh hoa khô; tông ấm, không tím.",
        text: "A long horizontal band of densely packed fresh coral pink and peach roses with pink hydrangea, small green leaves and tiny white baby's breath, warm cheerful wedding colors, on a plain white background, top-down, edge to edge from left to right",
      },
      {
        title: "Khung gỗ sáng",
        note: "Nếu muốn thiệp có khung gỗ như tranh hoa.",
        text: "An empty light natural wood picture frame, thin, seen straight from the front, the inside completely plain white, on a plain white background",
      },
      {
        title: "Bướm",
        text: "Two small pastel pink butterflies, separate, on a plain white background",
      },
      {
        title: "Giấy kraft",
        text: "A small piece of warm kraft paper with torn edges, blank, on a plain white background",
      },
    ],
  },
  {
    name: "Dùng chung",
    prompts: [
      {
        title: "Luôn thêm vào cuối mọi lệnh",
        note: "Giữ tông ấm, tươi; nền trắng trơn để tách nền.",
        text: "Warm, bright and cheerful colors (coral, peach, warm pink, cream, gold); no grey, no lilac, no cold or faded tones. Plain white background, no text, no watermark.",
      },
    ],
  },
];

const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // older browsers: select a hidden textarea and copy it
    const t = document.createElement("textarea");
    t.value = text;
    t.style.position = "fixed";
    t.style.opacity = "0";
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand("copy");
    t.remove();
    return ok;
  }
};

const PromptCard = ({ p }: { p: Prompt }) => {
  const [done, setDone] = useState("");
  const doCopy = async (open: boolean) => {
    const ok = await copy(p.text);
    setDone(ok ? "Đã copy" : "Chưa copy được, bấm giữ vào chữ để copy");
    window.setTimeout(() => setDone(""), 2500);
    if (open) window.open(GEMINI, "_blank", "noopener");
  };
  return (
    <div className="card prompt">
      <h3>{p.title}</h3>
      {p.note && <p className="muted small">{p.note}</p>}
      <p className="prompt-text">{p.text}</p>
      <div className="prompt-actions">
        <button onClick={() => doCopy(false)}>Copy</button>
        <button className="primary" onClick={() => doCopy(true)}>
          Copy và mở Gemini
        </button>
        {done && <span className="muted small">{done}</span>}
      </div>
    </div>
  );
};

const GeminiPage = () => {
  const [own, setOwn] = useState("");
  return (
    <div className="gemini">
      <Head title="Vẽ hình bằng Gemini" />
      <div className="card">
        <p className="muted small">
          Google không cho nhúng Gemini vào trang khác, nên Gemini mở ở tab mới. Bấm "Copy và mở Gemini" rồi dán vào ô
          chat của Gemini.
        </p>
        <a className="primary button-link" href={GEMINI} target="_blank" rel="noopener noreferrer">
          Mở Gemini
        </a>
      </div>
      {GROUPS.map((g) => (
        <section key={g.name}>
          <h2 className="group-title">{g.name}</h2>
          {g.prompts.map((p) => (
            <PromptCard key={p.title} p={p} />
          ))}
        </section>
      ))}
      <section>
        <h2 className="group-title">Lệnh tự viết</h2>
        <div className="card prompt">
          <textarea rows={4} value={own} placeholder="Gõ hoặc dán lệnh ở đây rồi copy" onChange={(e) => setOwn(e.target.value)} />
          <div className="prompt-actions">
            <PromptButtons text={own} />
          </div>
        </div>
      </section>
    </div>
  );
};

const PromptButtons = ({ text }: { text: string }) => {
  const [done, setDone] = useState("");
  const go = async (open: boolean) => {
    if (!text.trim()) return;
    const ok = await copy(text);
    setDone(ok ? "Đã copy" : "Chưa copy được");
    window.setTimeout(() => setDone(""), 2500);
    if (open) window.open(GEMINI, "_blank", "noopener");
  };
  return (
    <>
      <button onClick={() => go(false)}>Copy</button>
      <button className="primary" onClick={() => go(true)}>
        Copy và mở Gemini
      </button>
      {done && <span className="muted small">{done}</span>}
    </>
  );
};

export default GeminiPage;
