import type { Metadata } from "next";
import { Page } from "@/components/page";
import { eyebrow } from "@/components/ui";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Prywatność", description: "Jakie dane zbiera 7code i po co." };

const sections: [string, string][] = [
  ["Kto administruje danymi", `Strona ${site.domain}. Kontakt w sprawie danych: ${site.email}.`],
  [
    "Jakie dane zbieram",
    "Adres e-mail (do logowania i powiadomień), opcjonalnie imię i nick na Discordzie oraz treść zamówień i wiadomości. Przy logowaniu zapisuję też adres IP i przeglądarkę, żeby pokazać ci listę zalogowanych urządzeń i chronić konto przed nadużyciami.",
  ],
  ["Po co", "Żeby zrealizować zamówienie, odpowiadać na wiadomości i wysyłać powiadomienia o zmianach w zamówieniu. Nie wysyłam newsletterów ani reklam."],
  [
    "Ciasteczka",
    "Strona używa jednego ciasteczka: 7c_session, które utrzymuje zalogowanie przez 30 dni. Nie ma ciasteczek reklamowych ani analitycznych. Szkic formularza zamówienia zapisuje się w pamięci twojej przeglądarki i nie trafia na serwer, dopóki go nie wyślesz.",
  ],
  ["Komu przekazuję dane", "Nikomu na sprzedaż. Maile wysyła serwer pocztowy, a powiadomienia o nowych zamówieniach trafiają na mój prywatny kanał Discord."],
  ["Jak długo", "Dane zamówień trzymam, dopóki są potrzebne do rozliczeń i wsparcia. Kody logowania wygasają po 10 minutach, sesje po 30 dniach bez aktywności."],
  ["Twoje prawa", `Możesz poprosić o wgląd, poprawienie lub usunięcie danych. Napisz na ${site.email}.`],
];

export default function Privacy() {
  return (
    <Page>
      <article className="mx-auto max-w-3xl px-4 pb-24 pt-32 sm:px-6 sm:pt-40">
        <p className={eyebrow}>Dokumenty</p>
        <h1 className="mt-4 text-[clamp(2.5rem,6vw,4rem)] font-semibold leading-[1] tracking-[-0.05em]">
          Prywatność <span className="fancy text-[1.08em] text-muted">po ludzku.</span>
        </h1>
        <p className="mt-6 text-lg text-muted">Krótko i bez prawniczego żargonu: co zapisuję, po co i jak długo.</p>
        <ol className="mt-14 space-y-10">
          {sections.map(([h, t], i) => (
            <li key={h} className="grid gap-3 border-t border-line pt-6 sm:grid-cols-[3rem_1fr]">
              <span className="font-mono text-[12px] text-dim">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h2 className="text-lg font-semibold tracking-[-0.02em]">{h}</h2>
                <p className="mt-2 leading-relaxed text-muted">{t}</p>
              </div>
            </li>
          ))}
        </ol>
      </article>
    </Page>
  );
}
