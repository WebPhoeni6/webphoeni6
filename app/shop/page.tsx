import type { Metadata } from "next";
import Nav from "@/components/Nav";
import Shop from "@/components/Shop";
import Contact from "@/components/Contact";
import JsonLd from "@/components/JsonLd";
import { getContent } from "@/lib/store";
import { breadcrumbs, brandSchema, fullName, graph, personSchema } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { profile } = await getContent();
  const name = fullName(profile);
  const title = `Digital posters by ${name}`;
  const description = `Download posters from the ${name} poster series, including the Board Notes chess set. Pay once, get the files straight away.`;
  return {
    title,
    description,
    alternates: { canonical: "/shop" },
    openGraph: { type: "website", url: "/shop", siteName: "Web Phoenix", title, description, images: ["/shop/queen.webp"] },
    twitter: { card: "summary_large_image", title, description, images: ["/shop/queen.webp"] },
  };
}

export default async function ShopPage() {
  const { profile } = await getContent();
  return (
    <>
      <JsonLd
        json={graph(
          personSchema(profile),
          brandSchema(profile),
          breadcrumbs([
            { name: "Home", path: "/" },
            { name: "Shop", path: "/shop" },
          ]),
        )}
      />
      <main className="mx-auto max-w-[1600px] bg-[#111]">
        <Nav />
        <section className="relative bg-paper px-5 pb-28 pt-32 text-ink md:px-10 md:pt-44">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink/50">Shop</p>
          <h1 className="mt-6 font-display text-[clamp(2.1rem,6.65vw,6.3rem)] font-bold leading-[1.02] tracking-[-0.03em]">
            Posters
            <br />
            you can keep
          </h1>
          <p className="mb-14 mt-8 max-w-xl text-[15px] leading-relaxed text-ink/70 md:mb-20 md:text-base">
            Digital downloads from my poster series. Choose what you like, pay once, and the files are yours straight away.
          </p>
          <Shop />
        </section>
        <Contact />
      </main>
    </>
  );
}
