// Stylizacja nazw kanałów, ról i kategorii – w jednym miejscu.
const SEP = 'ˈ';

/** Kanał: 🎫ˈtickety  •  z licznikiem: ✅ˈlegit-checki・128 */
function kanal(nazwa, emoji, licznik) {
  const n = String(nazwa).toLowerCase().replace(/\s+/g, '-');
  return `${emoji ? `${emoji}${SEP}` : ''}${n}${licznik != null ? `・${licznik}` : ''}`.slice(0, 100);
}

/** Kategoria: 〔🤖〕SKLEP */
const kategoria = (nazwa, emoji) => `〔${emoji}〕${String(nazwa).toUpperCase()}`.slice(0, 100);

/** Rola: 🛠️ ˈ Obsługa */
const rola = (nazwa, emoji) => `${emoji ? `${emoji} ${SEP} ` : ''}${nazwa}`.slice(0, 100);

/** Nick do nazwy kanału: małe litery, bez dziwnych znaków, max 20. */
function nick(tekst) {
  const n = String(tekst || 'klient')
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^a-z0-9ąćęłńóśźż_-]+/g, '')
    .slice(0, 20);
  return n || 'klient';
}

/** Ticket: 💻ˈzamówienie・nick */
const ticket = (typ, nazwaUzytkownika) => kanal(`${typ.kanal}・${nick(nazwaUzytkownika)}`, typ.emoji);

module.exports = { kanal, kategoria, rola, nick, ticket };
