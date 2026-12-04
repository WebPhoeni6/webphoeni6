import { NextResponse } from "next/server";
import { naira, quote } from "@/lib/shop";
import { hasFile, newReference, paystack } from "@/lib/shop-server";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

/**
 * Starts a Paystack payment. The browser only says which posters and which email. The price is worked
 * out here from lib/shop.ts, so it can't be changed from the page.
 */
export async function POST(request: Request) {
  let body: { ids?: unknown; email?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 120) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  const q = quote(Array.isArray(body.ids) ? body.ids.filter((x): x is string => typeof x === "string").slice(0, 30) : []);
  if (!q) return NextResponse.json({ error: "Your basket is empty or has an item that no longer exists." }, { status: 400 });

  // Never take money for a file that can't be delivered.
  const present = await Promise.all(q.files.map(hasFile));
  if (present.some((ok) => !ok)) {
    console.error("Shop: a paid file is missing, checkout refused:", q.files.filter((_, i) => !present[i]).join(", "));
    return NextResponse.json({ error: "These posters can't be bought right now. Please try again later." }, { status: 503 });
  }

  // Always send people back to the live site in production, whatever Host header the request had.
  const origin = process.env.NODE_ENV === "production" ? SITE_URL : new URL(request.url).origin;
  const reference = newReference();

  try {
    const res = await paystack<{ authorization_url: string }>("/transaction/initialize", {
      method: "POST",
      body: {
        email,
        amount: q.total * 100, // Paystack counts in kobo
        currency: "NGN",
        reference,
        callback_url: `${origin}/shop/thanks`,
        metadata: {
          items: q.lines.map((l) => l.id),
          cancel_action: `${origin}/shop`,
          custom_fields: [
            { display_name: "Order", variable_name: "order", value: q.lines.map((l) => l.title).join(", ") },
            { display_name: "What you get", variable_name: "delivery", value: `${q.files.length} digital poster${q.files.length === 1 ? "" : "s"}, ${naira(q.total)}` },
          ],
        },
      },
    });
    if (!res.status || !res.data?.authorization_url) {
      console.error("Paystack initialize failed:", res.message);
      return NextResponse.json({ error: "Payments are not available right now. Please try again in a moment." }, { status: 502 });
    }
    return NextResponse.json({ url: res.data.authorization_url, reference });
  } catch (e) {
    console.error("Paystack initialize error:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Payments are not available right now. Please try again in a moment." }, { status: 502 });
  }
}
