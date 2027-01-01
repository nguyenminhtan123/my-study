import "./game.css";

import { PointerEvent, useEffect, useRef, useState } from "react";

import { Words } from "../Card";
import { Letter } from "../letter";
import bao from "./bao.webp";
import { Scene } from "./scene";
import { boom, mute, pling, sleep, tada, wake } from "./sound";

type Stage = "start" | "play" | "gift" | "letter";

const verdict = (n: number) => (n >= 28 ? "Lộc đầy nhà, cả năm sung túc" : n >= 14 ? "Lộc rủng rỉnh cả năm" : "Của ít lòng nhiều, lộc về từ từ");

/** "Dê hứng lộc": the goat catches falling luck for a while, then a red envelope gives the sender's words. Nobody can
    lose, and the words are one tap away for whoever does not want to play. */
const Game = ({ letter, back }: { letter: Letter; back: string }) => {
  const calm = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches)[0];
  const [stage, setStage] = useState<Stage>("start");
  const [count, setCount] = useState(0);
  const [silent, setSilent] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Scene | null>(null);
  const to = letter.to.trim();
  const from = letter.from.trim();

  // what the end needs is fetched while they play, not when the envelope is due
  useEffect(() => {
    new Image().src = bao;
    document.fonts?.load('400 17px "Lora"', "aạ").catch(() => undefined);
  }, []);
  useEffect(() => {
    if (calm) return undefined;
    const s = new Scene(canvas.current!, {
      caught: (n) => {
        setCount(n);
        if (n) pling(n);
      },
      over: () => {
        s.party();
        tada();
        setStage("gift");
      },
      burst: boom,
    });
    scene.current = s;
    const key = (e: KeyboardEvent) => {
      const way = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
      if (way) s.key(e.type === "keydown" ? way : 0);
    };
    addEventListener("resize", s.fit);
    addEventListener("keydown", key);
    addEventListener("keyup", key);
    return () => {
      s.stop();
      sleep();
      removeEventListener("resize", s.fit);
      removeEventListener("keydown", key);
      removeEventListener("keyup", key);
    };
  }, [calm]);

  const play = () => {
    wake();
    scene.current?.play();
    setStage("play");
  };
  const gift = () => {
    wake();
    scene.current?.party();
    setStage("gift");
  };
  const open = () => {
    tada();
    setStage("letter");
  };
  const point = (down: boolean) => (e: PointerEvent) => {
    if (!down && e.pointerType === "mouse" && stage !== "play") return;
    const box = e.currentTarget.getBoundingClientRect();
    scene.current?.point(e.clientX - box.left, e.clientY - box.top, down);
  };

  return (
    <main className={`t-game ${stage}`} onPointerDown={point(true)} onPointerMove={point(false)}>
      {!calm && <canvas ref={canvas} aria-hidden="true" />}
      {!calm && (
        <button
          type="button"
          className="t-sound"
          aria-pressed={silent}
          aria-label="Tắt tiếng"
          onClick={() => {
            mute(!silent);
            setSilent(!silent);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9v6h4l5 4V5L8 9H4Z" />
            <path className="line" d={silent ? "m16 9 5 6m0-6-5 6" : "M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"} />
          </svg>
        </button>
      )}

      {stage === "start" && (
        <div className="t-start">
          <p className="t-to">{to ? `Gửi ${to}` : "Gửi bạn"}</p>
          <h1>
            Chúc Mừng
            <br />
            Năm Mới
          </h1>
          <p>{from ? `${from} gửi lộc đầu xuân` : "Có lộc đầu xuân gửi tới"}</p>
          <div className="t-go">
            {calm ? (
              <button type="button" className="t-btn" onClick={gift}>
                Nhận lì xì
              </button>
            ) : (
              <>
                <button type="button" className="t-btn" onClick={play}>
                  Hứng lộc
                </button>
                <button type="button" className="t-skip" onClick={gift}>
                  Xem lời chúc luôn
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {stage === "play" && (
        <p className="t-count">
          <b key={count}>{count}</b> lộc
        </p>
      )}

      {stage === "gift" && (
        <div className="t-gift">
          {count > 0 && (
            <p className="t-score">
              Hứng được <b>{count} lộc</b>
              <span>{verdict(count)}</span>
            </p>
          )}
          <button type="button" className="t-envelope" onClick={open}>
            <img src={bao} alt="" width="520" height="824" />
            <span>Chạm để mở lì xì</span>
          </button>
        </div>
      )}

      {stage === "letter" && (
        <div className="t-read">
          <div className="t-out">
            <img className="t-empty" src={bao} alt="" width="520" height="824" />
            <div className="t-letter">
              <Words letter={letter} />
            </div>
          </div>
          <p className="t-more">
            {!calm && (
              <button type="button" onClick={play}>
                Chơi lại
              </button>
            )}
            <a href={back}>Gửi lại một thiệp</a>
          </p>
          {!calm && <p className="t-hint">Chạm vào trời để bắn pháo hoa</p>}
        </div>
      )}
    </main>
  );
};

export default Game;
