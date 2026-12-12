import { ChangeEvent, useCallback, useEffect, useState } from "react";

import { supabase } from "../supabase";

// Trang "Ảnh AI" (#/art): Claude ghi danh sách ảnh cần vẽ (prompt) vào design/art-requests.json trên
// nhánh claude/art-requests của repo. Chủ repo chép prompt, vẽ bằng Gemini, rồi tải ảnh lên đây.
// Ảnh lưu nguyên bản (không nén) ở Supabase: media/art/<bộ>/<tên>.<đuôi>. Workflow art-pull trên
// nhánh đó kéo ảnh về repo để Claude dùng.
const REQUESTS =
  "https://raw.githubusercontent.com/nguyenminhtan123/my-study/claude/art-requests/design/art-requests.json";
const GEMINI = "https://gemini.google.com/app";

type Item = { name: string; title: string; prompt: string; ratio?: string };
type ArtSet = { id: string; title: string; note?: string; items: Item[] };

const folder = (set: string) => `art/${set}`;
const url = (path: string, v: number) =>
  `${supabase.storage.from("media").getPublicUrl(path).data.publicUrl}?v=${v}`;
const ext = (f: File) =>
  ({ "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" })[
    f.type
  ] ?? "png";

const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

const ArtItem = ({
  set,
  item,
  file,
  version,
  onDone,
}: {
  set: string;
  item: Item;
  file?: string;
  version: number;
  onDone: () => void;
}) => {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const openGemini = async () => {
    const ok = await copy(item.prompt);
    setMsg(ok ? "Đã chép prompt, dán vào Gemini." : "Hãy chép prompt bằng tay.");
    window.open(GEMINI, "_blank", "noopener");
  };

  const upload = async (f: File) => {
    if (!f.type.startsWith("image/")) return setMsg("Chỉ nhận file ảnh.");
    setBusy(true);
    setMsg("");
    // một ảnh cho mỗi ô: xoá bản cũ (có thể khác đuôi) rồi lưu bản mới
    if (file) await supabase.storage.from("media").remove([`${folder(set)}/${file}`]);
    const { error } = await supabase.storage
      .from("media")
      .upload(`${folder(set)}/${item.name}.${ext(f)}`, f, {
        contentType: f.type,
        cacheControl: "60",
        upsert: true,
      });
    setBusy(false);
    if (error) return setMsg(`Lỗi: ${error.message}`);
    setMsg("Đã lưu.");
    onDone();
  };

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) upload(f);
  };

  return (
    <div
      className="card art-item"
      onPaste={(e) => {
        const f = [...e.clipboardData.files].find((x) => x.type.startsWith("image/"));
        if (f) upload(f);
      }}
    >
      <div className="art-thumb">
        {file ? (
          <img src={url(`${folder(set)}/${file}`, version)} alt={item.title} />
        ) : (
          <span className="muted small">Chưa có ảnh</span>
        )}
      </div>
      <div className="art-body">
        <div className="row between">
          <b>{item.title}</b>
          {item.ratio && <span className="muted small">Khung {item.ratio}</span>}
        </div>
        <p className="art-prompt small">{item.prompt}</p>
        <div className="row">
          <button onClick={openGemini}>Chép prompt, mở Gemini</button>
          <label className={`button ${file ? "" : "primary"}`}>
            {busy ? "Đang lưu…" : file ? "Thay ảnh" : "Tải ảnh lên"}
            <input type="file" accept="image/*" hidden onChange={pick} disabled={busy} />
          </label>
        </div>
        {msg && <p className="small muted">{msg}</p>}
      </div>
    </div>
  );
};

const ArtPage = () => {
  const [sets, setSets] = useState<ArtSet[] | null>(null);
  const [files, setFiles] = useState<Record<string, Record<string, string>>>({});
  const [version, setVersion] = useState(Date.now());
  const [error, setError] = useState("");

  const refresh = useCallback(async (list: ArtSet[]) => {
    const out: Record<string, Record<string, string>> = {};
    for (const s of list) {
      const { data } = await supabase.storage.from("media").list(folder(s.id));
      out[s.id] = {};
      for (const f of data ?? []) out[s.id][f.name.replace(/\.[^.]+$/, "")] = f.name;
    }
    setFiles(out);
    setVersion(Date.now());
  }, []);

  useEffect(() => {
    fetch(`${REQUESTS}?t=${Date.now()}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${r.status}`))))
      .then((d: { sets: ArtSet[] }) => {
        setSets(d.sets);
        refresh(d.sets);
      })
      .catch((e) => setError(`Không tải được danh sách ảnh (${e.message}).`));
  }, [refresh]);

  return (
    <section className="art">
      <h2>Ảnh AI cho mẫu mới</h2>
      <p className="muted small">
        Bấm "Chép prompt, mở Gemini", dán prompt vào Gemini, lưu ảnh về máy rồi bấm "Tải ảnh
        lên" ở đúng ô. Nên vẽ cả bộ trong cùng một cuộc trò chuyện Gemini để ảnh đồng bộ.
      </p>
      {error && <p className="error">{error}</p>}
      {!sets && !error && <p className="muted">Đang tải…</p>}
      {sets?.map((s) => {
        const have = Object.keys(files[s.id] ?? {}).length;
        return (
          <div key={s.id} className="art-set">
            <div className="row between">
              <h3>{s.title}</h3>
              <span className="muted small">
                {have}/{s.items.length} ảnh
              </span>
            </div>
            {s.note && <p className="small">{s.note}</p>}
            {s.items.map((it) => (
              <ArtItem
                key={it.name}
                set={s.id}
                item={it}
                file={files[s.id]?.[it.name]}
                version={version}
                onDone={() => refresh(sets)}
              />
            ))}
          </div>
        );
      })}
    </section>
  );
};

export default ArtPage;
