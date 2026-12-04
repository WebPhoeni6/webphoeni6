// Uploads the full-quality posters that buyers download, to Vercel Blob under shop/<id>-<random>.png.
// The random part keeps the address unguessable; only the server ever uses it.
// Run again whenever a poster changes (it replaces the old copy):
//   node --env-file=.env.local scripts/upload-shop-files.mjs "C:/WebPhoenix/Design/poster"
import { del, list, put } from "@vercel/blob";
import fs from "node:fs";
import path from "node:path";

const dir = process.argv[2];
if (!dir) throw new Error('Pass the folder with the poster PNGs, e.g. "C:/WebPhoenix/Design/poster"');
if (!process.env.BLOB_READ_WRITE_TOKEN) throw new Error("BLOB_READ_WRITE_TOKEN is missing. Run with --env-file=.env.local");

const ids = ["apple", "zurich", "birds-of-america", "phonograph", "pizza", "coca-cola", "pawn", "bishop", "knight", "rook", "king", "queen"];
for (const id of ids) {
  const { blobs } = await list({ prefix: `shop/${id}-`, limit: 20 });
  if (blobs.length) await del(blobs.map((b) => b.url));
  const body = fs.readFileSync(path.join(dir, `${id}.png`));
  const res = await put(`shop/${id}.png`, body, { access: "public", addRandomSuffix: true, contentType: "image/png", cacheControlMaxAge: 60 });
  console.log(id, "uploaded", Math.round(body.length / 1024) + " KB ->", res.pathname);
}
