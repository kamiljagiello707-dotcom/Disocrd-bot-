import type { Metadata } from "next";
import { Page } from "@/components/page";
import { OrderWizard } from "@/components/order-wizard";
import { getUser } from "@/lib/auth";
import { eyebrow } from "@/components/ui";

export const metadata: Metadata = { title: "Zamów bota", description: "Formularz zamówienia bota Discord z szacunkiem ceny na żywo." };

export default async function OrderPage({ searchParams }: { searchParams: Promise<{ typ?: string }> }) {
  const { typ } = await searchParams;
  const user = await getUser();
  return (
    <Page>
      <section className="mx-auto max-w-6xl px-4 pb-10 pt-32 sm:px-6 sm:pt-40 lg:px-8">
        <p className={eyebrow}>Zamówienie</p>
        <h1 className="mt-4 text-[clamp(2.5rem,5.5vw,4.25rem)] font-semibold leading-[1] tracking-[-0.05em]">
          Zamów bota <span className="fancy text-[1.08em] text-muted">w dwie minuty.</span>
        </h1>
        <p className="mt-5 max-w-[36rem] text-[1.0625rem] text-muted">Pięć krótkich kroków. Szkic zapisuje się sam, więc możesz wrócić później.</p>
        <div className="mt-14">
          <OrderWizard loggedIn={!!user} initialType={typ} defaults={{ name: user?.name ?? "", discord: user?.discord ?? "" }} />
        </div>
      </section>
    </Page>
  );
}
