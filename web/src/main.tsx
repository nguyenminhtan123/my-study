// One page, two very different faces, each loaded only when needed:
//   ?thiep=<code>[&khach=<name>]  a couple's card, as their guests see it
//   ?xem=<template>               a template with sample data (&live=1: the editor's preview)
//   anything else                 the site: gallery, editor, card management
const query = new URLSearchParams(location.search);

if (query.has("thiep") || query.has("xem")) {
  // the templates are drawn for a phone: on a wide screen the card opens inside a phone-sized frame
  if (window.innerWidth > 640 && window.top === window) import("./card/frame");
  else import("./card/main");
} else {
  import("./site/main");
}
