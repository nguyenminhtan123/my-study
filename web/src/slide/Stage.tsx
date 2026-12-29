import { CSSProperties, ReactNode } from "react";

import tall from "./hall-tall.webp";
import wide from "./hall-wide.webp";

// A wedding banquet with a big screen on its stage: one photograph, with the screen cut out of it. The slideshow is
// drawn behind the picture, so the flowers in front of the screen stay in front (docs/CREDITS.md).
// `screen`: the hole, left, top, right and bottom in pixels of the picture; `tables`: where the stage ends.
// `most`: how much of the window's width the screen may take when it is brought closer.
const HALLS = {
  wide: { src: wide, w: 1920, h: 1088, screen: [447, 174, 1469, 683], tables: 900, most: 0.68 },
  tall: { src: tall, w: 848, h: 1728, screen: [135, 515, 739, 905], tables: 1130, most: 0.92 },
};

export interface Hall {
  src: string;
  picture: CSSProperties;
  /** the screen on the page, in px */
  screen: { left: number; top: number; width: number; height: number };
  /** below the stage: room for buttons, in px */
  tables: number;
}

/** The hall laid out in a window of W by H: it fills the window, with the screen whole and as large as that allows. */
export const hallFor = (W: number, H: number): Hall => {
  const { src, w, h, screen, tables, most } = W < H ? HALLS.tall : HALLS.wide;
  const [x0, y0, x1, y1] = screen;
  // closer than filling the window takes, so the slides are large; never so close that the screen is cut
  const k = Math.min(Math.max(W / w, H / h, Math.min((W * most) / (x1 - x0), (H * 0.62) / (y1 - y0))), (W * 0.96) / (x1 - x0));
  const place = (room: number, size: number, middle: number, at: number) =>
    size <= room ? (room - size) / 2 : Math.min(0, Math.max(room - size, room * at - middle));
  const left = place(W, w * k, ((x0 + x1) / 2) * k, 0.5);
  const top = h * k <= H ? 0 : place(H, h * k, ((y0 + y1) / 2) * k, 0.42);
  return {
    src,
    picture: { left, top, width: w * k, height: h * k },
    screen: { left: left + x0 * k, top: top + y0 * k, width: (x1 - x0) * k, height: (y1 - y0) * k },
    tables: top + tables * k,
  };
};

const Stage = ({ hall, children }: { hall: Hall; children: ReactNode }) => (
  <div className="hall">
    <div className="h-screen" style={hall.screen}>
      {children}
    </div>
    <img src={hall.src} style={hall.picture} alt="" />
  </div>
);

export default Stage;
