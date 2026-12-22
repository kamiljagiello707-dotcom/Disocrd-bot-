// 💧 FastBuy™︲ustawienia serwera: role, kategorie, kanały, panele, opłaty i rekordy
const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    guildId: { type: String, required: true, unique: true, match: /^\d{17,20}$/ },
    roles: { type: Map, of: String, default: {} },
    categories: { type: Map, of: String, default: {} },
    channels: { type: Map, of: String, default: {} },
    panels: { type: Map, of: new Schema({ channelId: String, messageId: String }, { _id: false }), default: {} },
    records: { lc: { count: { type: Number, default: 0 }, day: { type: String, default: '' } } }, // rekord LC w jeden dzień
    dailySent: { type: String, default: '' }, // YYYY-MM-DD ostatniego raportu
    remindedWeek: { type: String, default: '' }, // YYYY-MM-DD ostatniego przypomnienia o rozliczeniu
    ordersClosed: { type: Boolean, default: false }, // „Pause Purchases” – nowych zakupów nie przyjmujemy, reszta działa
    ltcAddress: { type: String, default: '' }, // adres LTC do rozliczeń (Owner Panel)
    feePct: { type: Number, default: null, min: 0, max: 100 }, // opłata sprzedawcy w % (null = z configu)
    feeMinGr: { type: Number, default: null, min: 0 }, // minimalna opłata (null = z configu)
  },
  { timestamps: true },
);
module.exports = model('Guild', schema);
