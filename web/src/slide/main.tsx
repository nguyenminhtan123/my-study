import "./slide.css";
import "../card/trial.css";

import { CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

import { Scene, drawFrame, lap, want } from "../../../admin/src/slide/render";
import { themeOf } from "../../../admin/src/slide/themes";
import { code, locked, manageLink } from "../card/row";
import Download from "./Download";
import { Expand, Images, Pause, Play, Save, Skip, Sound, SoundOff } from "./icons";
import Photos from "./Photos";
import Stage, { hallFor } from "./Stage";
import { Music } from "./Songs";
import { Mine, cardSongOff, loadMine, loadSongs } from "./mine";
import { Show, load, prepare, settled, showOf, withMine } from "./show";

// The wedding slideshow of a card: same names, date, photos, song and look. Plays full screen in the browser, to
// show at the party (the names once, then the photos round and round), or is saved as a video. The drawing is the admin web's (admin/src/slide).

const live = new URLSearchParams(location.search).get("live") === "1";

// the site's quick look keeps the show ready out of sight, and starts it when it is wanted
let wanted = true;
let onWanted: ((on: boolean) => void) | undefined;
if (live)
  addEventListener("message", (e) => {
    if (e.origin !== location.origin || e.data?.type !== "slide-on" || e.data.on === wanted) return;
    wanted = e.data.on;
    onWanted?.(wanted);
  });

/**
 * Where the slideshow is drawn. It is made for the wide screen of the party: a window of that kind is filled, a phone
 * held upright and the site's previews show it on the stage of a wedding hall (Stage.tsx). `w`, `h`: pixels to
 * draw, sharp on a TV, light enough for a phone; `css`: how wide it stands on the page.
 */
const screenSize = () => {
  const [W, H] = [innerWidth, innerHeight];
  const whole = W >= screen.width - 1 && H >= screen.height * 0.95 && W > H;
  const hall = (live ? !whole : W < H) ? hallFor(W, H) : null;
  const { width, height } = hall?.screen ?? { width: W, height: H };
  const k = Math.min(devicePixelRatio || 1, 1920 / Math.max(width, height));
  return { hall, css: width, w: Math.round(width * k), h: Math.round(height * k) };
};
const useScreen = () => {
  const [size, setSize] = useState(screenSize);
  useEffect(() => {
    let t = 0;
    const on = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => setSize(screenSize()), 250);
    };
    addEventListener("resize", on);
    return () => removeEventListener("resize", on);
  }, []);
  return size;
};

/** Keeps the computer or phone from going to sleep while the show runs. */
const useAwake = (on: boolean) => {
  useEffect(() => {
    if (!on || !navigator.wakeLock) return undefined;
    let lock: WakeLockSentinel | undefined;
    let gone = false;
    const ask = () => {
      if (document.hidden) return;
      navigator.wakeLock.request("screen").then(
        (l) => {
          lock = l;
          if (gone) l.release();
        },
        () => undefined,
      );
    };
    ask();
    document.addEventListener("visibilitychange", ask);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", ask);
      lock?.release();
    };
  }, [on]);
};

const TITLE_AT = 2.5; // seconds in, the opening card is fully drawn

