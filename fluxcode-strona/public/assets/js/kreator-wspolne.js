// FluxCode – dane kreatora bota: szablony, szkic w przeglądarce, paczka do wysłania z zamówieniem
import { pakietKreatora } from './cena.js';
import { base64 } from './obrazy.js';

export const KLUCZ_KREATORA = 'flx-kreator';
export const SEPARATORY = ['︲', 'ˈ', '•', '|', '»'];
export const NAGLOWKI = [
  { id: 'kod', nazwa: 'Ramka kodu', opis: '# ```TYTUŁ```' },
  { id: 'pogrubiony', nazwa: 'Duży nagłówek', opis: '## Tytuł' },
  { id: 'zwykly', nazwa: 'Pogrubiona linia', opis: '**Tytuł**' },
];

const zTieru = (oferta, ...tiery) => oferta.kreator.moduly.filter((m) => tiery.includes(m.od)).map((m) => m.id);
export const SZABLONY = [
  { id: 'community', nazwa: 'Społeczność', ikona: 'users', opis: 'Weryfikacja, powitania, tickety pomocy i konkursy.', moduly: (o) => zTieru(o, 'community') },
  { id: 'shop', nazwa: 'Sklep', ikona: 'cart', opis: 'Cennik, tickety zakupu, legit check i opinie.', moduly: (o) => zTieru(o, 'community', 'shop') },
  { id: 'exchange', nazwa: 'Wymiana', ikona: 'exchange', opis: 'Kalkulator kursów, middleman i rozliczenia.', moduly: (o) => zTieru(o, 'community', 'shop', 'exchange') },
  { id: 'zero', nazwa: 'Od zera', ikona: 'sparkles', opis: 'Pusta kartka – wybierasz moduły sam.', moduly: () => ['tickety'] },
];

// paczki emotek – podmieniają ikonki wszystkich paneli naraz
export const PACZKI = [
  { id: 'klasyczne', nazwa: 'Klasyczne', emoji: { tickety: '🎫', weryfikacja: '🔐', powitalnia: '👋', regulamin: '📜', zaproszenia: '📨', konkursy: '🎉', autorole: '🏷️', cennik: '🛒', legit: '✅', opinie: '⭐', klient: '👤', statystyki: '📊', kalkulator: '🧮', middleman: '⚖️', blacklista: '🚫' } },
  { id: 'minimal', nazwa: 'Minimal', emoji: { tickety: '✉️', weryfikacja: '☑️', powitalnia: '✳️', regulamin: '📄', zaproszenia: '➕', konkursy: '✴️', autorole: '🔘', cennik: '💠', legit: '✔️', opinie: '✨', klient: '🔷', statystyki: '📈', kalkulator: '🔢', middleman: '🔗', blacklista: '⛔' } },
  { id: 'gaming', nazwa: 'Gaming', emoji: { tickety: '🎮', weryfikacja: '🛡️', powitalnia: '🕹️', regulamin: '📖', zaproszenia: '🎯', konkursy: '🏆', autorole: '🎲', cennik: '💎', legit: '⚔️', opinie: '🌟', klient: '👾', statystyki: '📊', kalkulator: '🧪', middleman: '🤝', blacklista: '💀' } },
  { id: 'hajs', nazwa: 'Hajs', emoji: { tickety: '💼', weryfikacja: '🔑', powitalnia: '🤑', regulamin: '📋', zaproszenia: '💌', konkursy: '🎁', autorole: '🔔', cennik: '💸', legit: '💰', opinie: '🏅', klient: '💳', statystyki: '📈', kalkulator: '🧾', middleman: '🏦', blacklista: '🚨' } },
];

export const EMOJI = ['🛒', '🎫', '⭐', '✅', '👤', '💎', '💸', '💰', '💳', '🎁', '🎉', '🏆', '🔥', '⚡', '🚀', '📦', '📊', '📈', '🧾', '🔐', '🛡️', '🔑', '📜', '📋', '📨', '💌', '🔔', '🏷️', '👋', '🤝', '⚖️', '🧮', '🚫', '⛔', '💀', '👾', '🎮', '🕹️', '🎯', '🎲', '🌟', '✨', '💜', '💙', '💚', '🧡', '❤️', '🤍', '🖤', '👑', '💼', '🏦', '🎨', '🖌️', '🧩', '🔧', '⚙️', '🌐', '💬', '❓', '📌', '📍', '🕐', '⏳', '➕', '✔️', '☑️', '💠', '🔷', '✴️'];

