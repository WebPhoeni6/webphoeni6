// Makes the small watermarked previews shown in the shop (public/shop/<id>.webp) from the full-size
// poster PNGs. Usage: node scripts/make-shop-previews.cjs "C:/path/to/poster-folder"
const sharp = require("sharp");
const fs = require("node:fs");
const path = require("node:path");

const dir = process.argv[2];
if (!dir) throw new Error('Pass the folder with the poster PNGs, e.g. node scripts/make-shop-previews.cjs "C:/WebPhoenix/Design/poster"');
const ids = ["apple", "zurich", "birds-of-america", "phonograph", "pizza", "coca-cola", "pawn", "bishop", "knight", "rook", "king", "queen"];
const W = 600, H = 750;
const mark = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><text x="${W - 22}" y="${H - 24}" text-anchor="end" font-family="Arial, sans-serif" font-size="26" font-weight="700" letter-spacing="2" fill="#ffffff" fill-opacity="0.78" stroke="#000" stroke-opacity="0.35" stroke-width="1">WEBPHOENIX.NET</text></svg>`,
);

(async () => {
  fs.mkdirSync("public/shop", { recursive: true });
  for (const id of ids) {
    const src = path.join(dir, `${id}.png`);
    const out = `public/shop/${id}.webp`;
    await sharp(src).resize(W, H, { fit: "cover" }).composite([{ input: mark }]).webp({ quality: 72, effort: 5 }).toFile(out);
    console.log(id, Math.round(fs.statSync(out).size / 1024) + " KB");
  }
})();
