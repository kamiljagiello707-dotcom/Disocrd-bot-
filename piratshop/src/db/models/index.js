// 🏴‍☠️ PiratShop︲wszystkie modele w jednym miejscu
//
// Kolekcje i powiązania:
//   guilds     – ustawienia serwera z /setup (ID ról, kanałów, paneli)            klucz: guildId
//   customers  – klient: suma wydatków, liczba zamówień, ranga, nick MC, klucz    klucz: guildId + userId
//   orders     – każdy zakup (kod PS-0001, serwer, produkt, kwota w groszach)     klucz: guildId + code
//                orders.userId → customers.userId (w obrębie guildId) – historia klienta
//   counters   – liczniki do kodów zamówień (atomowe $inc)                        klucz: `${guildId}:orders`
//
// Kwoty trzymamy w GROSZACH (liczby całkowite) – zero błędów zaokrągleń typu 0.1 + 0.2.
module.exports = {
  Guild: require('./Guild.js'),
  Customer: require('./Customer.js'),
  Order: require('./Order.js'),
  Counter: require('./Counter.js'),
};
