import "@fontsource/be-vietnam-pro/latin-400.css";
import "@fontsource/be-vietnam-pro/vietnamese-400.css";
import "@fontsource/be-vietnam-pro/latin-600.css";
import "@fontsource/be-vietnam-pro/vietnamese-600.css";
import "@fontsource/dancing-script/latin-700.css";
import "@fontsource/dancing-script/vietnamese-700.css";
import "@fontsource/lora/latin-400.css";
import "@fontsource/lora/vietnamese-400.css";
import "./fonts/fonts.css";
import "./site.css";
import "./greet.css";

import { CSSProperties, Suspense, lazy, useEffect, useRef, useState } from "react";

import Card, { Cover, colours, lookOf } from "./Card";
import { Letter, MAX, pack, unpack } from "./letter";
import { OCCASIONS, Occasion, occasionAt, pathOf } from "./occasions";
import { CopyButton, Foot, Header, Link } from "./ui";

export const LIST_TITLE = "Thiệp chúc mừng sinh nhật và các dịp lễ";
export const titleOf = (o: Occasion) => `Tự làm thiệp ${o.name} online miễn phí`;

const useTitle = (title: string) =>
  useEffect(() => {
    const before = document.title;
    document.title = title;
    return () => {
      document.title = before;
    };
  }, [title]);

const Grid = ({ list }: { list: Occasion[] }) => (
  <ul className="g-grid">
    {list.map((o) => (
      <li key={o.id}>
        <Link href={pathOf(o)}>
          <Cover occasion={o} small />
          <span className="g-name">Thiệp {o.name}</span>
        </Link>
      </li>
    ))}
  </ul>
);

export const GreetList = () => {
  useTitle(LIST_TITLE);
  return (
    <>
      <Header />
      <main>
        <section className="band g-list">
          <h1>{LIST_TITLE}</h1>
          <p className="lead">Chọn một dịp, viết lời chúc rồi gửi đường link. Miễn phí, không cần đăng nhập.</p>
          <Grid list={OCCASIONS} />
        </section>
      </main>
      <Foot />
    </>
  );
};

