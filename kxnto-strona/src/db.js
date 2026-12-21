// Połączenie z MongoDB + modele. Obrazki i modele 3D leżą w GridFS (kolekcje pliki.files / pliki.chunks).
import mongoose from 'mongoose';
import { config } from './config.js';

mongoose.set('strictQuery', true);

const kategoriaSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    nazwa: { type: String, required: true },
    opis: { type: String, default: '' },
    ikona: { type: String, default: 'layers' },
    kolor: { type: String, default: '' },
    kolejnosc: { type: Number, default: 0 },
    widoczna: { type: Boolean, default: true },
  },
  { timestamps: true },
);

const projektSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    tytul: { type: String, required: true },
    kategoria: { type: String, required: true, index: true },
    lead: { type: String, default: '' },
    klient: { type: String, default: '' },
    rok: { type: Number, default: null },
    czas: { type: String, default: '' },
    rola: { type: String, default: '' },
    kontekst: { type: String, default: '' },
    zakres: { type: String, default: '' },
    funkcje: [String],
    efekt: { type: String, default: '' },
    technologie: [String],
    tagi: [String],
    link: { type: String, default: '' },
    linkNazwa: { type: String, default: '' },
    okladka: { type: String, default: '' },
    okladkaWH: { type: [Number], default: undefined },
    galeria: [{ plik: String, podpis: String, wh: { type: [Number], default: undefined }, _id: false }],
    model: {
      type: new mongoose.Schema(
        {
          plik: String,
          nazwa: String,
          rozmiar: Number,
          animacje: Number,
          autoObrot: { type: Boolean, default: true },
          tlo: { type: String, default: '' },
        },
        { _id: false },
      ),
      default: undefined,
    },
    kolor: { type: String, default: '' },
    wyrozniony: { type: Boolean, default: false },
    widoczny: { type: Boolean, default: true },
    kolejnosc: { type: Number, default: 0 },
    wyswietlenia: { type: Number, default: 0 },
    autor: { type: String, default: '' },
  },
  { timestamps: true },
);
projektSchema.index({ widoczny: 1, kolejnosc: 1, createdAt: -1 });

const opiniaSchema = new mongoose.Schema(
  {
    autor: { type: String, required: true },
    rola: { type: String, default: 'Klient' },
    tytul: { type: String, default: '' },
    tresc: { type: String, required: true },
    ocena: { type: Number, default: 5, min: 1, max: 5 },
    avatar: { type: String, default: '' },
    projekt: { type: String, default: '' },
    widoczna: { type: Boolean, default: true },
    kolejnosc: { type: Number, default: 0 },
    przyklad: { type: Boolean, default: false }, // dodana przez `npm run demo`
  },
  { timestamps: true },
);

const wiadomoscSchema = new mongoose.Schema(
  {
    imie: String,
    email: String,
    discord: String,
    usluga: String,
    budzet: String,
    termin: String,
    tresc: String,
    status: { type: String, default: 'nowa', index: true },
    notatka: { type: String, default: '' },
  },
  { timestamps: true },
);
wiadomoscSchema.index({ createdAt: -1 });

const ustawieniaSchema = new mongoose.Schema({ _id: String, dane: { type: mongoose.Schema.Types.Mixed, default: {} } }, { timestamps: true, minimize: false });

const adminSchema = new mongoose.Schema(
  {
    login: { type: String, required: true, unique: true },
    nazwa: { type: String, default: '' },
    hash: { type: String, required: true },
    sol: { type: String, required: true },
    uprawnienia: [String],
    aktywny: { type: Boolean, default: true },
    wersja: { type: Number, default: 1 }, // podbijana przy zmianie hasła/uprawnień → stare sesje wygasają
    ostatnio: { type: Date, default: null },
  },
  { timestamps: true },
);

const dziennikSchema = new mongoose.Schema({
  kto: String,
  akcja: String,
  cel: { type: String, default: '' },
  data: { type: Date, default: Date.now },
});
dziennikSchema.index({ data: 1 }, { expireAfterSeconds: 180 * 24 * 3600 });

export const Kategoria = mongoose.model('Kategoria', kategoriaSchema, 'kategorie');
export const Projekt = mongoose.model('Projekt', projektSchema, 'projekty');
export const Opinia = mongoose.model('Opinia', opiniaSchema, 'opinie');
export const Wiadomosc = mongoose.model('Wiadomosc', wiadomoscSchema, 'wiadomosci');
export const Ustawienia = mongoose.model('Ustawienia', ustawieniaSchema, 'ustawienia');
export const Admin = mongoose.model('Admin', adminSchema, 'admini');
export const Dziennik = mongoose.model('Dziennik', dziennikSchema, 'dziennik');

let kubel = null;
export const pliki = () => kubel;
export const bazaGotowa = () => mongoose.connection.readyState === 1 && !!kubel;

const naStart = [];
export const poPolaczeniu = (fn) => naStart.push(fn);

export async function polacz() {
  if (!config.mongo) {
    console.warn('⚠️  Brak MONGODB_URI w .env – strona ruszy, ale bez bazy nie pokaże projektów i nie zapisze wiadomości.');
    return;
  }
  const sprobuj = async () => {
    try {
      await mongoose.connect(config.mongo, { serverSelectionTimeoutMS: 6000 });
      kubel = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'pliki', chunkSizeBytes: 1024 * 1024 });
      await Promise.all([Kategoria, Projekt, Opinia, Wiadomosc, Ustawienia, Admin, Dziennik].map((m) => m.init()));
      await mongoose.connection.db.collection('pliki.files').createIndex({ 'metadata.wlasciciel': 1 });
      for (const fn of naStart) await fn();
      console.log('✅ MongoDB połączone');
    } catch (e) {
      kubel = null;
      console.error(`❌ MongoDB: ${e.message} – próbuję ponownie za 15 s`);
      setTimeout(sprobuj, 15000).unref();
    }
  };
  mongoose.connection.on('disconnected', () => !zamykam && console.warn('⚠️  MongoDB rozłączone – mongoose spróbuje wrócić sam'));
  await sprobuj();
}

let zamykam = false;
export function rozlacz() {
  zamykam = true;
  return mongoose.disconnect();
}
