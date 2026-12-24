import { ChangeEvent, useState } from "react";

import { visit } from "../track";
import { MAX_SONGS, Song, addSongs, removeMine, setCardSongOff, swapSongs } from "./mine";

export interface Music {
  songs: Song[];
  /** the card's own song is left out */
  off: boolean;
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** The songs of the slideshow, played one after another: the card's own, then those added from this device. */
const Songs = ({ code, card, music, onChange }: {
  code: string;
  /** the card has a song of its own */
  card: boolean;
  music: Music;
  onChange: (music: Music) => void;
}) => {
  const { songs, off } = music;
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const add = async (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!picked.length) return;
    const files = picked.slice(0, MAX_SONGS - songs.length);
    setNote("");
    setBusy(true);
    const { added, failed, full } = await addSongs(code, files);
    setBusy(false);
    onChange({ off, songs: [...songs, ...added] });
    if (added.length) visit("/slide-them-nhac");
    setNote(
      [
        full && `Máy hết chỗ lưu, mới thêm được ${added.length} bài.`,
        failed > 0 && `${failed} file không phát được. Vui lòng dùng nhạc MP3 hoặc M4A.`,
        picked.length > files.length && `Slide nhận tối đa ${MAX_SONGS} bài thêm.`,
      ]
        .filter(Boolean)
        .join(" "),
    );
  };
  const up = (i: number) => {
    swapSongs(songs[i].id, songs[i - 1].id);
    const next = [...songs];
    [next[i - 1], next[i]] = [next[i], next[i - 1]];
    onChange({ off, songs: next });
  };
  const useCard = (on: boolean) => {
    setCardSongOff(code, !on);
    onChange({ songs, off: !on });
  };

  const total = songs.length + (card && !off ? 1 : 0);
  return (
    <section>
      <h3>Nhạc</h3>
      <p>
        {total > 1
          ? `${total} bài phát lần lượt, hết thì quay lại từ đầu.`
          : total
            ? "Slide đang lặp lại một bài. Bạn thêm nhiều bài để phát lần lượt."
            : "Slide đang không có nhạc."}
      </p>
      {(card || songs.length > 0) && (
        <ol>
          {card && (
            <li className={off ? "off" : undefined}>
              <span>Nhạc của thiệp</span>
              <button type="button" onClick={() => useCard(off)}>
                {off ? "Dùng lại" : "Bỏ"}
              </button>
            </li>
          )}
          {songs.map((s, i) => (
            <li key={s.id}>
              <span>
                <b title={s.name}>{s.name}</b>
                {s.seconds > 0 && <small>{clock(s.seconds)}</small>}
              </span>
              {i > 0 && (
                <button type="button" onClick={() => up(i)} aria-label={`Đưa bài ${s.name} lên trước`}>
                  Lên
                </button>
              )}
              <button
                type="button"
                aria-label={`Bỏ bài ${s.name}`}
                onClick={() => {
                  removeMine([s.id], "songs");
                  onChange({ off, songs: songs.filter((x) => x !== s) });
                }}
              >
                Bỏ
              </button>
            </li>
          ))}
        </ol>
      )}
      {note && <p role="alert">{note}</p>}
      {songs.length < MAX_SONGS && (
        <label className={busy ? "s-main off" : "s-main"}>
          {busy ? "Đang thêm nhạc" : "Thêm nhạc"}
          <input type="file" accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.flac" multiple disabled={busy} onChange={add} />
        </label>
      )}
    </section>
  );
};

export default Songs;