export const GreetMaker = ({ occasion: o }: { occasion: Occasion }) => {
  useTitle(titleOf(o));
  const [letter, setLetter] = useState<Letter>({ to: "", text: o.wishes[0], from: "", look: 0 });
  const [open, setOpen] = useState(false);
  // the person's own words come round again after the ready ones, never lost
  const own = useRef("");
  const set = (key: "to" | "text" | "from") => (e: { target: { value: string } }) => {
    if (key === "text") own.current = e.target.value;
    setLetter({ ...letter, [key]: e.target.value });
  };
  const next = () => {
    const list = own.current.trim() && !o.wishes.includes(own.current) ? [...o.wishes, own.current] : o.wishes;
    setLetter({ ...letter, text: list[(list.indexOf(letter.text) + 1) % list.length] });
    setOpen(true);
  };
  const ready = letter.text.trim() !== "";
  const path = `${pathOf(o)}#${pack(letter)}`;
  // at build time there is no address yet
  const link = typeof location === "undefined" ? path : location.origin + path;
  const canShare = typeof navigator !== "undefined" && !!navigator.share;

  return (
    <>
      <Header />
      <main>
        <section className="band g-maker">
          <h1>Thiệp {o.name}</h1>
          <div className="g-stage">
            <Card occasion={o} letter={letter} open={open} onToggle={() => setOpen(!open)} />
            <p className="note">{open ? "Chạm vào thiệp để xem bìa" : "Chạm vào thiệp để xem bên trong"}</p>
            {o.looks.length > 1 && (
              <div className="g-looks" role="group" aria-label="Chọn mẫu bìa">
                {o.looks.map((look, i) => (
                  <button
                    key={look.art}
                    type="button"
                    aria-pressed={letter.look === i}
                    aria-label={`Mẫu ${i + 1}`}
                    onClick={() => {
                      setLetter({ ...letter, look: i });
                      setOpen(false);
                    }}
                  >
                    <Cover occasion={o} look={look} small />
                    {look.game && <span className="g-tag">Có trò chơi</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
          <form className="g-form" onSubmit={(e) => e.preventDefault()} onFocus={(e) => e.target.matches("input, textarea") && setOpen(true)}>
            <label className="field">
              <span>Gửi tới</span>
              <input value={letter.to} onChange={set("to")} maxLength={MAX.to} placeholder="Tên người nhận" autoComplete="off" />
            </label>
            <div className="field">
              <label htmlFor="g-text">Lời chúc</label>
              <textarea id="g-text" value={letter.text} onChange={set("text")} maxLength={MAX.text} rows={5} />
              <div className="g-under">
                <button type="button" className="btn small" onClick={next}>
                  Đổi lời chúc gợi ý
                </button>
                <small>
                  {letter.text.length}/{MAX.text}
                </small>
              </div>
            </div>
            <label className="field">
              <span>Người gửi</span>
              <input value={letter.from} onChange={set("from")} maxLength={MAX.from} placeholder="Tên của bạn" autoComplete="off" />
            </label>
            {ready ? (
              <div className="g-send">
                {canShare && (
                  <button type="button" className="btn main" onClick={() => navigator.share({ url: link }).catch(() => undefined)}>
                    Gửi thiệp
                  </button>
                )}
                <CopyButton text={link} label="Sao chép link thiệp" />
                <a className="btn small" href={path} target="_blank" rel="noreferrer">
                  {lookOf(o, letter.look).game ? "Chơi thử như người nhận" : "Xem như người nhận"}
                </a>
              </div>
            ) : (
              <p className="error">Viết vài lời chúc để có link gửi đi.</p>
            )}
            <small>Lời chúc nằm ngay trong đường link, không lưu ở đâu khác. Sửa lời chúc thì cần gửi lại link mới.</small>
          </form>
        </section>
        <section className="band">
          <h2>Dịp khác</h2>
          <Grid list={OCCASIONS.filter((x) => x !== o)} />
        </section>
      </main>
      <Foot />
    </>
  );
};

const PIECES = Array.from({ length: 26 }, (_, i) => ({
  "--x": `${(i * 37 + 5) % 100}vw`,
  "--size": `${9 + ((i * 7) % 11)}px`,
  "--time": `${6 + ((i * 5) % 6)}s`,
  "--wait": `${-((i * 1.7) % 9)}s`,
  "--sway": `${((i * 29) % 90) - 45}px`,
}) as CSSProperties);

const Game = lazy(() => import("./tet/Game"));

/** What the receiver sees. */
export const GreetView = ({ occasion: o, letter }: { occasion: Occasion; letter: Letter }) => {
  useTitle(letter.to.trim() ? `Gửi ${letter.to.trim()} · ${o.title}` : o.title);
  const [open, setOpen] = useState(false);
  const look = lookOf(o, letter.look);
  if (look.game)
    return (
      <Suspense fallback={<main className="g-view" style={colours(look)} />}>
        <Game letter={letter} back={pathOf(o)} />
      </Suspense>
    );
  return (
    <main className="g-view" style={colours(look)}>
      {open && (
        <div className={`g-fall ${o.fall}`} aria-hidden="true">
          {PIECES.map((style, i) => (
            <i key={i} style={style} />
          ))}
        </div>
      )}
      <Card occasion={o} letter={letter} open={open} onToggle={() => setOpen(!open)} />
      <p className="g-hint">{open ? <a href="/">Làm một tấm thiệp để gửi lại</a> : "Chạm vào thiệp để mở"}</p>
    </main>
  );
};

/** "/": the occasions · "/<occasion>": write one · the same with "#<letter>": read one */
const Greet = ({ pathname, hash }: { pathname: string; hash: string }) => {
  const o = occasionAt(pathname);
  if (!o) return <GreetList />;
  const letter = hash.length > 1 ? unpack(hash) : null;
  if (letter) return <GreetView occasion={o} letter={letter} />;
  if (hash.length > 1)
    return (
      <>
        <Header />
        <main className="manage">
          <h1>Link thiệp bị thiếu</h1>
          <p className="lead">Đường link có thể đã bị cắt khi sao chép. Hãy nhờ người gửi sao chép lại cả đường link.</p>
          <p style={{ marginTop: 20 }}>
            <Link className="btn main" href={pathOf(o)}>
              Làm thiệp {o.name}
            </Link>
          </p>
        </main>
      </>
    );
  return <GreetMaker key={o.id} occasion={o} />;
};

export default Greet;
