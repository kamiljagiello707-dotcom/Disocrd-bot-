/* Treści, które właściciel zmienia najczęściej: kontakt, cennik, typy botów. */

export const site = {
  name: "7code",
  domain: "7code.pl",
  tagline: "Boty Discord na zamówienie",
  description:
    "Projektuję i piszę boty Discord: tickety, moderacja, ekonomia, sklepy i panele webowe. Zamów bota, śledź postęp w panelu i rozmawiaj ze mną bez wychodzenia ze strony.",
  email: "kontakt@7code.pl",
  discordInvite: "https://discord.gg/",
  responseTime: "zwykle w ciągu kilku godzin",
};

export type BotType = {
  id: string;
  name: string;
  short: string;
  base: number; // cena bazowa w zł
};

export const botTypes: BotType[] = [
  { id: "ticket", name: "Bot ticketów", short: "Panel, kategorie, formularze, transkrypty", base: 150 },
  { id: "moderacja", name: "Moderacja", short: "Automod, logi, kary, weryfikacja", base: 120 },
  { id: "ekonomia", name: "Ekonomia i levele", short: "Waluta, sklep, rankingi, nagrody", base: 200 },
  { id: "sklep", name: "Sklep i płatności", short: "Produkty, zamówienia, płatności, dostawa", base: 300 },
  { id: "dashboard", name: "Bot z panelem www", short: "Konfiguracja bota przez stronę", base: 450 },
  { id: "custom", name: "Własny pomysł", short: "Opisz, co ma robić, a wycenię", base: 0 },
];

export type Feature = { id: string; name: string; price: number };

export const features: Feature[] = [
  { id: "slash", name: "Komendy slash", price: 0 },
  { id: "components", name: "Components V2", price: 30 },
  { id: "db", name: "Baza danych", price: 40 },
  { id: "logs", name: "Logi i audyt", price: 30 },
  { id: "transcripts", name: "Transkrypty HTML", price: 40 },
  { id: "verify", name: "Weryfikacja", price: 40 },
  { id: "giveaway", name: "Giveawaye", price: 50 },
  { id: "stats", name: "Statystyki", price: 50 },
  { id: "payments", name: "Płatności online", price: 120 },
  { id: "api", name: "Integracja z API", price: 80 },
  { id: "i18n", name: "Kilka języków", price: 60 },
  { id: "panel", name: "Panel www", price: 250 },
];

export const budgets = [
  { id: "do-150", name: "do 150 zł" },
  { id: "150-400", name: "150–400 zł" },
  { id: "400-800", name: "400–800 zł" },
  { id: "800+", name: "powyżej 800 zł" },
  { id: "nie-wiem", name: "Nie wiem, wyceń" },
];

export const deadlines = [
  { id: "luz", name: "Bez pośpiechu", mult: 1 },
  { id: "2tyg", name: "Do 2 tygodni", mult: 1 },
  { id: "tydzien", name: "Do tygodnia", mult: 1.15 },
  { id: "ekspres", name: "Ekspres 72 h", mult: 1.4 },
];

export const serverSizes = [
  { id: "do-100", name: "do 100 osób" },
  { id: "100-1000", name: "100–1000" },
  { id: "1000-10000", name: "1k–10k" },
  { id: "10000+", name: "10k+" },
];

export const packages = [
  {
    name: "Start",
    price: "od 120 zł",
    desc: "Jeden konkretny bot na jeden serwer.",
    items: ["Komendy slash", "Konfiguracja w pliku", "Instrukcja uruchomienia", "7 dni poprawek"],
  },
  {
    name: "Pro",
    price: "od 350 zł",
    desc: "Rozbudowany bot z bazą danych i logami.",
    items: ["Wszystko ze Start", "Baza danych i logi", "Components V2", "Hosting 24/7 przez miesiąc", "30 dni wsparcia"],
    featured: true,
  },
  {
    name: "Custom",
    price: "wycena",
    desc: "System szyty na miarę: panel www, płatności, API.",
    items: ["Panel webowy", "Płatności i integracje", "Kilka serwerów", "Priorytetowy kontakt"],
  },
];

/* Szacunek widoczny w formularzu zamówienia. Ostateczną cenę ustala admin w panelu. */
export function estimate(type: string, feats: string[], deadline: string, hosting: boolean) {
  const t = botTypes.find((b) => b.id === type);
  if (!t || t.id === "custom") return null;
  const f = feats.reduce((s, id) => s + (features.find((x) => x.id === id)?.price ?? 0), 0);
  const mult = deadlines.find((d) => d.id === deadline)?.mult ?? 1;
  const base = (t.base + f + (hosting ? 30 : 0)) * mult;
  const round = (v: number) => Math.round(v / 10) * 10;
  return { min: round(base * 0.9), max: round(base * 1.35) };
}

export const statuses = [
  { id: "nowe", name: "Nowe", desc: "Zamówienie czeka na przeczytanie." },
  { id: "wycena", name: "Wycena", desc: "Ustalamy zakres i cenę." },
  { id: "realizacja", name: "Realizacja", desc: "Bot powstaje." },
  { id: "testy", name: "Testy", desc: "Sprawdzasz bota na swoim serwerze." },
  { id: "gotowe", name: "Gotowe", desc: "Bot oddany. Dzięki!" },
] as const;

export const allStatuses = [...statuses.map((s) => s.id), "anulowane"] as const;
export type OrderStatus = (typeof allStatuses)[number];

export function statusName(id: string) {
  if (id === "anulowane") return "Anulowane";
  return statuses.find((s) => s.id === id)?.name ?? id;
}

export const portfolioCategories = ["Tickety", "Moderacja", "Ekonomia", "Sklepy", "Panele www", "Strony", "Inne"];
