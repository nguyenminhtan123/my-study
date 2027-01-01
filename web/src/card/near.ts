// A card is one long page with a megabyte or two of pictures. On a slow line the first screen used to wait for the
// photos at the very end. So: the pictures further down, the song and the video start only once those of the first
// screen are in. The waiting screen (components/preloader) counts only the pictures that have been asked for.
import { useLayoutEffect } from "react";

const root = document.documentElement;
// until the page has been measured no background picture is asked for at all
const style = document.createElement("style");
style.textContent = `.measuring .zaui-page *, .measuring .zaui-page *::before, .measuring .zaui-page *::after,
[data-far], [data-far]::before, [data-far]::after { background-image: none !important; }`;
document.head.append(style);
root.classList.add("measuring");

let open!: () => void;
/** the first screen has its pictures */
export const nearDone = new Promise<void>((done) => (open = done));

let rest!: () => void;
/** so do the photos further down: only now the song, a megabyte, may take the line */
export const farDone = new Promise<void>((done) => (rest = done));

const PATIENCE = 6000;
const wait = (src: string) =>
  new Promise<void>((done) => {
    const img = new Image();
    img.src = src;
    // decoded too: shown in one piece, not from the top down
    img.decode().then(done, () => done());
  });
const near = (el: Element) => el.getBoundingClientRect().top < window.innerHeight * 1.25;

/** Render it right after the template. `on`: there is a template on the page. */
export const useNearFirst = (on: boolean) => {
  useLayoutEffect(() => {
    if (!on) return undefined;
    const all = [...document.querySelectorAll<HTMLElement>(".zaui-page *")];
    const far = all.filter((el) => !near(el));
    far.forEach((el) => (el.dataset.far = ""));
    const videos = all.filter((el): el is HTMLVideoElement => el instanceof HTMLVideoElement && !!el.getAttribute("src"));
    const films = videos.map((v) => v.getAttribute("src")!);
    videos.forEach((v) => {
      v.removeAttribute("src");
      v.load();
    });
    root.classList.remove("measuring");

    const urls = new Set<string>();
    for (const el of all) {
      // (currentSrc is still empty for a picture put on the page a moment ago)
      if (el instanceof HTMLImageElement && el.src && near(el)) urls.add(el.currentSrc || el.src);
      if (el instanceof HTMLVideoElement && el.poster) urls.add(el.poster);
      if ("far" in el.dataset) continue;
      for (const pseudo of [null, "::before", "::after"])
        for (const m of getComputedStyle(el, pseudo).backgroundImage.matchAll(/url\("([^"]+)"\)/g)) if (!m[1].startsWith("data:")) urls.add(m[1]);
    }
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      performance.mark("near", { detail: [...urls] }); // read by scripts/first.mjs
      far.forEach((el) => delete el.dataset.far);
      videos.forEach((v, i) => (v.src = films[i]));
      open();
      const photos = far.filter((el): el is HTMLImageElement => el instanceof HTMLImageElement && el.loading !== "lazy" && !!el.src);
      Promise.race([Promise.all(photos.map((el) => wait(el.currentSrc || el.src))), new Promise((r) => window.setTimeout(r, PATIENCE))]).then(rest);
    };
    Promise.all([...urls].map(wait)).then(release);
    const t = window.setTimeout(release, PATIENCE);
    return () => {
      window.clearTimeout(t);
      release();
    };
  }, [on]);
};
