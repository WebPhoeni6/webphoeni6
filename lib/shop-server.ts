import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { list } from "@vercel/blob";
import { quote, titleOf } from "./shop";

const secret = () => {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("PAYSTACK_SECRET_KEY is not set");
  return key;
};

export const newReference = () => `wp_${Date.now().toString(36)}_${randomBytes(6).toString("hex")}`;

/** Calls the Paystack API with the secret key. The key never leaves the server. */
export async function paystack<T>(path: string, init?: { method?: "GET" | "POST"; body?: unknown }): Promise<{ status: boolean; message: string; data: T }> {
  const res = await fetch(`https://api.paystack.co${path}`, {
    method: init?.method ?? "GET",
    headers: { Authorization: `Bearer ${secret()}`, "Content-Type": "application/json" },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  return res.json();
}

type Verified = {
  status: string;
  amount: number;
  currency: string;
  customer?: { email?: string };
  metadata?: { items?: string[] } | string | null;
};

export type Order =
  | { ok: true; email: string; items: { id: string; title: string }[]; files: { id: string; title: string }[] }
  | { ok: false; reason: "not-found" | "pending" | "mismatch" };

/**
 * Asks Paystack whether a payment really went through, and for what. Files are only ever given out
 * after this says success, in naira, for exactly the amount the items cost.
 */
export async function verifyOrder(reference: string): Promise<Order> {
  if (!/^[A-Za-z0-9_-]{6,80}$/.test(reference)) return { ok: false, reason: "not-found" };
  let res;
  try {
    res = await paystack<Verified>(`/transaction/verify/${encodeURIComponent(reference)}`);
  } catch {
    return { ok: false, reason: "pending" };
  }
  if (!res.status || !res.data) return { ok: false, reason: "not-found" };
  const d = res.data;
  if (d.status !== "success") return { ok: false, reason: "pending" };

  const meta = typeof d.metadata === "object" && d.metadata ? d.metadata : {};
  const q = quote(Array.isArray(meta.items) ? meta.items : []);
  if (!q || d.currency !== "NGN" || d.amount !== q.total * 100) return { ok: false, reason: "mismatch" };

  return {
    ok: true,
    email: d.customer?.email ?? "",
    items: q.lines.map((l) => ({ id: l.id, title: l.title })),
    files: q.files.map((id) => ({ id, title: titleOf(id) })),
  };
}

// ---- Download links: signed, so they only work for a paid order, and they expire.

const sign = (payload: string) => createHmac("sha256", `${secret()}:download`).update(payload).digest("base64url");

export function downloadToken(reference: string, file: string, hours = 2) {
  const payload = Buffer.from(JSON.stringify({ r: reference, f: file, e: Date.now() + hours * 3600_000 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readDownloadToken(token: string): { reference: string; file: string } | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const good = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (good.length !== given.length || !timingSafeEqual(good, given)) return null;
  try {
    const { r, f, e } = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (typeof r !== "string" || typeof f !== "string" || typeof e !== "number" || Date.now() > e) return null;
    return { reference: r, file: f };
  } catch {
    return null;
  }
}

/**
 * The paid files sit in Blob under shop/<id>-<random>.png. The random part means nobody can guess a
 * file's address, and the address is only ever used here, on the server.
 * While developing, a copy in private-files/shop/<id>.png (git-ignored) is used instead.
 */
async function blobUrl(id: string): Promise<string | null> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
  try {
    const { blobs } = await list({ prefix: `shop/${id}-`, limit: 5 });
    return blobs.find((b) => new RegExp(`^shop/${id}-[A-Za-z0-9]+\.png$`).test(b.pathname))?.url ?? null;
  } catch {
    return null;
  }
}

const localPath = (id: string) => path.join(process.cwd(), "private-files", "shop", `${id}.png`);
const useLocal = () => process.env.NODE_ENV !== "production";

/** The file as bytes ready to send, or null when it is not there. */
export async function getFile(id: string): Promise<ReadableStream | Buffer | null> {
  if (!/^[a-z0-9-]+$/.test(id)) return null;
  const url = await blobUrl(id);
  if (url) {
    const res = await fetch(url, { cache: "no-store" });
    return res.ok && res.body ? res.body : null;
  }
  if (useLocal()) {
    try {
      return await fs.readFile(localPath(id));
    } catch {
      return null;
    }
  }
  return null;
}

/** True when the file can be delivered. Checked before taking any payment. */
export async function hasFile(id: string): Promise<boolean> {
  if (!/^[a-z0-9-]+$/.test(id)) return false;
  if (await blobUrl(id)) return true;
  if (useLocal()) {
    try {
      await fs.access(localPath(id));
      return true;
    } catch {}
  }
  return false;
}
