// What the templates import as "@/core/params" on this site: the card's code is in the path ("/t/<code>", "/slide/<code>"),
// or in "?thiep=<code>" in links sent before that address existed.
export const readParam = (name: string) => {
  const inPath = name === "thiep" ? location.pathname.match(/^\/(?:t|slide)\/([^/]+)/)?.[1] : undefined;
  return (inPath ?? new URLSearchParams(location.search).get(name) ?? "").trim();
};
