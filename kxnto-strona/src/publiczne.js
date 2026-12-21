// Publiczne API: dane strony głównej, lista projektów, projekt, wyświetlenia, formularz kontaktowy
import { Kategoria, Projekt, Opinia, Wiadomosc, bazaGotowa } from './db.js';
import { BladHttp, json, czytajJson, ip, limit, pierwszyRaz, adresStrony } from './http.js';
import { tekst, email as emailOk, SLUG } from './walidacja.js';
import { pobierz } from './tresci.js';
import { powiadomOWiadomosci } from './discord.js';

// ───────── pamięć podręczna (czyści ją panel po każdej zmianie) ─────────
let pamiecStrony = null;
let pamiecKategorii = null;
export function uniewaznij() {
  pamiecStrony = null;
  pamiecKategorii = null;
}

export async function widoczneKategorie() {
  if (pamiecKategorii && pamiecKategorii.t > Date.now() - 60_000) return pamiecKategorii.lista;
  const lista = await Kategoria.find({ widoczna: true }).sort({ kolejnosc: 1, createdAt: 1 }).lean();
  pamiecKategorii = { t: Date.now(), lista };
  return lista;
}

const KOLEJNOSC = {
  polecane: { wyrozniony: -1, kolejnosc: 1, createdAt: -1 },
  nowe: { createdAt: -1 },
  popularne: { wyswietlenia: -1, createdAt: -1 },
  rok: { rok: -1, createdAt: -1 },
  az: { tytul: 1 },
};

export function karta(p, kategorie) {
  const k = kategorie.find((x) => x.slug === p.kategoria);
  return {
    slug: p.slug,
    tytul: p.tytul,
    kategoria: p.kategoria,
    kategoriaNazwa: k?.nazwa || '',
    lead: p.lead,
    rok: p.rok,
    klient: p.klient,
    okladka: p.okladka,
    okladkaWH: p.okladkaWH || null,
    tagi: (p.tagi || []).slice(0, 4),
    technologie: (p.technologie || []).slice(0, 4),
    model: !!p.model?.plik,
    galeria: (p.galeria || []).slice(0, 6).map((g) => g.plik),
    ileZdjec: (p.galeria || []).length,
    kolor: p.kolor,
    wyrozniony: p.wyrozniony,
    wyswietlenia: p.wyswietlenia || 0,
  };
}

const KARTA_POLA = 'slug tytul kategoria lead rok klient okladka okladkaWH tagi technologie model galeria kolor wyrozniony wyswietlenia createdAt kolejnosc';

async function strona(req, res) {
  limit(`st:${ip(req)}`, 120, 60_000);
  const tresci = await pobierz();
  if (!bazaGotowa()) return json(res, 200, { baza: false, tresci, kategorie: [], wybrane: [], modele: [], opinie: [], ocena: null, liczby: { projekty: 0, kategorie: 0, opinie: 0 } });
  if (pamiecStrony && pamiecStrony.t > Date.now() - 30_000 && pamiecStrony.tresci === tresci) return json(res, 200, pamiecStrony.dane);

  const kategorie = await widoczneKategorie();
  const slugi = kategorie.map((k) => k.slug);
  const [ile, projekty, opinie] = await Promise.all([
    Projekt.aggregate([{ $match: { widoczny: true, kategoria: { $in: slugi } } }, { $group: { _id: '$kategoria', ile: { $sum: 1 } } }]),
    Projekt.find({ widoczny: true, kategoria: { $in: slugi } }).select(KARTA_POLA).sort(KOLEJNOSC.polecane).limit(400).lean(),
    Opinia.find({ widoczna: true }).sort({ kolejnosc: 1, createdAt: -1 }).limit(60).lean(),
  ]);
  const ileMapa = Object.fromEntries(ile.map((x) => [x._id, x.ile]));
  const kat = kategorie.map((k) => ({ slug: k.slug, nazwa: k.nazwa, opis: k.opis, ikona: k.ikona, kolor: k.kolor, ile: ileMapa[k.slug] || 0 }));

  // „Wybrane projekty” – po kilka z każdej kategorii, wyróżnione najpierw
  const wybrane = [];
  for (const k of kategorie) {
    const zKategorii = projekty.filter((p) => p.kategoria === k.slug).slice(0, 8);
    if (zKategorii.length) wybrane.push({ slug: k.slug, nazwa: k.nazwa, ikona: k.ikona, projekty: zKategorii.map((p) => karta(p, kategorie)) });
    if (wybrane.length >= 8) break;
  }
  const modele = (await Projekt.find({ widoczny: true, kategoria: { $in: slugi }, 'model.plik': { $exists: true, $ne: '' } }).select('slug tytul kategoria model okladka').sort(KOLEJNOSC.polecane).limit(10).lean()).map((p) => ({
    slug: p.slug,
    tytul: p.tytul,
    kategoriaNazwa: kategorie.find((k) => k.slug === p.kategoria)?.nazwa || '',
    model: { plik: p.model.plik, autoObrot: p.model.autoObrot !== false, tlo: p.model.tlo || '', animacje: p.model.animacje || 0 },
  }));
  const oceny = opinie.map((o) => o.ocena).filter(Boolean);
  const dane = {
    baza: true,
    tresci,
    kategorie: kat,
    wybrane,
    modele,
    opinie: opinie.map((o) => {
      const p = o.projekt && projekty.find((x) => x.slug === o.projekt); // tylko widoczne projekty
      return { autor: o.autor, rola: o.rola, tytul: o.tytul, tresc: o.tresc, ocena: o.ocena, avatar: o.avatar, projekt: p ? { slug: p.slug, tytul: p.tytul } : null };
    }),
    ocena: oceny.length ? Math.round((oceny.reduce((a, b) => a + b, 0) / oceny.length) * 10) / 10 : null,
    liczby: { projekty: projekty.length, kategorie: kat.filter((k) => k.ile).length || kat.length, opinie: opinie.length },
  };
  pamiecStrony = { t: Date.now(), tresci, dane };
  return json(res, 200, dane);
}

const escRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function projekty(req, res, url) {
  limit(`pl:${ip(req)}`, 120, 60_000);
  wymagajBazy();
  const kategorie = await widoczneKategorie();
  const slugi = kategorie.map((k) => k.slug);
  const filtr = { widoczny: true, kategoria: { $in: slugi } };
  const kat = url.searchParams.get('kategoria') || '';
  if (kat) filtr.kategoria = slugi.includes(kat) ? kat : '__brak__';
  const q = (url.searchParams.get('q') || '').trim().slice(0, 60);
  if (q) {
    const r = new RegExp(escRegex(q), 'i');
    filtr.$or = [{ tytul: r }, { lead: r }, { klient: r }, { tagi: r }, { technologie: r }];
  }
  if (url.searchParams.get('model') === '1') filtr['model.plik'] = { $exists: true, $ne: '' };
  const sort = KOLEJNOSC[url.searchParams.get('sort')] || KOLEJNOSC.polecane;
  const od = Math.max(0, Math.min(5000, Number(url.searchParams.get('od')) || 0));
  const ile = Math.max(1, Math.min(48, Number(url.searchParams.get('ile')) || 12));
  const [lista, razem] = await Promise.all([Projekt.find(filtr).select(KARTA_POLA).sort(sort).skip(od).limit(ile).lean(), Projekt.countDocuments(filtr)]);
  return json(res, 200, { lista: lista.map((p) => karta(p, kategorie)), razem, od, ile });
}

