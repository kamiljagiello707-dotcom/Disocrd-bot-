// 💙 kxnto™︲ustawienia serwera: role, kategorie, kanały, panele, przyklejone wiadomości, opłaty, strona i rekordy
const { Schema, model } = require('mongoose');

const schema = new Schema(
  {
    guildId: { type: String, required: true, unique: true, match: /^\d{17,20}$/ },
    roles: { type: Map, of: String, default: {} },
    categories: { type: Map, of: String, default: {} },
    channels: { type: Map, of: String, default: {} },
    panels: { type: Map, of: new Schema({ channelId: String, messageId: String }, { _id: false }), default: {} },
    sticky: { type: Map, of: String, default: {} }, // kanał → id przyklejonej wiadomości (wraca na dół)
    records: { lc: { count: { type: Number, default: 0 }, day: { type: String, default: '' } } }, // rekord LC w jeden dzień
    dailySent: { type: String, default: '' }, // YYYY-MM-DD ostatniego raportu
    remindedWeek: { type: String, default: '' }, // YYYY-MM-DD ostatniego przypomnienia o rozliczeniu
    ordersClosed: { type: Boolean, default: false }, // „Zamknij Zlecenia” – nowych zleceń nie bierzemy, pomoc działa
    siteUrl: { type: String, default: '', maxlength: 300 }, // Nasza Strona (Panel Ownera)
    invite: { type: String, default: '' }, // stałe zaproszenie do naszej reklamy (partnerstwa)
    ltcAddress: { type: String, default: '' }, // adres LTC do rozliczeń (Panel Ownera)
    feePct: { type: Number, default: null, min: 0, max: 100 }, // opłata sprzedawcy w % (null = z configu)
    feeMinGr: { type: Number, default: null, min: 0 }, // minimalna opłata w groszach (null = z configu)
  },
  { timestamps: true },
);
module.exports = model('Guild', schema);
