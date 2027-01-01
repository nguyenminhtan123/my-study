import { CSSProperties } from "react";

import { Letter } from "./letter";
import { Look, Occasion } from "./occasions";

export const colours = (l: Look) => ({ "--g-paper": l.paper, "--g-ink": l.ink }) as CSSProperties;
/** a link made by hand can name a cover that does not exist */
export const lookOf = (o: Occasion, n: number) => o.looks[n] ?? o.looks[0];

export const Cover = ({ occasion: o, look = o.looks[0], lazy }: { occasion: Occasion; look?: Look; lazy?: boolean }) => (
  <span className={`g-cover ${look.kind ?? ""}`} style={colours(look)}>
    <img src={look.art} alt="" width="864" height="1152" loading={lazy ? "lazy" : undefined} />
    <span className="g-title">
      <span>{look.title ?? o.title}</span>
    </span>
    {look.sub && <span className="g-sub">{look.sub}</span>}
  </span>
);

/** The folded card: the cover turns on its left edge, the words are inside. */
const Card = ({ occasion: o, letter, open, onToggle }: { occasion: Occasion; letter: Letter; open: boolean; onToggle: () => void }) => {
  const look = lookOf(o, letter.look);
  return (
    <div className={open ? "g-card open" : "g-card"} style={colours(look)} onClick={onToggle}>
      <div className="g-inside" aria-hidden={!open}>
        <div className={letter.text.length > 170 ? "g-words long" : "g-words"}>
          {letter.to.trim() && <p className="g-to">Gửi {letter.to.trim()},</p>}
          <p className="g-text">{letter.text.trim()}</p>
          {letter.from.trim() && <p className="g-from">{letter.from.trim()}</p>}
        </div>
        <div className={`g-strip ${look.kind ?? ""}`} style={{ backgroundImage: `url(${look.art})` }} />
      </div>
      <button type="button" className="g-door" aria-expanded={open} aria-label={open ? "Gấp thiệp lại" : `Mở thiệp: ${o.title}`}>
        <Cover occasion={o} look={look} />
      </button>
    </div>
  );
};

export default Card;
