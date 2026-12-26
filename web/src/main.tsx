// One page, two very different faces, each loaded only when needed:
//   /t/<code>[?khach=<name>]      a couple's card, as their guests see it (served by api/card.js);
//                                 ?thiep=<code> is the older form of the same link
//   /slide/<code or template>    the wedding slideshow made from the same card ; /card.html?slide=<template>&live=1 is the site's preview
//   ?xem=<template>               a template with sample data (&live=1: the editor's preview)
//   anything else                 the site: gallery, editor, card management
import { startTracking } from "./track";

const query = new URLSearchParams(location.search);

startTracking();
if (location.pathname.startsWith("/slide/") || query.has("slide")) import("./slide/main");
else if (location.pathname.startsWith("/t/") || query.has("thiep") || query.has("xem")) {
  // the templates are drawn for a phone: on a wide screen the card keeps that size and lies open like a
  // book, with a large photo of the couple on the facing page
  if (window.innerWidth > 640 && window.top === window) import("./card/desk");
  else import("./card/main");
} else {
  import("./site/main");
}
