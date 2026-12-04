import { NextResponse } from "next/server";
import { getFile, readDownloadToken } from "@/lib/shop-server";

export const dynamic = "force-dynamic";

/** Streams one paid poster. The link is signed and expires, and it is only handed out after Paystack confirms payment. */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("t") ?? "";
  const t = readDownloadToken(token);
  if (!t) return new NextResponse("This download link has expired. Open your order page again to get a fresh one.", { status: 403 });

  const file = await getFile(t.file);
  if (!file) return new NextResponse("File not found.", { status: 404 });

  return new NextResponse(file as BodyInit, {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `attachment; filename="${t.file}-web-phoenix.png"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
