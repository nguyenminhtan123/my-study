import "./game.css";

import { CSSProperties, PointerEvent, useEffect, useRef, useState } from "react";

import { Words } from "../Card";
import { Letter } from "../letter";
import { Look, Occasion, bgOf, pathOf } from "../occasions";
import { boom, mute, pling, sleep, tada, wake } from "./sound";
import { Stage, artUrl } from "./stage";
import { THEMES } from "./themes";

type Step = "start" | "play" | "gift" | "letter";

const SKY = { rocket: "Chạm vào trời để bắn pháo hoa", petal: "Chạm để tung cánh hoa", heart: "Chạm để tung tim", snow: "Chạm để tung tuyết" };

/** A card that opens with a small game (themes.ts), then gives the sender's words. Nobody can lose, and the words are
    one tap away for whoever does not want to play. */
const Game = ({ occasion: o, look, letter }: { occasion: Occasion; look: Look; letter: Letter }) => {
  const t = THEMES[look.art];
  const calm = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches)[0];
  const [step, setStep] = useState<Step>("start");
  const [count, setCount] = useState(0);
  const [won, setWon] = useState(false);
  const [silent, setSilent] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const to = letter.to.trim();
  const from = letter.from.trim();
  const end: Step = t.gift ? "gift" : "letter";

  // what the end needs is fetched while they play, not when it is due
  useEffect(() => {
    if (t.gift) new Image().src = artUrl(t.gift[0]);
    document.fonts?.load('400 17px "Lora"', "aạ").catch(() => undefined);
  }, [t]);
  useEffect(() => {
    if (calm) return undefined;
    const s = new Stage(canvas.current!, t.game, t, {
      score: setCount,
      note: pling,
      over: () => {
        s.party();
        tada();
        setWon(true);
        setStep(end);
      },
      burst: boom,
    });
    stage.current = s;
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
  }, [calm, t, end]);

  const play = () => {
    wake();
    setWon(false);
    stage.current?.start();
    setStep("play");
  };
  const skip = () => {
    wake();
    stage.current?.party();
    setStep(end);
  };
  const open = () => {
    tada();
    setStep("letter");
  };
  const point = (what: "down" | "move" | "up") => (e: PointerEvent) => {
    // a button is not the sky
    if (what === "down" && (e.target as Element).closest("button, a")) return;
    const box = e.currentTarget.getBoundingClientRect();
    stage.current?.[what](e.clientX - box.left, e.clientY - box.top);
  };

  return (
    <main
      className={`t-game ${step}`}
      style={{ "--t-deep": t.deep, backgroundColor: look.paper, backgroundImage: `url(${bgOf(look)})` } as CSSProperties}
      onPointerDown={point("down")}
      onPointerMove={point("move")}
      onPointerUp={point("up")}
      onPointerCancel={point("up")}
    >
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

      {step === "start" && (
        <div className="t-start">
          <p className="t-to">{to ? `Gửi ${to}` : "Gửi bạn"}</p>
          <h1>{o.title}</h1>
          <p>{from ? `${from} gửi ${t.sends}` : `Có ${t.sends} gửi tới bạn`}</p>
          <div className="t-go">
            {calm ? (
              <button type="button" className="t-btn" onClick={skip}>
                Xem lời chúc
              </button>
            ) : (
              <>
                <button type="button" className="t-btn" onClick={play}>
                  {look.play}
                </button>
                <button type="button" className="t-skip" onClick={skip}>
                  Xem lời chúc luôn
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {step === "play" && (
        <>
          <p className="t-count">
            <b key={count}>{count}</b> {t.unit}
          </p>
          <button type="button" className="t-skip t-pass" onClick={skip}>
            Bỏ qua
          </button>
        </>
      )}

      {step === "gift" && t.gift && (
        <div className="t-gift">
          {won && t.praise && (
            <p className="t-score">
              Được{" "}
              <b>
                {count} {t.unit}
              </b>
              <span>{t.praise[count >= 28 ? 2 : count >= 14 ? 1 : 0]}</span>
            </p>
          )}
          <button type="button" className="t-envelope" onClick={open}>
            <img src={artUrl(t.gift[0])} alt="" />
            <span>{t.gift[1]}</span>
          </button>
        </div>
      )}

      {step === "letter" && (
        <div className="t-read">
          <div className="t-out">
            {t.gift && <img className="t-empty" src={artUrl(t.gift[0])} alt="" />}
            <div className="t-letter">
              <Words letter={letter} />
            </div>
          </div>
          <p className="t-more">
            {!calm && (
              <button type="button" className="t-skip" onClick={play}>
                Chơi lại
              </button>
            )}
            <a className="t-skip" href={pathOf(o)}>
              Gửi lại một thiệp
            </a>
          </p>
          {!calm && <p className="t-hint">{SKY[t.fall]}</p>}
        </div>
      )}
    </main>
  );
};

export default Game;
