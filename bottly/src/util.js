// Drobne narzędzia wspólne dla modułów.
const { MessageFlags } = require('discord.js');

/** Odpowiedź na interakcję niezależnie od tego, czy była już odroczona. */
async function odp(i, payload) {
  if (i.deferred || i.replied) {
    const { flags, ...reszta } = payload;
    return i.editReply({ ...reszta, flags: MessageFlags.IsComponentsV2 });
  }
  return i.reply(payload);
}

/** Podmiana wiadomości z komponentem (przycisk/menu w prywatnej odpowiedzi). */
async function podmien(i, payload) {
  const { flags, files, ...reszta } = payload;
  return i.update({ ...reszta, ...(files?.length ? { files } : {}), flags: MessageFlags.IsComponentsV2 });
}

/** „49,99 zł” → 4999 (grosze) albo null. */
function kwota(tekst) {
  const s = String(tekst || '').replace(/\s/g, '').replace(/(zł|zl|pln)$/i, '').replace(',', '.');
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(s)) return null;
  const g = Math.round(parseFloat(s) * 100);
  return g > 0 ? g : null;
}

const nazwa = (kto) => kto?.displayName || kto?.globalName || kto?.username || kto?.user?.username || 'ktoś';

/** Prosty cooldown w pamięci: zwraca 0 albo timestamp, kiedy można znowu. */
function cooldown(mapa, klucz, ms) {
  const teraz = Date.now();
  const kiedy = mapa.get(klucz) || 0;
  if (kiedy > teraz) return kiedy;
  mapa.set(klucz, teraz + ms);
  return 0;
}

module.exports = { odp, podmien, kwota, nazwa, cooldown };

/** Przesunięcie strefy (minuty) dla daty. */
function offsetStrefy(strefa, d = new Date()) {
  const lok = new Date(d.toLocaleString('en-US', { timeZone: strefa }));
  const utc = new Date(d.toLocaleString('en-US', { timeZone: 'UTC' }));
  return Math.round((lok - utc) / 60000);
}

/** Początek dnia (północ) w danej strefie, jako Date w UTC. */
function poczatekDnia(strefa, d = new Date(), dni = 0) {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: strefa, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const polnoc = new Date(`${ymd}T00:00:00Z`);
  const wynik = new Date(polnoc.getTime() - offsetStrefy(strefa, polnoc) * 60000);
  return new Date(wynik.getTime() + dni * 864e5);
}

const dzienTekst = (strefa, d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: strefa, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);

module.exports.offsetStrefy = offsetStrefy;
module.exports.poczatekDnia = poczatekDnia;
module.exports.dzienTekst = dzienTekst;
