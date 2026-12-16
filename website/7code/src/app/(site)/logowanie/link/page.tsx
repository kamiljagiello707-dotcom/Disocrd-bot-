import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { Page } from "@/components/page";
import { loginWithToken } from "@/actions/auth";
import { btn, cx } from "@/components/ui";

export const metadata: Metadata = { title: "Potwierdź logowanie", robots: { index: false } };

/* Link z maila otwiera tę stronę zamiast logować od razu: skanery poczty, które
   „klikają” w linki, nie zużyją jednorazowego tokenu. */
export default async function LinkPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  return (
    <Page>
      <section className="mx-auto flex min-h-[80dvh] max-w-md flex-col items-center justify-center px-4 pt-28 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-fg text-ink">
          <span className="fancy text-3xl">7</span>
        </span>
        <h1 className="mt-8 text-[2.5rem] font-semibold leading-[1] tracking-[-0.04em]">
          Jeszcze <span className="fancy text-muted">jedno kliknięcie.</span>
        </h1>
        <p className="mt-4 text-muted">Potwierdź, że to Ty, a przeniesiemy Cię do panelu.</p>
        {t ? (
          <form action={loginWithToken} className="mt-8 w-full">
            <input type="hidden" name="token" value={t} />
            <button className={cx(btn.primary, "h-12 w-full")}>
              Zaloguj się <ArrowRight size={16} />
            </button>
          </form>
        ) : (
          <p className="mt-8 text-sm">Brak tokenu w linku. Wyślij nowy kod na stronie logowania.</p>
        )}
      </section>
    </Page>
  );
}
