import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Page } from "@/components/page";
import { LoginForm } from "@/components/login-form";
import { getUser, safeNext } from "@/lib/auth";

export const metadata: Metadata = { title: "Logowanie", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; blad?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next) ?? undefined;
  const user = await getUser();
  if (user) redirect(next ?? (user.role === "admin" ? "/admin" : "/panel"));

  return (
    <Page>
      <section className="relative overflow-hidden">
        <div aria-hidden className="line-grid pointer-events-none absolute inset-0 -z-10 [mask-image:radial-gradient(55%_55%_at_50%_40%,#000,transparent)]" />
        <div className="mx-auto grid min-h-[calc(100dvh-4rem)] max-w-7xl items-center gap-16 px-4 pb-16 pt-32 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="hidden lg:block">
            <h1 className="text-[clamp(3rem,5.5vw,4.75rem)] font-semibold leading-[0.98] tracking-[-0.05em]">
              Zaloguj się
              <span className="fancy block text-[1.08em] text-muted">bez hasła.</span>
            </h1>
            <p className="mt-6 max-w-[28rem] text-[1.0625rem] leading-relaxed text-muted">
              Wpisz e-mail, a dostaniesz jednorazowy kod. W panelu zobaczysz swoje zamówienia, wyceny i rozmowy.
            </p>
            <ol className="mt-10 space-y-4">
              {["Wpisujesz e-mail", "Dostajesz 6-cyfrowy kod", "Jesteś w swoim panelu"].map((t, i) => (
                <li key={t} className="flex motion-safe:animate-fade-up items-center gap-4" style={{ animationDelay: `${200 + i * 120}ms` }}>
                  <span className="grid size-9 place-items-center rounded-full border border-line-strong">
                    <span className="fancy text-lg">{i + 1}</span>
                  </span>
                  <span className="text-fg/90">{t}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="mx-auto w-full max-w-[27rem]">
            <div className="rounded-3xl border border-line bg-card/80 p-6 shadow-[0_40px_100px_-30px_rgb(0_0_0/0.9)] backdrop-blur-xl sm:p-8">
              <h2 className="mb-1 text-2xl font-semibold tracking-[-0.03em] lg:hidden">
                Zaloguj się <span className="fancy text-muted">bez hasła.</span>
              </h2>
              <p className="mb-7 text-sm text-muted lg:hidden">Dostaniesz jednorazowy kod na maila.</p>
              <p className="mb-7 hidden font-mono text-[11px] uppercase tracking-[0.18em] text-muted lg:block">Logowanie · kod z maila</p>
              <LoginForm next={next} initialError={sp.blad === "link" ? "Link wygasł albo był już użyty. Wyślij nowy kod." : undefined} />
            </div>
          </div>
        </div>
      </section>
    </Page>
  );
}
