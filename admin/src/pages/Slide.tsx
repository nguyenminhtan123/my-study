import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";

import { PHOTO_LABELS, TEMPLATES } from "../catalog";
import { Invitation, PhotoSlot } from "../data";
import { canExport, exportMp4 } from "../slide/export";
import { fontsReady } from "../slide/fonts";
import { FPS, Scene, SlideText, buildScene, drawFrame } from "../slide/render";
import { themeOf } from "../slide/themes";
import { supabase } from "../supabase";

// The wedding slideshow for one invitation: the couple's photos as a video in the look of their card, to play on
// the screen at the party (landscape) or to post (upright). Preview here, then save as MP4.

const FORMATS = {
  wide: { label: "Ngang 16:9 · màn hình tiệc cưới", w: 1920, h: 1080 },
  tall: { label: "Dọc 9:16 · điện thoại, story", w: 1080, h: 1920 },
} as const;
type Format = keyof typeof FORMATS;

/** "2027-01-16T10:30:00+07:00" -> "16 · 01 · 2027" */
const dateLine = (iso: string) => {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]} · ${m[2]} · ${m[1]}` : "";
};

/** the card's photos in the order the card shows them, then the album, each once */
const photosOf = (row: Invitation): PhotoSlot[] => {
  const slots = TEMPLATES.find((t) => t.id === row.template_id)?.photos ?? Object.keys(row.data.photos ?? {});
  const out: PhotoSlot[] = [];
  const seen = new Set<string>();
  const add = (p?: PhotoSlot) => {
    if (p?.src && !seen.has(p.src)) {
      seen.add(p.src);
      out.push(p);
    }
  };
  for (const k of slots) add(row.data.photos?.[k]);
  for (const p of row.data.album ?? []) add(p);
  for (const p of Object.values(row.data.photos ?? {})) add(p);
  return out;
};

const SlidePage = ({ code }: { code: string }) => {
  const [row, setRow] = useState<Invitation | null>(null);
  const [error, setError] = useState("");
  const [format, setFormat] = useState<Format>("wide");
  const [per, setPer] = useState(5);
  const [photos, setPhotos] = useState<(PhotoSlot & { on: boolean })[]>([]);
  const [text, setText] = useState<SlideText | null>(null);
  const [music, setMusic] = useState<"none" | "card" | "file">("none");
  const [songFile, setSongFile] = useState<File | null>(null);
  const [scene, setScene] = useState<Scene | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<{ url: string; name: string; note: string } | null>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const clock = useRef({ start: 0, at: 0 });
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    supabase
      .from("invitations")
      .select("*")
      .eq("code", code)
      .single()
      .then(({ data, error }) => {
        if (error || !data) return setError("Không tìm thấy thiệp.");
        const r = data as Invitation;
        setRow(r);
        setPhotos(photosOf(r).map((p) => ({ ...p, on: true })));
        setText({
          opening: "Lễ thành hôn",
          groom: r.data.groom,
          bride: r.data.bride,
          date: dateLine(r.data.weddingISO),
          closingWord: "Cảm ơn",
          closing: "Cảm ơn quý khách đã đến chung vui cùng gia đình",
        });
        if (r.data.music?.startsWith("https://")) setMusic("card");
      });
  }, [code]);

  const theme = useMemo(() => (row ? themeOf(row.template_id) : null), [row]);
  // the preview follows the text a moment after typing stops, not at every key
  const [shown, setShown] = useState<SlideText | null>(null);
  useEffect(() => {
    const t = window.setTimeout(() => setShown(text), shown ? 600 : 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  const chosen = photos.filter((p) => p.on);
  const fmt = FORMATS[format];

  // the preview: the same drawing at half size, rebuilt when anything changes
  useEffect(() => {
    if (!theme || !shown || !chosen.length) return undefined;
    let gone = false;
    setPreparing(true);
    fontsReady(theme)
      .then(() => buildScene(theme, shown, chosen.map((p) => p.src), { width: fmt.w / 2, height: fmt.h / 2, perPhoto: per, card: 5 }))
      .then((sc) => {
        if (gone) return;
        setScene(sc);
        clock.current = { start: performance.now(), at: 0 };
        setPlaying(true);
      })
      .catch((e) => setError(String(e.message ?? e)))
      .finally(() => !gone && setPreparing(false));
    return () => {
      gone = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, shown, format, per, chosen.map((p) => p.src).join("|")]);

  useEffect(() => {
    const cv = preview.current;
    if (!cv || !scene) return undefined;
    cv.width = scene.opt.width;
    cv.height = scene.opt.height;
    const ctx = cv.getContext("2d")!;
    let raf = 0;
    const tick = (now: number) => {
      const c = clock.current;
      const t = playing ? (c.at + (now - c.start) / 1000) % scene.duration : c.at;
      drawFrame(ctx, scene, t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [scene, playing]);

  const toggle = () => {
    const c = clock.current;
    const now = performance.now();
    if (playing) c.at = scene ? (c.at + (now - c.start) / 1000) % scene.duration : 0;
    c.start = now;
    setPlaying(!playing);
  };

  const move = (i: number, dir: -1 | 1) =>
    setPhotos((ps) => {
      const a = [...ps];
      const j = i + dir;
      if (j < 0 || j >= a.length) return ps;
      [a[i], a[j]] = [a[j], a[i]];
      return a;
    });

  const setT = (k: keyof SlideText) => (e: ChangeEvent<HTMLInputElement>) => setText((t) => (t ? { ...t, [k]: e.target.value } : t));

  const run = async () => {
    if (!theme || !text || !row) return;
    setResult(null);
    setProgress(0);
    const ac = new AbortController();
    abort.current = ac;
    try {
      await fontsReady(theme);
      const sc = await buildScene(theme, text, chosen.map((p) => p.src), { width: fmt.w, height: fmt.h, perPhoto: per, card: 5 });
      let song: ArrayBuffer | null = null;
      if (music === "card" && row.data.music) song = await fetch(row.data.music).then((r) => r.arrayBuffer());
      if (music === "file" && songFile) song = await songFile.arrayBuffer();
      const { blob, audio } = await exportMp4(sc, song, setProgress, ac.signal);
      const name = `slide-cuoi-${code}-${format === "wide" ? "ngang" : "doc"}.mp4`;
      const note =
        song && !audio
          ? "Trình duyệt này không mã hoá được âm thanh nên video không có nhạc."
          : audio === "opus"
            ? "Nhạc được lưu dạng Opus: chạy tốt trên Chrome, VLC, điện thoại Android; nếu máy chiếu không phát được tiếng, hãy xuất bằng Chrome trên máy Mac hoặc Windows."
            : "";
      setResult({ url: URL.createObjectURL(blob), name, note });
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError(String((e as Error).message ?? e));
    } finally {
      setProgress(null);
      abort.current = null;
    }
  };

  if (error && !row) return <p className="error">{error}</p>;
  if (!row || !text) return <p className="muted">Đang tải…</p>;
  const tpl = TEMPLATES.find((t) => t.id === row.template_id);
  const seconds = scene ? Math.round(scene.duration) : 0;

  return (
    <div className="edit slide">
      <div className="row between">
        <h2>Slide cưới · {row.data.groom} &amp; {row.data.bride}</h2>
        <a href={`#/edit/${code}`}>‹ Về thiệp</a>
      </div>
      <p className="muted small">
        Video chạy ảnh cưới theo tông của {tpl?.name ?? row.template_id}: mở đầu là tên và ngày cưới, rồi từng ảnh (hoặc từng cặp ảnh dọc trên
        video ngang), cuối là lời cảm ơn. Xem thử bên dưới rồi bấm “Xuất video MP4”.
      </p>
      {!canExport() && (
        <p className="warn">Trình duyệt này chưa xuất được video. Hãy mở trang này bằng Chrome hoặc Edge bản mới trên máy tính.</p>
      )}

      <section className="card section">
        <div className={`slide-stage ${format}`}>
          <canvas ref={preview} onClick={toggle} />
          {preparing && <span className="slide-busy">Đang chuẩn bị…</span>}
        </div>
        <div className="row between small">
          <button type="button" onClick={toggle} disabled={!scene}>
            {playing ? "Tạm dừng" : "Xem tiếp"}
          </button>
          <span className="muted">
            {chosen.length} ảnh · khoảng {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")} phút
          </span>
        </div>
      </section>

      <section className="card section">
        <h3>Khổ video</h3>
        <div className="row">
          {(Object.keys(FORMATS) as Format[]).map((f) => (
            <label key={f} className="choice">
              <input type="radio" checked={format === f} onChange={() => setFormat(f)} /> {FORMATS[f].label}
            </label>
          ))}
        </div>
        <label className="field">
          <span>Mỗi ảnh hiện</span>
          <select value={per} onChange={(e) => setPer(Number(e.target.value))}>
            {[4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={s}>
                {s} giây
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="card section">
        <h3>Chữ trên slide</h3>
        <div className="grid2">
          <label className="field">
            <span>Dòng nhỏ trên tên</span>
            <input value={text.opening} onChange={setT("opening")} />
          </label>
          <label className="field">
            <span>Ngày cưới</span>
            <input value={text.date} onChange={setT("date")} />
          </label>
          <label className="field">
            <span>Tên chú rể</span>
            <input value={text.groom} onChange={setT("groom")} />
          </label>
          <label className="field">
            <span>Tên cô dâu</span>
            <input value={text.bride} onChange={setT("bride")} />
          </label>
          <label className="field">
            <span>Chữ lớn cuối video</span>
            <input value={text.closingWord} onChange={setT("closingWord")} />
          </label>
          <label className="field">
            <span>Dòng dưới</span>
            <input value={text.closing} onChange={setT("closing")} />
          </label>
        </div>
      </section>

      <section className="card section">
        <h3>Ảnh ({chosen.length}/{photos.length})</h3>
        <p className="muted small">Bỏ chọn ảnh không muốn đưa vào, dùng mũi tên để đổi thứ tự.</p>
        <div className="slide-photos">
          {photos.map((p, i) => (
            <figure key={p.src} className={p.on ? "" : "off"}>
              <img src={p.src} alt="" loading="lazy" onClick={() => setPhotos((ps) => ps.map((q, j) => (j === i ? { ...q, on: !q.on } : q)))} />
              <figcaption>
                <span>{PHOTO_LABELS[p.key] ?? p.label}</span>
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0}>
                  ‹
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === photos.length - 1}>
                  ›
                </button>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="card section">
        <h3>Nhạc</h3>
        <div className="row">
          <label className="choice">
            <input type="radio" checked={music === "none"} onChange={() => setMusic("none")} /> Không nhạc
          </label>
          {row.data.music?.startsWith("https://") && (
            <label className="choice">
              <input type="radio" checked={music === "card"} onChange={() => setMusic("card")} /> Bài hát riêng của thiệp
            </label>
          )}
          <label className="choice">
            <input type="radio" checked={music === "file"} onChange={() => setMusic("file")} /> Chọn file nhạc trên máy
          </label>
        </div>
        {music === "file" && <input type="file" accept="audio/*" onChange={(e) => setSongFile(e.target.files?.[0] ?? null)} />}
        <p className="muted small">Nhạc tự lặp lại nếu ngắn hơn video, nhỏ dần ở đầu và cuối. Nhạc chỉ dùng để ghép, không lưu lên máy chủ.</p>
      </section>

      {error && <p className="error">{error}</p>}
      <div className="savebar">
        {progress !== null ? (
          <>
            <progress value={progress} max={1} />
            <span className="small">Đang xuất {Math.round(progress * 100)}%</span>
            <button type="button" onClick={() => abort.current?.abort()}>
              Huỷ
            </button>
          </>
        ) : (
          <button
            className="primary"
            onClick={run}
            disabled={!canExport() || !chosen.length || (music === "file" && !songFile)}
          >
            Xuất video MP4 ({fmt.w}×{fmt.h})
          </button>
        )}
        {result && (
          <span className="small">
            <a className="button primary" href={result.url} download={result.name}>
              Tải video về
            </a>{" "}
            {result.note && <span className="warn">{result.note}</span>}
          </span>
        )}
      </div>
      <p className="muted small">Khi xuất, giữ tab này mở. Video {FPS} hình/giây, khoảng 1 phút xuất trong 1–2 phút tuỳ máy.</p>
    </div>
  );
};

export default SlidePage;
