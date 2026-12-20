// Połączenie z MongoDB + modele zamówień i kodów rabatowych
import mongoose from 'mongoose';
import { config } from './config.js';

mongoose.set('strictQuery', true);

const historiaSchema = new mongoose.Schema(
  { status: String, data: { type: Date, default: Date.now }, kto: { type: String, default: 'system' } },
  { _id: false },
);

// bot złożony przez klienta w kreatorze (obrazki emotek leżą w kolekcji „pliki”)
const kreatorSchema = new mongoose.Schema(
  {
    nazwa: String,
    kolor: String,
    naglowek: String,
    separator: String,
    stopka: String,
    banery: Boolean,
    avatar: { type: String, default: '' },
    moduly: [String],
    pakietMin: String,
    panele: [{ modul: String, emoji: String, tytul: String, gora: String, dol: String, _id: false }],
    produkty: [{ nazwa: String, cena: Number, emoji: String, _id: false }],
    kategorieTicketow: [{ nazwa: String, emoji: String, _id: false }],
    emotki: [{ nazwa: String, plik: String, typ: String, _id: false }],
    uwagi: String,
  },
  { _id: false },
);

const zamowienieSchema = new mongoose.Schema(
  {
    kod: { type: String, required: true, unique: true, index: true },
    kategoria: { type: String, required: true },
    kategoriaNazwa: String,
    pakiet: { type: String, required: true },
    pakietNazwa: String,
    dodatki: [{ id: String, nazwa: String, cena: Number, okres: String, _id: false }],
    projekt: {
      nazwa: { type: String, required: true },
      opis: { type: String, required: true },
      kolor: String,
      jezyk: String,
      link: String,
    },
    kontakt: { discord: { type: String, required: true }, email: String },
    platnosc: String,
    ekspres: Boolean,
    kodRabatowy: String,
    ceny: {
      cenaPakietu: { type: Number, default: null },
      suma: Number,
      rabat: Number,
      rabatProcent: Number,
      doZaplaty: Number,
      miesiecznie: Number,
      doUstalenia: Boolean,
    },
    status: { type: String, default: 'nowe', index: true },
    notatkaPubliczna: { type: String, default: '' },
    notatkaWewnetrzna: { type: String, default: '' },
    historia: [historiaSchema],
    kreator: { type: kreatorSchema, default: undefined },
  },
  { timestamps: true },
);
zamowienieSchema.index({ createdAt: -1 });

const kodSchema = new mongoose.Schema(
  {
    kod: { type: String, required: true, unique: true, index: true },
    procent: { type: Number, required: true, min: 1, max: 90 },
    limit: { type: Number, default: 0 }, // 0 = bez limitu
    uzycia: { type: Number, default: 0 },
    aktywny: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// obrazki: emotki i avatary z kreatora (prywatne) oraz okładki portfolio (publiczne)
const plikSchema = new mongoose.Schema(
  {
    typ: { type: String, required: true },
    dane: { type: Buffer, required: true },
    rozmiar: Number,
    nazwa: { type: String, default: '' },
    publiczny: { type: Boolean, default: false },
    wlasciciel: { type: String, index: true }, // kod zamówienia albo „portfolio:<id>”
  },
  { timestamps: true },
);

const projektSchema = new mongoose.Schema(
  {
    tytul: { type: String, required: true },
    kategoria: { type: String, default: 'boty' },
    opis: { type: String, default: '' },
    tagi: [String],
    link: { type: String, default: '' },
    wynik: { type: String, default: '' },
    obrazek: { type: String, default: '' },
    wyrozniony: { type: Boolean, default: false },
    widoczny: { type: Boolean, default: true },
    kolejnosc: { type: Number, default: 0 },
  },
  { timestamps: true },
);
projektSchema.index({ widoczny: 1, kolejnosc: 1 });

export const Zamowienie = mongoose.model('Zamowienie', zamowienieSchema, 'zamowienia');
export const KodRabatowy = mongoose.model('KodRabatowy', kodSchema, 'kody');
export const Plik = mongoose.model('Plik', plikSchema, 'pliki');
export const Projekt = mongoose.model('Projekt', projektSchema, 'portfolio');

export const bazaGotowa = () => mongoose.connection.readyState === 1;

export async function polacz() {
  if (!config.mongo) {
    console.warn('⚠️  Brak MONGODB_URI w .env – strona działa, ale zamówienia online są wyłączone.');
    return;
  }
  const sprobuj = async () => {
    try {
      await mongoose.connect(config.mongo, { serverSelectionTimeoutMS: 6000 });
      await Promise.all([Zamowienie.init(), KodRabatowy.init(), Plik.init(), Projekt.init()]);
      console.log('✅ MongoDB połączone');
    } catch (e) {
      console.error(`❌ MongoDB: ${e.message} – próbuję ponownie za 15 s`);
      setTimeout(sprobuj, 15000).unref();
    }
  };
  mongoose.connection.on('disconnected', () => console.warn('⚠️  MongoDB rozłączone – mongoose spróbuje wrócić sam'));
  await sprobuj();
}

export const rozlacz = () => mongoose.disconnect();
