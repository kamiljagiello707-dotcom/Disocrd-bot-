// Połączenie z MongoDB + modele zamówień i kodów rabatowych
import mongoose from 'mongoose';
import { config } from './config.js';

mongoose.set('strictQuery', true);

const historiaSchema = new mongoose.Schema(
  { status: String, data: { type: Date, default: Date.now }, kto: { type: String, default: 'system' } },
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

export const Zamowienie = mongoose.model('Zamowienie', zamowienieSchema, 'zamowienia');
export const KodRabatowy = mongoose.model('KodRabatowy', kodSchema, 'kody');

export const bazaGotowa = () => mongoose.connection.readyState === 1;

export async function polacz() {
  if (!config.mongo) {
    console.warn('⚠️  Brak MONGODB_URI w .env – strona działa, ale zamówienia online są wyłączone.');
    return;
  }
  const sprobuj = async () => {
    try {
      await mongoose.connect(config.mongo, { serverSelectionTimeoutMS: 6000 });
      await Promise.all([Zamowienie.init(), KodRabatowy.init()]);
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
