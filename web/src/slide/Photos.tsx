import { ChangeEvent, useEffect, useRef, useState } from "react";

import { visit } from "../track";
import Songs, { Music } from "./Songs";
import { MAX_MINE, Mine, addMine, removeMine } from "./mine";

/** Adds the couple's photos and songs to the slideshow, from this device and kept on it. */
const Photos = ({ code, card, mine, onChange, cardSong, music, onMusic, onClose }: {
  code: string;
  /** how many of the photos shown come from the card; 0 for a sample's */
  card: number;
  mine: Mine[];
  onChange: (mine: Mine[]) => void;
  cardSong: boolean;
  music: Music;
  onMusic: (music: Music) => void;
  onClose: () => void;
}) => {
  const box = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState<{ done: number; all: number } | null>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (box.current && !box.current.open) box.current.showModal();
  }, []);

  const add = async (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!picked.length) return;
    const files = picked.slice(0, MAX_MINE - mine.length);
    setNote("");
    setBusy({ done: 0, all: files.length });
    const { added, failed, full } = await addMine(code, files, (done) => setBusy({ done, all: files.length }));
    setBusy(null);
    onChange([...mine, ...added]);
    if (added.length) visit("/slide-them-anh");
    setNote(
      [
        full && `Máy hết chỗ lưu, mới thêm được ${added.length} ảnh.`,
        failed > 0 && `${failed} ảnh không đọc được. Vui lòng dùng ảnh JPG hoặc PNG.`,
        picked.length > files.length && `Slide nhận tối đa ${MAX_MINE} ảnh thêm.`,
      ]
        .filter(Boolean)
        .join(" "),
    );
  };
  const drop = (gone: Mine[]) => {
    removeMine(gone.map((p) => p.id));
    onChange(mine.filter((p) => !gone.includes(p)));
  };

  const total = card + mine.length;
  return (
    // closing half way would leave photos added without being shown
    <dialog ref={box} className="s-save s-photos" aria-label="Ảnh và nhạc của slide" onClose={onClose} onCancel={(e) => busy && e.preventDefault()}>
      <h2>Ảnh và nhạc</h2>
      <p>
        <b>Ảnh và nhạc thêm ở đây chỉ lưu trên máy này.</b> Hãy thêm trên máy sẽ chiếu ở tiệc, hoặc tải video về để chép sang máy khác.
      </p>
      <section>
        <h3>Ảnh</h3>
        <p>
          {total ? `Slide đang chạy ${total} ảnh của hai bạn${card && mine.length ? `, trong đó ${card} ảnh lấy từ thiệp` : ""}.` : "Slide đang dùng ảnh mẫu. Khi bạn thêm ảnh, ảnh mẫu sẽ tự bỏ đi."}{" "}
          Bạn chọn được nhiều ảnh một lần, tối đa {MAX_MINE} ảnh.
        </p>
        {busy && (
          <p role="status">
            <progress value={busy.done} max={busy.all} aria-label="Tiến độ thêm ảnh" />
            Đang thêm ảnh {Math.min(busy.done + 1, busy.all)}/{busy.all}
          </p>
        )}
        {note && <p role="alert">{note}</p>}
        {mine.length > 0 && (
          <ul>
            {mine.map((p, i) => (
              <li key={p.id}>
                <img src={p.thumb} alt={`Ảnh thêm ${i + 1}`} loading="lazy" />
                <button type="button" onClick={() => drop([p])} disabled={!!busy} aria-label={`Bỏ ảnh thêm ${i + 1}`}>
                  Bỏ
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="s-more">
          {mine.length > 1 && (
            <button type="button" disabled={!!busy} onClick={() => window.confirm(`Bỏ cả ${mine.length} ảnh đã thêm?`) && drop(mine)}>
              Bỏ hết
            </button>
          )}
          {mine.length < MAX_MINE && (
            <label className={busy ? "s-main off" : "s-main"}>
              Thêm ảnh
              <input type="file" accept="image/*" multiple disabled={!!busy} onChange={add} />
            </label>
          )}
        </div>
      </section>
      <Songs code={code} card={cardSong} music={music} onChange={onMusic} />
      <div className="s-row">
        <button type="button" disabled={!!busy} onClick={() => box.current?.close()}>
          Xong
        </button>
      </div>
    </dialog>
  );
};

export default Photos;
