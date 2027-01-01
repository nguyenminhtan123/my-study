import { CSSProperties } from "react";

import { Letter } from "./letter";
import { Occasion } from "./occasions";

const colours = (o: Occasion) => ({ "--g-paper": o.paper, "--g-ink": o.ink }) as CSSProperties;

export const Cover = ({ occasion: o, lazy }: { occasion: Occasion; lazy?: boolean }) => (
  <span className="g-cover" style={colours(o)}>
    <img src={o.art} alt="" width="864" height="1152" loading={lazy ? "lazy" : undefined} />
    <span className="g-title">{o.title}</span>
  </span>
);

/** The folded card: the cover turns on its left edge, the words are inside. */
const Card = ({ occasion: o, letter, open, onToggle }: { occasion: Occasion; letter: Letter; open: boolean; onToggle: () => void }) => (
  <div className={open ? "g-card open" : "g-card"} style={colours(o)} onClick={onToggle}>
    <div className="g-inside" aria-hidden={!open}>
      <div className="g-words">
        {letter.to.trim() && <p className="g-to">Gửi {letter.to.trim()},</p>}
        <p className="g-text">{letter.text.trim()}</p>
        {letter.from.trim() && <p className="g-from">{letter.from.trim()}</p>}
      </div>
      <img className="g-strip" src={o.art} alt="" />
    </div>
    <button type="button" className="g-door" aria-expanded={open} aria-label={open ? "Gấp thiệp lại" : `Mở thiệp: ${o.title}`}>
      <Cover occasion={o} />
    </button>
  </div>
);

export default Card;
