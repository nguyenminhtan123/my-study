// The card's photos in the order the slideshow tells them.
interface Src {
  src: string;
}

/** Opens with the couple, ends with the card's own last photo; each photo once. */
export const slideOrder = <P extends Src>(photos: Record<string, P | undefined> = {}, album: P[] = []): P[] => {
  const { cover, couple, destiny, thanks, ...others } = photos;
  const first = cover ?? couple ?? destiny ?? thanks;
  const all = [first, couple, album[0], ...Object.values(others), ...album, ...[destiny, thanks].filter((p) => p !== first)];
  const seen = new Set<string>();
  return all.filter((p): p is P => !!p?.src && !seen.has(p.src) && !!seen.add(p.src));
};
