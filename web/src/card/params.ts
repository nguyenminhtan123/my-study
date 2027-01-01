// What the templates import as "@/core/params" on this site: the card's code is in the path ("/t/<code>", "/slide/<code>"),
// or in "?thiep=<code>" in links sent before that address existed. The site's previews of the slideshow use "?slide=<template>".
// The guest's name, "khach" to the templates, is "?guest=" in the address, "?khach=" in older links.
export const readParam = (name: string) => {
  const inPath = name === "thiep" ? location.pathname.match(/^\/(?:t|slide)\/([^/]+)/)?.[1] : undefined;
  const query = new URLSearchParams(location.search);
  const guest = name === "khach" ? query.get("guest") : undefined;
  return (inPath ?? guest ?? query.get(name) ?? (name === "thiep" ? query.get("slide") : null) ?? "").trim();
};