const Player = ({ show: card }: { show: Show }) => {
  const [mine, setMine] = useState<Mine[]>([]);
  const [music, setMusic] = useState<Music>(() => ({ songs: [], off: !live && cardSongOff(code) }));
  const show = withMine(card, mine, music.songs.map((s) => s.src), music.off);
  const { songs } = show;
  const canvas = useRef<HTMLCanvasElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const { hall, css, w, h } = useScreen();
  const [scene, setScene] = useState<Scene | null>(null);
  const [failed, setFailed] = useState(false);
  const [started, setStarted] = useState(live);
  const [playing, setPlaying] = useState(live && wanted);
  const [muted, setMuted] = useState(false);
  const [box, setBox] = useState<"save" | "photos" | null>(null);
  const [awake, setAwake] = useState(true);
  const [track, setTrack] = useState(0);
  const broken = useRef(0);
  const time = useRef(live ? 0 : TITLE_AT);
  useEffect(() => {
    onWanted = (on) => {
      if (on) time.current = 0;
      setPlaying(live && on);
    };
    return () => {
      onWanted = undefined;
    };
  }, []);
  const bar = useRef<HTMLInputElement>(null);
  const woke = useRef(false);

  useEffect(() => {
    if (live) return;
    loadMine(code).then(setMine);
    loadSongs(code).then((songs) => setMusic((m) => ({ ...m, songs })));
  }, []);
  const key = JSON.stringify([show.template, show.text, show.photos, w, h]);
  useEffect(() => {
    let gone = false;
    // the one before stays on screen until this one can take over; another template starts from its first page
    const at = () => (live && scene && scene.theme !== themeOf(show.template) ? 0 : time.current);
    prepare(show, w, h, true)
      .then(async (sc) => {
        await settled(sc, at);
        if (gone) return;
        time.current = at();
        setScene(sc);
      })
      .catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv || !scene) return undefined;
    cv.width = scene.opt.width;
    cv.height = scene.opt.height;
    const ctx = cv.getContext("2d")!;
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      // a tab left in the background picks up where it was
      // and waits for a photo that is not ready yet
      if (!want(scene, time.current) && playing && last) time.current += Math.min(0.25, (now - last) / 1000);
      last = now;
      drawFrame(ctx, scene, time.current);
      if (bar.current) bar.current.value = String(lap(scene, time.current) / scene.duration);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // turned from upright to wide, the canvas is another one
  }, [scene, playing, hall]);

  useAwake(playing && !live);

  const play = useCallback((on: boolean) => {
    setPlaying(on);
    // the song can only start inside the tap itself
    if (on) audio.current?.play().catch(() => undefined);
    else audio.current?.pause();
  }, []);

  const song = songs[track % songs.length];
  // the next song goes on by itself: the page has been tapped before
  useEffect(() => {
    if (playing) audio.current?.play().catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song]);
  const skip = () => {
    if (songs.length > 1) setTrack((track + 1) % songs.length);
  };

  const start = () => {
    time.current = 0;
    setStarted(true);
    play(true);
  };
  const fullscreen = () => {
    if (document.fullscreenElement) return void document.exitFullscreen().catch(() => undefined);
    // the show is wide: a phone that can (Android) turns with it
    type Turn = ScreenOrientation & { lock?: (to: string) => Promise<void> };
    document.documentElement
      .requestFullscreen()
      .then(() => (screen.orientation as Turn | undefined)?.lock?.("landscape"))
      .catch(() => undefined);
  };
  const open = (which: "save" | "photos") => {
    play(false);
    setBox(which);
  };

  // the controls step aside while nobody touches anything
  useEffect(() => {
    if (live) return undefined;
    let t = 0;
    const wake = () => {
      setAwake(true);
      window.clearTimeout(t);
      t = window.setTimeout(() => setAwake(false), 3000);
    };
    wake();
    const events = ["pointermove", "pointerdown", "keydown", "focusin"];
    events.forEach((e) => addEventListener(e, wake));
    return () => {
      window.clearTimeout(t);
      events.forEach((e) => removeEventListener(e, wake));
    };
  }, []);

  useEffect(() => {
    if (!started || live || box) return undefined;
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("button, input")) return;
      if (e.key === " ") play(!playing);
      else if (e.key === "f") fullscreen();
      else if (e.key === "ArrowRight" ) time.current += 5;
      else if (e.key === "ArrowLeft") time.current = Math.max(0, time.current - 5);
      else return;
      e.preventDefault();
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, [started, box, playing, play]);

  if (failed) return <Notice title="Chưa mở được slide" text="Vui lòng tải lại trang." />;
  const idle = playing && !awake;
  const picture = (
    <canvas
      ref={canvas}
      aria-label={`Slide cưới ${show.text.groom} và ${show.text.bride}`}
      onPointerDown={() => (woke.current = idle)}
      // a tap that only brings the controls back does not stop the show
      onClick={() => started && !live && !woke.current && play(!playing)}
    />
  );
  return (
    <div
      className={["show", idle && "idle", hall && "on-stage", live && "live"].filter(Boolean).join(" ")}
      style={{ background: themeOf(show.template).bg, "--u": `${css / 100}px`, "--tables": `${hall?.tables ?? 0}px` } as CSSProperties}
    >
      {hall ? <Stage hall={hall}>{picture}</Stage> : picture}
      {!scene && <p className="s-wait">Đang tải ảnh…</p>}
      {!live && (
        <audio
          ref={audio}
          src={song}
          loop={songs.length === 1}
          muted={muted}
          // the photos first
          preload={scene ? "auto" : "none"}
          onEnded={skip}
          onPlaying={() => (broken.current = 0)}
          // past a song that does not load, unless none of them does
          onError={() => ++broken.current < songs.length && skip()}
        />
      )}
      {scene && !started && (
        <div className="s-start">
          <button type="button" className="s-main" onClick={start}>
            <Play /> Phát slide
          </button>
          <button type="button" onClick={() => open("photos")}>
            <Images /> Thêm ảnh, nhạc
          </button>
          <button type="button" onClick={() => open("save")}>
            <Save /> Tải video
          </button>
          {hall && <p>Xoay ngang máy để xem toàn màn hình</p>}
        </div>
      )}
      {scene && started && !live && (
        <div className="s-bar">
          <button type="button" onClick={() => play(!playing)} aria-label={playing ? "Tạm dừng" : "Phát tiếp"}>
            {playing ? <Pause /> : <Play />}
          </button>
          <input
            ref={bar}
            type="range"
            min={0}
            max={0.999}
            step={0.001}
            defaultValue={0}
            aria-label="Vị trí trong slide"
            onChange={(e) => (time.current = Number(e.target.value) * scene.duration)}
          />
          <button type="button" onClick={() => setMuted(!muted)} aria-label={muted ? "Bật nhạc" : "Tắt nhạc"}>
            {muted ? <SoundOff /> : <Sound />}
          </button>
          {songs.length > 1 && (
            <button type="button" className="s-skip" onClick={skip} aria-label="Bài tiếp theo">
              <Skip />
            </button>
          )}
          <button type="button" onClick={() => open("photos")} aria-label="Thêm ảnh, nhạc">
            <Images />
          </button>
          <button type="button" onClick={() => open("save")} aria-label="Tải video">
            <Save />
          </button>
          {document.fullscreenEnabled && (
            <button type="button" onClick={fullscreen} aria-label="Toàn màn hình">
              <Expand />
            </button>
          )}
        </div>
      )}
      {(show.trial || (show.demo && !live)) && <p className="trial">{show.demo ? "Slide mẫu" : "Bản dùng thử"}</p>}
      {box === "save" && <Download show={show} onClose={() => setBox(null)} />}
      {box === "photos" && (
        <Photos
          code={code}
          card={card.sample ? 0 : card.photos.length}
          mine={mine}
          onChange={setMine}
          cardSong={card.songs.length > 0}
          music={music}
          onMusic={setMusic}
          onClose={() => setBox(null)}
        />
      )}
    </div>
  );
};

