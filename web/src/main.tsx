// One page, two very different faces, each loaded only when needed:
//   /t/<code>[?khach=<name>]      a couple's card, as their guests see it (served by api/card.js);
//                                 ?thiep=<code> is the older form of the same link
//   ?xem=<template>               a template with sample data (&live=1: the editor's preview)
//   anything else                 the site: gallery, editor, card management
const query = new URLSearchParams(location.search);

if (location.pathname.startsWith("/t/") || query.has("thiep") || query.has("xem")) {
  // the templates are drawn for a phone: on a wide screen the card keeps that size, with the couple's photos,
  // names and date filling the rest of the window
  if (window.innerWidth > 640 && window.top === window) import("./card/desk");
  else import("./card/main");
} else {
  import("./site/main");
}
