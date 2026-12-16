const { Schema, model } = require('mongoose');

const ticketSchema = new Schema(
  {
    guildId: { type: String, required: true },
    num: { type: Number, required: true },
    channelId: { type: String, index: true },
    ownerId: { type: String, required: true },
    ownerTag: String,
    typ: { type: String, required: true },
    odpowiedzi: [{ _id: false, id: String, pytanie: String, odpowiedz: String }],
    produkt: String,
    metoda: String,
    cena: { type: Number, default: null }, // grosze, bez prowizji
    etap: { type: String, enum: ['nowy', 'do_zaplaty', 'oplacone', 'zrealizowane'], default: 'nowy' },
    status: { type: String, enum: ['otwarty', 'zamkniety'], default: 'otwarty' },
    przejal: { type: String, default: null },
    kartaId: String,
    dodani: [String],
    ostatniKlient: Date,
    ostatniaObsluga: Date,
    pierwszaOdpowiedz: Date,
    przypomniano: { type: Date, default: null },
    zawolanoObsluge: Date,
    zawolanoKlienta: Date,
    zrealizowano: Date,
    zrealizowal: String,
    zamowienieId: String,
    lcNum: { type: Number, default: null },
    zamknijPo: { type: Date, default: null },
    zamknijPowod: String,
    zamknieto: Date,
    zamknal: String,
    powod: String,
    kanalUsuniety: { type: Boolean, default: false },
    ocena: { type: Number, default: null },
    opinia: String,
  },
  { timestamps: true },
);
ticketSchema.index({ guildId: 1, num: 1 }, { unique: true });
ticketSchema.index({ guildId: 1, status: 1 });
ticketSchema.index({ guildId: 1, ownerId: 1, status: 1 });

module.exports = model('Ticket', ticketSchema);