async function projekt(req, res, slug) {
  limit(`pj:${ip(req)}`, 120, 60_000);
  wymagajBazy();
  if (!SLUG.test(slug)) throw new BladHttp(404, 'Nie ma takiego projektu.');
  const kategorie = await widoczneKategorie();
  const slugi = kategorie.map((k) => k.slug);
  const p = await Projekt.findOne({ slug, widoczny: true, kategoria: { $in: slugi } }).lean();
  if (!p) throw new BladHttp(404, 'Nie ma takiego projektu – może został ukryty albo zmienił adres.');
  const kolejka = await Projekt.find({ widoczny: true, kategoria: { $in: slugi } }).select('slug tytul kategoria okladka').sort(KOLEJNOSC.polecane).lean();
  const i = kolejka.findIndex((x) => x.slug === slug);
  const sasiad = (x) => (x && x.slug !== slug ? { slug: x.slug, tytul: x.tytul, okladka: x.okladka, kategoriaNazwa: kategorie.find((k) => k.slug === x.kategoria)?.nazwa || '' } : null);
  const podobne = await Projekt.find({ widoczny: true, kategoria: p.kategoria, slug: { $ne: slug } }).select(KARTA_POLA).sort(KOLEJNOSC.polecane).limit(3).lean();
  if (podobne.length < 3) {
    const reszta = await Projekt.find({ widoczny: true, kategoria: { $in: slugi }, slug: { $nin: [slug, ...podobne.map((x) => x.slug)] } })
      .select(KARTA_POLA)
      .sort(KOLEJNOSC.popularne)
      .limit(3 - podobne.length)
      .lean();
    podobne.push(...reszta);
  }
  const k = kategorie.find((x) => x.slug === p.kategoria);
  return json(res, 200, {
    projekt: {
      ...karta(p, kategorie),
      kategoriaIkona: k?.ikona || 'layers',
      tagi: p.tagi,
      technologie: p.technologie,
      czas: p.czas,
      rola: p.rola,
      kontekst: p.kontekst,
      zakres: p.zakres,
      funkcje: p.funkcje,
      efekt: p.efekt,
      link: p.link,
      linkNazwa: p.linkNazwa,
      galeria: p.galeria.map((g) => ({ plik: g.plik, podpis: g.podpis || '', wh: g.wh || null })),
      model: p.model?.plik ? { plik: p.model.plik, nazwa: p.model.nazwa, rozmiar: p.model.rozmiar, animacje: p.model.animacje || 0, autoObrot: p.model.autoObrot !== false, tlo: p.model.tlo || '' } : null,
      dodano: p.createdAt,
    },
    poprzedni: sasiad(kolejka[i - 1] || kolejka[kolejka.length - 1]),
    nastepny: sasiad(kolejka[i + 1] || kolejka[0]),
    podobne: podobne.map((x) => karta(x, kategorie)),
  });
}

async function wyswietlenie(req, res, slug) {
  if (!SLUG.test(slug) || !bazaGotowa()) return json(res, 200, { ok: true });
  if (pierwszyRaz(`w:${ip(req)}:${slug}`, 6 * 3600_000)) await Projekt.updateOne({ slug, widoczny: true }, { $inc: { wyswietlenia: 1 } });
  return json(res, 200, { ok: true });
}

async function kontakt(req, res) {
  const d = await czytajJson(req, 16 * 1024);
  // pułapka na boty: ukryte pole wypełnia tylko automat → udajemy sukces i nic nie zapisujemy
  if (typeof d.strona === 'string' && d.strona.trim()) return json(res, 200, { ok: true });
  limit(`kontakt:${ip(req)}`, 3, 10 * 60_000);
  wymagajBazy();
  const tresci = await pobierz();
  const kategorie = await widoczneKategorie();
  const imie = tekst(d.imie, { min: 2, max: 60, nazwa: 'Imię' });
  const email = emailOk(d.email);
  const discord = tekst(d.discord, { max: 40, nazwa: 'Nick na Discordzie' });
  if (discord && !/^[\p{L}\p{N}._#\- ]+$/u.test(discord)) throw new BladHttp(400, 'Nick na Discordzie ma dziwne znaki – wpisz sam nick, np. kuba.dev');
  if (!email && !discord) throw new BladHttp(400, 'Zostaw e-mail albo nick na Discordzie – inaczej nie będę miał jak odpisać 😅');
  const uslugi = [...kategorie.map((k) => k.nazwa), 'Inne'];
  const usluga = uslugi.includes(d.usluga) ? d.usluga : 'Inne';
  const budzet = tresci.formularz.budzety.includes(d.budzet) ? d.budzet : 'Jeszcze nie wiem';
  const termin = tresci.formularz.terminy.includes(d.termin) ? d.termin : 'Bez pośpiechu';
  const tresc = tekst(d.tresc, { min: 10, max: 3000, nazwa: 'Wiadomość', wiele: true });
  if (d.zgoda !== true) throw new BladHttp(400, 'Zaznacz zgodę na kontakt, żebym mógł odpisać.');
  const w = await Wiadomosc.create({ imie, email, discord, usluga, budzet, termin, tresc });
  powiadomOWiadomosci(w, `${adresStrony(req)}/admin#wiadomosci`).catch(() => {});
  return json(res, 201, { ok: true });
}

export function wymagajBazy() {
  if (!bazaGotowa()) throw new BladHttp(503, 'Baza chwilowo nie odpowiada – spróbuj za moment.');
}

export const publiczne = { strona, projekty, projekt, wyswietlenie, kontakt };
