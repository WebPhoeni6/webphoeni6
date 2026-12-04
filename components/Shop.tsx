"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { bundle, FILE_NOTE, naira, posters, previewSrc, PRICE_EACH, quote, titleOf } from "@/lib/shop";
import ContactLink from "./ContactLink";
import { ArrowUpRight, Reveal } from "./ui";

/** Only used when the server can't place the visitor: their time zone says whether they are in Nigeria. */
const guessNigeria = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone === "Africa/Lagos";
  } catch {
    return false;
  }
};

function Lock() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" aria-hidden>
      <rect x="3" y="7" width="10" height="7" rx="1.6" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5.2 7V5.2a2.8 2.8 0 015.6 0V7" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export default function Shop() {
  // Prices are in naira, so they are only shown (and the buy buttons only work) for visitors in Nigeria.
  // Until we know where the visitor is, nothing with a price is on the page.
  const [nigeria, setNigeria] = useState<boolean | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [paying, setPaying] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");

  useEffect(() => {
    let live = true;
    fetch("/api/region", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { region: string | null }) => live && setNigeria(j.region ? j.region === "ng" : guessNigeria()))
      .catch(() => live && setNigeria(guessNigeria()));
    return () => {
      live = false;
    };
  }, []);

  const q = useMemo(() => quote(picked), [picked]);
  const chessPicked = posters.filter((p) => p.chess && picked.includes(p.id)).length;
  const canSwap = chessPicked >= 5 && !picked.includes(bundle.id);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const swapToSet = () => setPicked((p) => [...p.filter((id) => !bundle.includes.includes(id)), bundle.id]);

  const pay = async () => {
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/shop/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: picked, email }) });
      const j = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !j.url) throw new Error(j.error || "Something went wrong. Please try again.");
      window.location.href = j.url; // Paystack's secure payment page
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  };

  const open = nigeria === true;
  const locked = nigeria === false;

  return (
    <div>
      {locked && (
        <Reveal>
          <div className="mb-10 flex flex-col gap-4 rounded-2xl bg-card p-6 ring-1 ring-line md:flex-row md:items-center md:justify-between md:p-8">
            <p className="max-w-xl text-[14px] leading-relaxed text-ink/70">
              Checkout is open to buyers in Nigeria for now. Want a poster from somewhere else? Message me and we will sort it out.
            </p>
            <ContactLink className="group inline-flex w-fit shrink-0 items-center gap-2 rounded-full bg-ember px-6 py-3.5 text-[13px] font-semibold text-[#111] transition-transform hover:scale-[1.04]">
              Message me
              <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </ContactLink>
          </div>
        </Reveal>
      )}

      {/* The chess set */}
      <Reveal>
        <div className={`grid overflow-hidden rounded-[1.6rem] ring-1 transition-colors md:grid-cols-[1.1fr_1fr] ${picked.includes(bundle.id) ? "bg-ember/10 ring-2 ring-ember" : "bg-card ring-line"}`}>
          <div className="grid grid-cols-3 gap-px bg-line">
            {bundle.includes.map((id) => (
              <div key={id} className="relative aspect-[4/5] bg-card">
                <Image src={previewSrc(id)} alt={`${titleOf(id)} poster`} fill sizes="(min-width: 768px) 20vw, 33vw" className="object-cover" />
              </div>
            ))}
          </div>
          <div className="flex flex-col justify-between gap-8 p-7 md:p-10">
            <div>
              <span className="rounded-full bg-ember px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#111]">{open ? `Save ${naira(PRICE_EACH * bundle.includes.length - bundle.price)}` : "The set"}</span>
              <h2 className="mt-5 font-display text-[clamp(1.6rem,3.2vw,2.6rem)] font-bold leading-[1.05] tracking-[-0.03em]">{bundle.title}</h2>
              <p className="mt-4 max-w-md text-[14px] leading-relaxed text-ink/65">{bundle.text}</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
              {open && <p className="font-display text-3xl font-bold tracking-[-0.02em]">{naira(bundle.price)}</p>}
              {open && (
                <button
                  onClick={() => toggle(bundle.id)}
                  aria-pressed={picked.includes(bundle.id)}
                  className={`inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-[13px] font-semibold transition-all active:scale-95 ${picked.includes(bundle.id) ? "bg-ink text-paper" : "bg-ember text-[#111] hover:scale-[1.03]"}`}
                >
                  {picked.includes(bundle.id) ? "Added" : "Add the set"}
                </button>
              )}
            </div>
          </div>
        </div>
      </Reveal>

      {/* Every poster */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {posters.map((p, i) => {
          const on = picked.includes(p.id) || (picked.includes(bundle.id) && !!p.chess);
          return (
            <Reveal key={p.id} delay={(i % 4) * 0.05}>
              <article className={`group relative overflow-hidden rounded-2xl ring-1 transition-all duration-500 ease-[var(--ease-out-expo)] hover:-translate-y-1 ${on ? "bg-ember/10 ring-2 ring-ember" : "bg-card ring-line hover:ring-ink/25"}`}>
                <div className="relative aspect-[4/5] overflow-hidden">
                  <Image src={previewSrc(p.id)} alt={`${p.title} poster`} fill sizes="(min-width: 1024px) 22vw, (min-width: 768px) 30vw, 46vw" className="object-cover transition-transform duration-[1100ms] ease-[var(--ease-out-expo)] group-hover:scale-[1.04]" />
                </div>
                <div className="flex items-center justify-between gap-2 p-3.5 sm:p-4">
                  <div className="min-w-0">
                    <h3 className="truncate text-[14px] font-semibold">{p.title}</h3>
                    {open && <p className="mt-0.5 text-[13px] text-ink/60">{naira(PRICE_EACH)}</p>}
                  </div>
                  {open && (
                    <button
                      onClick={() => toggle(p.id)}
                      disabled={picked.includes(bundle.id) && !!p.chess}
                      aria-pressed={on}
                      aria-label={on ? `Remove ${p.title}` : `Add ${p.title}`}
                      className={`grid size-10 shrink-0 place-items-center rounded-full transition-all active:scale-90 disabled:opacity-60 ${on ? "bg-ink text-paper" : "bg-ember text-[#111] hover:scale-110"}`}
                    >
                      {on ? (
                        <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden>
                          <path d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden>
                          <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                        </svg>
                      )}
                    </button>
                  )}
                </div>
              </article>
            </Reveal>
          );
        })}
      </div>

      <p className="mt-8 max-w-2xl text-[13px] leading-relaxed text-ink/55">
        {FILE_NOTE} You pay once on Paystack, by card, bank transfer or USSD, and your downloads are ready the moment it goes through. The previews above carry a small watermark; the files you download do not.
      </p>

      <AlreadyPaid reference={reference} setReference={setReference} />

      {/* Basket */}
      {open && q && q.files.length > 0 && (
        <div className="price-in sticky bottom-[4.75rem] z-20 mt-10 overflow-hidden rounded-2xl bg-night text-white shadow-[0_24px_60px_-18px_rgba(0,0,0,0.6)] ring-1 ring-white/10 md:bottom-4 md:mr-16">
          {canSwap && (
            <button onClick={swapToSet} className="flex w-full items-center justify-between gap-3 bg-ember px-5 py-3 text-left text-[12.5px] font-semibold leading-snug text-[#111] transition-colors hover:bg-[#ff6a3a] md:text-[13px]">
              <span>You have most of the chess set. Get all six for {naira(bundle.price)}.</span>
              <span className="shrink-0 rounded-full bg-[#111] px-3 py-1.5 text-[11px] text-white">Switch</span>
            </button>
          )}
          <div className="grid gap-4 p-5 md:grid-cols-[1fr_auto] md:items-center md:gap-8 md:p-6">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">
                Your basket · {q.files.length} {q.files.length === 1 ? "poster" : "posters"}
              </p>
              <p className="mt-2 font-display text-[clamp(1.6rem,6.5vw,2.3rem)] font-bold leading-none tracking-[-0.02em] tabular-nums">{naira(q.total)}</p>
              <p className="mt-1.5 text-[11px] uppercase tracking-[0.14em] text-white/50">Digital download · no delivery fee</p>
            </div>

            {!paying ? (
              <button onClick={() => setPaying(true)} className="inline-flex items-center justify-center rounded-full bg-ember px-7 py-3.5 text-[13px] font-semibold text-[#111] transition-transform hover:scale-[1.04]">
                Checkout
              </button>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void pay();
                }}
                className="grid gap-2.5 md:w-80"
              >
                <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/55" htmlFor="shop-email">
                  Your email, for the receipt
                </label>
                <input
                  id="shop-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="rounded-full bg-white/10 px-5 py-3.5 text-[14px] text-white outline-none ring-1 ring-white/15 placeholder:text-white/35 focus:ring-ember"
                />
                <button disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-full bg-ember px-6 py-3.5 text-[13px] font-semibold text-[#111] transition-transform hover:scale-[1.03] disabled:opacity-60">
                  <Lock />
                  {busy ? "Opening Paystack…" : `Pay ${naira(q.total)} with Paystack`}
                </button>
                {error && (
                  <p role="alert" className="text-[12px] text-[#ff9a7a]">
                    {error}
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** A way back to the downloads for someone who paid but closed the page: the reference is on their Paystack receipt. */
function AlreadyPaid({ reference, setReference }: { reference: string; setReference: (v: string) => void }) {
  return (
    <form action="/shop/thanks" className="mt-8 flex max-w-xl flex-col gap-3 rounded-2xl bg-card p-5 ring-1 ring-line sm:flex-row sm:items-center">
      <label htmlFor="ref" className="text-[13px] font-medium sm:shrink-0">
        Already paid?
      </label>
      <input
        id="ref"
        name="reference"
        value={reference}
        onChange={(e) => setReference(e.target.value)}
        placeholder="Paste the reference from your receipt"
        className="min-w-0 flex-1 rounded-full bg-paper px-4 py-2.5 text-[13px] outline-none ring-1 ring-line placeholder:text-ink/40 focus:ring-ember"
      />
      <button className="rounded-full bg-ink px-5 py-2.5 text-[13px] font-semibold text-paper">Get my downloads</button>
    </form>
  );
}
