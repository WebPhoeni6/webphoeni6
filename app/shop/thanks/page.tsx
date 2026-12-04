import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Nav from "@/components/Nav";
import { downloadToken, verifyOrder } from "@/lib/shop-server";
import { previewSrc } from "@/lib/shop";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your posters", robots: { index: false, follow: false } };

const note = "mt-6 max-w-lg text-[15px] leading-relaxed text-ink/70";
const kicker = "text-[11px] font-semibold uppercase tracking-[0.18em] text-ink/50";

export default async function ThanksPage({ searchParams }: { searchParams: Promise<{ reference?: string; trxref?: string }> }) {
  const sp = await searchParams;
  const reference = (sp.reference || sp.trxref || "").trim();
  const order = reference ? await verifyOrder(reference) : null;

  return (
    <main className="min-h-svh bg-paper text-ink">
      <Nav />
      <div className="mx-auto max-w-[1100px] px-5 pb-28 pt-32 md:px-10 md:pt-44">
        {order?.ok ? (
          <>
            <p className={kicker}>Payment received</p>
            <h1 className="mt-6 font-display text-[clamp(2.1rem,6vw,5rem)] font-bold leading-[1.02] tracking-[-0.03em]">
              Thank you.
              <br />
              Your posters are ready.
            </h1>
            <p className={note}>
              Tap a download to save the file. Bookmark this page: you can come back to it any time with your payment reference, <span className="font-mono text-[13px]">{reference}</span>.
            </p>
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              {order.files.map((f) => (
                <li key={f.id} className="overflow-hidden rounded-2xl bg-card ring-1 ring-line">
                  <div className="relative aspect-[4/5]">
                    <Image src={previewSrc(f.id)} alt={`${f.title} poster`} fill sizes="(min-width: 768px) 30vw, 90vw" className="object-cover" />
                  </div>
                  <div className="flex items-center justify-between gap-3 p-4">
                    <span className="text-[14px] font-semibold">{f.title}</span>
                    <a href={`/api/shop/download?t=${encodeURIComponent(downloadToken(reference, f.id))}`} className="rounded-full bg-ember px-4 py-2.5 text-[12px] font-semibold text-[#111] transition-transform hover:scale-105">
                      Download
                    </a>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-10 max-w-lg text-[13px] leading-relaxed text-ink/55">Download links last two hours. If one stops working, reload this page and you will get fresh ones. If anything goes wrong, message me with your reference and I will sort it out.</p>
          </>
        ) : order && order.reason === "pending" ? (
          <>
            <p className={kicker}>Not confirmed yet</p>
            <h1 className="mt-6 font-display text-[clamp(2rem,5.5vw,4.4rem)] font-bold leading-[1.02] tracking-[-0.03em]">We have not got your payment yet</h1>
            <p className={note}>If you paid by bank transfer it can take a few minutes to go through. Reload this page in a moment. If you did not finish paying, you can go back and try again.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={`/shop/thanks?reference=${encodeURIComponent(reference)}`} className="rounded-full bg-ember px-6 py-3.5 text-[13px] font-semibold text-[#111]">
                Check again
              </Link>
              <Link href="/shop" className="rounded-full border border-ink/20 px-6 py-3.5 text-[13px] font-medium">
                Back to the shop
              </Link>
            </div>
          </>
        ) : (
          <>
            <p className={kicker}>Your posters</p>
            <h1 className="mt-6 font-display text-[clamp(2rem,5.5vw,4.4rem)] font-bold leading-[1.02] tracking-[-0.03em]">{order ? "We could not match that payment" : "Find your downloads"}</h1>
            <p className={note}>
              {order
                ? "That reference does not match a completed order. Check it against your Paystack receipt, or message me and I will help."
                : "Paste the reference from your Paystack receipt email to get your downloads."}
            </p>
            <form action="/shop/thanks" className="mt-8 flex max-w-xl flex-col gap-3 sm:flex-row">
              <input name="reference" defaultValue={reference} placeholder="Payment reference" className="min-w-0 flex-1 rounded-full bg-card px-5 py-3.5 text-[14px] outline-none ring-1 ring-line placeholder:text-ink/40 focus:ring-ember" />
              <button className="rounded-full bg-ember px-6 py-3.5 text-[13px] font-semibold text-[#111]">Get my downloads</button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
