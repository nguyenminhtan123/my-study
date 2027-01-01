import { useEffect, useRef } from "react";

import { TEMPLATES } from "../../../admin/src/catalog";
import { templateName } from "./form";
import { thumbOf } from "./ui";

/** All the templates, the one in use kept in sight: swiped on phones, turned with the wheel of a mouse. */
export const Strip = ({ value, onPick }: { value: string; onPick: (id: string) => void }) => {
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = strip.current;
    const on = el?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (el && on) el.scrollLeft = on.offsetLeft - el.clientWidth / 2 + on.clientWidth / 2;
  }, [value]);
  useEffect(() => {
    const el = strip.current!;
    const turn = (e: WheelEvent) => {
      const before = el.scrollLeft;
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      el.scrollLeft += e.deltaMode ? e.deltaY * 30 : e.deltaY;
      // at either end, or all in sight: the page scrolls on
      if (el.scrollLeft !== before) e.preventDefault();
    };
    el.addEventListener("wheel", turn, { passive: false });
    return () => el.removeEventListener("wheel", turn);
  }, []);
  return (
    <div className="strip" ref={strip} role="group" aria-label="Mẫu thiệp">
      {TEMPLATES.map((t) => (
        <button key={t.id} type="button" aria-pressed={t.id === value} aria-label={templateName(t.id)} onClick={() => onPick(t.id)}>
          <img src={thumbOf(t.id)} alt="" loading="lazy" />
        </button>
      ))}
    </div>
  );
};
