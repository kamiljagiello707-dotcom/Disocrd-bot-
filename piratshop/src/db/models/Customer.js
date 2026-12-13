// 🏴‍☠️ PiratShop︲klient: suma wydatków (grosze), liczba zamówień, ranga, nick MC i klucz przenoszenia danych
// spent / orders to „licznik” liczony z kolekcji orders – po każdej zmianie zamówień (anulowanie, przeniesienie)
// bot przelicza je od nowa z orders (services/klienci.js → przelicz), więc nie rozjadą się.
const { Schema, model } = require('mongoose');
const { SNOWFLAKE, NICK_MC, calkowita } = require('./wspolne.js');

const customerSchema = new Schema(
  {
    guildId: { type: String, required: true, match: SNOWFLAKE },
    userId: { type: String, required: true, match: SNOWFLAKE },
    nickMc: { type: String, trim: true, match: [NICK_MC, 'Nick MC: 3-16 znaków (litery, cyfry, _)'], default: null },
    spent: { type: Number, default: 0, min: 0, validate: calkowita },
    orders: { type: Number, default: 0, min: 0, validate: calkowita },
    rankKey: { type: String, default: null }, // ostatnia nadana ranga (do „Level up!”)
    // bez domyślnego null: $min/$max przy nowym zakupie działają na brakującym polu (null w Mongo jest „mniejszy” od każdej daty)
    firstOrderAt: { type: Date },
    lastOrderAt: { type: Date },
    // klucz przenoszenia: trzymamy tylko skrót SHA-256 – sam klucz widzi wyłącznie klient
    transfer: {
      type: new Schema({ hash: { type: String, required: true, match: /^[a-f0-9]{64}$/ }, expiresAt: { type: Date, required: true } }, { _id: false }),
      default: null,
    },
    transferredFrom: { type: [String], default: [] }, // stare konta, z których przeniesiono dane
  },
  { timestamps: true, versionKey: false, collection: 'customers' },
);

customerSchema.index({ guildId: 1, userId: 1 }, { unique: true }); // jeden klient = jeden dokument na serwer
customerSchema.index({ guildId: 1, spent: -1 }); // topka klientów i „Twoje miejsce”
customerSchema.index({ 'transfer.hash': 1 }, { sparse: true }); // szybkie „Użyj klucza”

module.exports = model('Customer', customerSchema);