const Notice = ({ title, text, link }: { title: string; text: string; link?: string }) => (
  <div className="s-notice">
    <h1>{title}</h1>
    <p>{text}</p>
    {link && <a href={link}>Mở lại thiệp</a>}
  </div>
);

const Page = () => {
  const [show, setShow] = useState<Show | "missing" | "error" | null>(null);
  useEffect(() => {
    if (!live) {
      load().then((s) => setShow(s ?? "missing"), () => setShow("error"));
      return undefined;
    }
    // the editor sends the form as it is typed
    let t = 0;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.type !== "card-data") return;
      window.clearTimeout(t);
      t = window.setTimeout(() => showOf(e.data.template, e.data.data).then(setShow), e.data.now ? 0 : 200);
    };
    addEventListener("message", onMessage);
    window.parent.postMessage({ type: "card-ready" }, location.origin);
    return () => removeEventListener("message", onMessage);
  }, []);
  useEffect(() => {
    if (show && typeof show === "object") document.title = `Slide cưới ${show.text.groom} & ${show.text.bride}`;
  }, [show]);

  if (!show) return <p className="s-wait">Đang tải…</p>;
  if (show === "missing" && locked)
    return (
      <Notice
        title="Slide đang tạm khóa"
        text={manageLink() ? "Thiệp đã hết thời gian dùng thử. Thông tin và ảnh vẫn còn đủ." : "Vui lòng liên hệ cô dâu chú rể."}
        link={manageLink()}
      />
    );
  if (show === "missing") return <Notice title="Không tìm thấy slide" text="Đường link không đúng, hoặc thiệp đã hết hạn." />;
  if (show === "error") return <Notice title="Chưa mở được slide" text="Vui lòng kiểm tra kết nối mạng và tải lại trang." />;
  return <Player show={show} />;
};

createRoot(document.getElementById("app")!).render(<Page />);
