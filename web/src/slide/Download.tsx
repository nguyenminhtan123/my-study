import { useEffect, useRef, useState } from "react";

import { canExport, exportMp4 } from "../../../admin/src/slide/export";
import { manageLink } from "../card/row";
import { visit } from "../track";
import { Show, prepare } from "./show";

/** 95 → "1 phút 35 giây" */
const long = (s: number) => `${Math.floor(s / 60)} phút${Math.round(s % 60) ? ` ${Math.round(s % 60)} giây` : ""}`;

const FORMATS = {
  wide: { label: "Ngang 16:9", use: "Màn hình tiệc cưới, máy tính", w: 1920, h: 1080 },
  tall: { label: "Dọc 9:16", use: "Điện thoại, story", w: 1080, h: 1920 },
};
type Format = keyof typeof FORMATS;

/** Saves the slideshow as an MP4, made on the visitor's own device. */
const Download = ({ show, onClose }: { show: Show; onClose: () => void }) => {
  const box = useRef<HTMLDialogElement>(null);
  const [format, setFormat] = useState<Format>("wide");
  const [progress, setProgress] = useState<number | null>(null);
  const [file, setFile] = useState<{ url: string; name: string; note: string } | null>(null);
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(0);
  const job = useRef<AbortController | null>(null);

  useEffect(() => {
    if (box.current && !box.current.open) box.current.showModal();
    return () => job.current?.abort();
  }, []);
  useEffect(() => {
    let gone = false;
    prepare(show, FORMATS[format].w, FORMATS[format].h, false).then(
      (sc) => !gone && setSeconds(sc.duration),
      () => undefined,
    );
    return () => {
      gone = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [format]);
  useEffect(() => () => void (file && URL.revokeObjectURL(file.url)), [file]);

  const run = async () => {
    const ac = new AbortController();
    job.current = ac;
    setError("");
    setFile(null);
    setProgress(0);
    try {
      const { w, h } = FORMATS[format];
      const scene = await prepare(show, w, h, false);
      const songs = show.songs.map((src) => () => fetch(src).then((r) => (r.ok ? r.arrayBuffer() : null)));
      const { blob, audio } = await exportMp4(scene, songs, setProgress, ac.signal);
      visit(`/slide-tai-ve/${format === "wide" ? "ngang" : "doc"}`);
      setFile({
        url: URL.createObjectURL(blob),
        name: `slide-cuoi-${format === "wide" ? "ngang" : "doc"}.mp4`,
        note: audio
          ? audio === "opus"
            ? "Nhạc lưu dạng Opus. Nếu máy chiếu không phát được tiếng, hãy tạo lại bằng Chrome trên Windows hoặc Mac."
            : ""
          : songs.length
            ? "Trình duyệt này không lưu được nhạc, video không có tiếng."
            : "",
      });
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError("Chưa tạo được video. Vui lòng thử lại bằng Chrome hoặc Edge trên máy tính.");
    } finally {
      setProgress(null);
    }
  };

  return (
    <dialog ref={box} className="s-save" aria-label="Tải video slide cưới" onClose={onClose}>
      <h2>Tải video</h2>
      {show.trial ? (
        <p>
          Bản dùng thử hỗ trợ trình chiếu trực tiếp từ trang này. Tính năng tải video được mở sau khi thanh toán tại trang quản lý thiệp.
        </p>
      ) : show.demo ? (
        <p>Đây là slide mẫu. Tạo thiệp để có slide với tên và ảnh của hai bạn.</p>
      ) : canExport() ? (
        <>
          <fieldset disabled={progress !== null}>
            {(Object.keys(FORMATS) as Format[]).map((f) => (
              <label key={f}>
                <input
                  type="radio"
                  name="format"
                  checked={format === f}
                  onChange={() => {
                    setFormat(f);
                    setFile(null);
                  }}
                />
                <span>
                  <b>{FORMATS[f].label}</b>
                  <small>{FORMATS[f].use}</small>
                </span>
              </label>
            ))}
          </fieldset>
          {seconds > 0 && progress === null && !file && (
            <p>
              Video có {show.photos.length} ảnh, dài {long(seconds)}, mở đầu bằng tên hai bạn và kết thúc bằng lời cảm ơn.
            </p>
          )}
          {progress !== null && (
            <p>
              <progress value={progress} max={1} aria-label="Tiến độ tạo video" />
              Đang tạo video {Math.round(progress * 100)}%. Vui lòng giữ trang này mở.
            </p>
          )}
          {file?.note && <p>{file.note}</p>}
          {error && <p role="alert">{error}</p>}
        </>
      ) : (
        <p>Trình duyệt này chưa tạo được video. Vui lòng mở link slide bằng Chrome hoặc Edge trên máy tính.</p>
      )}
      <div className="s-row">
        <button type="button" onClick={() => box.current?.close()}>
          {progress !== null ? "Hủy" : "Đóng"}
        </button>
        {show.trial ? (
          manageLink() && (
            <a className="s-main" href={manageLink()}>
              Đến trang quản lý
            </a>
          )
        ) : show.demo ? (
          <a className="s-main" href={`/?thu=${show.template}`}>
            Làm slide của hai bạn
          </a>
        ) : file ? (
          <a className="s-main" href={file.url} download={file.name}>
            Lưu file MP4
          </a>
        ) : (
          canExport() && (
            <button type="button" className="s-main" onClick={run} disabled={progress !== null}>
              Tạo video
            </button>
          )
        )}
      </div>
    </dialog>
  );
};

export default Download;
