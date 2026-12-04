/**
 * The shop: digital posters, paid in naira through Paystack.
 *
 * Prices live here and nowhere else. The server works the total out from these numbers itself, so a
 * buyer can never change what they pay from the browser.
 */
export type Poster = { id: string; title: string; chess?: boolean };

// Newest first, the same order as the poster series.
export const posters: Poster[] = [
  { id: "apple", title: "Apple" },
  { id: "zurich", title: "Zurich" },
  { id: "birds-of-america", title: "Birds of America" },
  { id: "phonograph", title: "Phonograph" },
  { id: "pizza", title: "Pizza" },
  { id: "coca-cola", title: "Coca-Cola" },
  { id: "pawn", title: "Pawn", chess: true },
  { id: "bishop", title: "Bishop", chess: true },
  { id: "knight", title: "Knight", chess: true },
  { id: "rook", title: "Rook", chess: true },
  { id: "king", title: "King", chess: true },
  { id: "queen", title: "Queen", chess: true },
];

/** Launch prices, in naira. Change them here. */
export const PRICE_EACH = 1000;

export const bundle = {
  id: "board-notes",
  title: "Board Notes: the chess set",
  text: "All six chess pieces in one download: pawn, bishop, knight, rook, king and queen.",
  price: 4000,
  includes: posters.filter((p) => p.chess).map((p) => p.id),
};

export const FILE_NOTE = "PNG, 1080 × 1350 px. Sharp on screens and great for wallpapers and social posts.";

export const previewSrc = (id: string) => `/shop/${id}.webp`;
export const titleOf = (id: string) => (id === bundle.id ? bundle.title : (posters.find((p) => p.id === id)?.title ?? id));

export type Quote = {
  lines: { id: string; title: string; price: number }[];
  /** The poster files the buyer gets, with no duplicates. */
  files: string[];
  total: number;
};

/**
 * Prices an order. Returns null when the order has an unknown item.
 * A poster that is already inside the bundle in the same order is not charged twice.
 */
export function quote(ids: string[]): Quote | null {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return null;
  const known = new Set([bundle.id, ...posters.map((p) => p.id)]);
  if (!unique.every((id) => known.has(id))) return null;

  const hasBundle = unique.includes(bundle.id);
  const lines: Quote["lines"] = [];
  const files = new Set<string>();
  for (const id of unique) {
    if (id === bundle.id) {
      lines.push({ id, title: bundle.title, price: bundle.price });
      bundle.includes.forEach((f) => files.add(f));
    } else if (hasBundle && bundle.includes.includes(id)) {
      // Covered by the bundle: free, so it is not listed as a charge.
      files.add(id);
    } else {
      lines.push({ id, title: titleOf(id), price: PRICE_EACH });
      files.add(id);
    }
  }
  return { lines, files: [...files], total: lines.reduce((s, l) => s + l.price, 0) };
}

export const naira = (n: number) => `₦${n.toLocaleString("en-US")}`;