export const pusty = (oferta, szablon = 'shop') => {
  const s = SZABLONY.find((x) => x.id === szablon) || SZABLONY[1];
  return {
    wersja: 1,
    szablon: s.id,
    nazwa: '',
    kolor: '#ffffff',
    avatar: '',
    naglowek: 'kod',
    separator: '︲',
    stopka: '',
    banery: true,
    moduly: s.moduly(oferta),
    panele: {},
    produkty: oferta.kreator.produkty.map((p) => ({ ...p })),
    kategorieTicketow: oferta.kreator.kategorieTicketow.map((p) => ({ ...p })),
    emotki: [],
    uwagi: '',
  };
};

export function wczytajKreator() {
  try {
    const s = JSON.parse(localStorage.getItem(KLUCZ_KREATORA) || 'null');
    return s && s.wersja === 1 && Array.isArray(s.moduly) ? s : null;
  } catch {
    return null;
  }
}

// false = przeglądarka nie zmieściła szkicu (np. duże GIF-y) – trzeba dać znać klientowi
export function zapiszKreator(stan) {
  try {
    localStorage.setItem(KLUCZ_KREATORA, JSON.stringify(stan));
    return true;
  } catch {
    return false;
  }
}

export function usunKreator() {
  try {
    localStorage.removeItem(KLUCZ_KREATORA);
  } catch {
    /* nic */
  }
}

export const nazwaBota = (stan) => stan.nazwa.trim() || 'TwójShop';
export const modul = (oferta, id) => oferta.kreator.moduly.find((m) => m.id === id);

// treść panelu: domyślna z oferty + to, co klient zmienił
export function panelModulu(oferta, stan, id) {
  const m = modul(oferta, id);
  if (!m?.panel) return null;
  return { emoji: m.emoji, tytul: m.panel.tytul, gora: m.panel.gora, dol: m.panel.dol, ...(stan.panele[id] || {}) };
}

export const pakietMin = (oferta, stan) => pakietKreatora(oferta, stan.moduly);

// paczka do API (format sprawdzany po stronie serwera w sprawdzKreator)
export function doWyslania(oferta, stan) {
  return {
    nazwa: nazwaBota(stan),
    kolor: stan.kolor,
    naglowek: stan.naglowek,
    separator: stan.separator,
    stopka: stan.stopka,
    banery: stan.banery,
    moduly: stan.moduly,
    panele: stan.moduly.map((id) => ({ modul: id, ...panelModulu(oferta, stan, id) })).filter((p) => p.tytul),
    produkty: stan.moduly.includes('cennik') ? stan.produkty.filter((p) => p.nazwa.trim()) : [],
    kategorieTicketow: stan.moduly.includes('tickety') ? stan.kategorieTicketow.filter((p) => p.nazwa.trim()) : [],
    emotki: stan.emotki.map((e) => ({ nazwa: e.nazwa, dane: base64(e.dane) })),
    avatar: stan.avatar ? base64(stan.avatar) : null,
    uwagi: stan.uwagi,
  };
}

// config.json dla ekipy (w panelu admina) – ten sam kształt co config botów FluxCode
export function configBota(k) {
  return {
    nazwa: k.nazwa,
    kolor: k.kolor,
    style: { headerMode: k.naglowek, separator: k.separator, footer: k.stopka || `${k.nazwa}™︲© ${new Date().getFullYear()}`, banners: k.banery },
    moduly: k.moduly,
    panele: Object.fromEntries((k.panele || []).map((p) => [p.modul, { emoji: p.emoji, tytul: p.tytul, gora: p.gora, dol: p.dol }])),
    produkty: k.produkty || [],
    kategorieTicketow: k.kategorieTicketow || [],
    emojis: (k.emotki || []).map((e) => e.nazwa),
    uwagi: k.uwagi || '',
  };
}
