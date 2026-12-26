import { ReactNode } from "react";

import candles from "@/static/t31/candles.webp";
import roses from "@/static/t31/footer.webp";
import bouquet from "@/static/t32/bouquet.webp";
import garland from "@/static/t32/garland.webp";

/**
 * The screen of a wedding hall, with the slideshow on it: draped wall, flowers, candles and a polished floor.
 * Everything is sized by the width of the screen (--u, set on the page, is a hundredth of it).
 */
const Stage = ({ children }: { children: ReactNode }) => (
  <div className="hall">
    <div className="h-wall" />
    <div className="h-lights" />
    <div className="h-floor" />
    <div className="h-set">
      <div className="h-screen">{children}</div>
      <img className="h-top" src={garland} alt="" />
      <div className="h-step" />
      <img className="h-row" src={roses} alt="" />
      <img className="h-row h-mid" src={roses} alt="" />
      <img className="h-row h-right" src={roses} alt="" />
      <img className="h-bouquet" src={bouquet} alt="" />
      <img className="h-bouquet h-right" src={bouquet} alt="" />
      <img className="h-candles" src={candles} alt="" />
      <img className="h-candles h-right" src={candles} alt="" />
    </div>
    {/* flowers on the nearest tables, out of focus */}
    <img className="h-near" src={bouquet} alt="" />
    <img className="h-near h-right" src={bouquet} alt="" />
  </div>
);

export default Stage;
