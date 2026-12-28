// 🔮 Aurabot︲modele MongoDB. Każdy dokument ma guildId, więc serwery nigdy się nie mieszają, a dane jednego serwera da się usunąć jednym ruchem.
const { Schema, model } = require('mongoose');
const M = Schema.Types.Mixed;
const opcje = { minimize: false, versionKey: false };
const s = (pola, indeksy = [], o = {}) => {
  const x = new Schema(pola, { ...opcje, ...o });
  for (const [k, w] of indeksy) x.index(k, w);
  return x;
};

const Serwer = model('Serwer', s({
  _id: String,
  nazwa: String,
  marka: { type: M, default: {} }, // nazwa, emoji, kolor, styl nazw, literki, tło banerów
  opis: { type: String, default: '' }, // co właściciel napisał o serwerze – AI pisze pod to wszystkie teksty
  typ: { type: String, default: 'spolecznosc' },
  kanaly: { type: M, default: {} }, // funkcja → ID kanału
  kategorie: { type: M, default: {} }, // grupa → ID kategorii
  role: { type: M, default: {} }, // klucz → ID roli
  ekipa: { type: M, default: {} }, // ID roli → poziom (zarzad, admin, mod, pomoc)
  moduly: { type: M, default: {} }, // klucz → { wl, dane, wiadomosc, stan }
  ai: { type: M, default: {} },
  premiumDo: Date,
  blokada: String,
  wyszedl: Date,
  dodany: { type: Date, default: Date.now },
}));
const Szkic = model('Szkic', s({
  _id: String, guildId: String, userId: String, rodzaj: String, modul: String, opis: String, poprawki: { type: [String], default: [] }, plan: M, kanal: String, zrodlo: String, ziarno: { type: Number, default: 0 },
  wygasa: { type: Date, default: () => new Date(Date.now() + 24 * 3600e3) },
}, [[{ wygasa: 1 }, { expireAfterSeconds: 0 }], [{ guildId: 1 }]]));
const Budowa = model('Budowa', s({
  guildId: String, userId: String, nazwa: String, rodzaj: String, zrobione: { type: [M], default: [] }, zmienione: { type: [M], default: [] }, kopiaId: String, przed: M, cofnieta: Boolean, data: { type: Date, default: Date.now },
}, [[{ guildId: 1, data: -1 }]]));
const Kopia = model('Kopia', s({ guildId: String, kod: { type: String, unique: true }, nazwa: String, userId: String, auto: Boolean, dane: M, data: { type: Date, default: Date.now } }, [[{ guildId: 1, data: -1 }]]));
const Ticket = model('Ticket', s({
  guildId: String, channelId: { type: String, unique: true, sparse: true }, kod: { type: String, unique: true }, userId: String, tag: String, typ: String, nazwaTypu: String, odpowiedzi: { type: [M], default: [] },
  osoby: { type: [String], default: [] }, przejal: String, produkt: String, cena: { type: Number, default: 0 }, metoda: String, zrealizowany: Date, status: { type: String, default: 'otwarty' }, podsumowanie: String, powiadomienie: String,
  czeka: { type: Date, default: Date.now }, ostatnia: { type: Date, default: Date.now }, przypomniane: Date, zamyka: Date, zamknal: String, powod: String, data: { type: Date, default: Date.now }, koniec: Date,
}, [[{ guildId: 1, status: 1 }], [{ guildId: 1, userId: 1, status: 1 }]]));
const Zakup = model('Zakup', s({ guildId: String, userId: String, sprzedawca: String, produkt: String, cena: Number, metoda: String, ticket: String, wiadomosc: String, data: { type: Date, default: Date.now } }, [[{ guildId: 1, userId: 1 }], [{ guildId: 1, sprzedawca: 1 }]]));
const Opinia = model('Opinia', s({ guildId: String, userId: String, tresc: String, oceny: M, srednia: Number, wiadomosc: String, data: { type: Date, default: Date.now } }, [[{ guildId: 1, data: -1 }]]));
const Osoba = model('Osoba', s({
  guildId: String, userId: String, xp: { type: Number, default: 0 }, poziom: { type: Number, default: 0 }, wiadomosci: { type: Number, default: 0 }, wydane: { type: Number, default: 0 },
  zaprosil: String, zaproszen: { type: Number, default: 0 }, wyszlo: { type: Number, default: 0 }, urodziny: String, urodzinyRok: Number, los: Date, warny: { type: [M], default: [] },
}, [[{ guildId: 1, userId: 1 }, { unique: true }], [{ guildId: 1, xp: -1 }], [{ guildId: 1, wydane: -1 }], [{ guildId: 1, zaproszen: -1 }], [{ guildId: 1, urodziny: 1 }]]));
// konkursy, ankiety, propozycje, podania i partnerstwa: jedna kolekcja, bo każde z nich to „wiadomość + głosy/osoby + termin”
const Wpis = model('Wpis', s({
  guildId: String, rodzaj: String, kod: { type: String, unique: true }, channelId: String, messageId: String, userId: String, dane: { type: M, default: {} }, osoby: { type: [String], default: [] }, glosy: { type: M, default: {} },
  stan: { type: String, default: 'trwa' }, koniec: Date, data: { type: Date, default: Date.now },
}, [[{ guildId: 1, rodzaj: 1, stan: 1 }], [{ stan: 1, koniec: 1 }], [{ messageId: 1 }]]));
const Pokoj = model('Pokoj', s({ _id: String, guildId: String, userId: String }, [[{ guildId: 1 }]]));
const Licznik = model('Licznik', s({ _id: String, n: { type: Number, default: 0 }, wygasa: Date }, [[{ wygasa: 1 }, { expireAfterSeconds: 0 }]]));

const WSZYSTKIE = [Szkic, Budowa, Kopia, Ticket, Zakup, Opinia, Osoba, Wpis, Pokoj];
// wszystko, co bot wie o danym serwerze
const usunDane = async (guildId) => {
  await Promise.all(WSZYSTKIE.map((m) => m.deleteMany({ guildId })));
  await Serwer.deleteOne({ _id: guildId });
};
module.exports = { Serwer, Szkic, Budowa, Kopia, Ticket, Zakup, Opinia, Osoba, Wpis, Pokoj, Licznik, usunDane };
