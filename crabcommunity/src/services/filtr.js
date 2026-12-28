// 🦀 CrabCommunity︲FILTR CZATU: sama treść wiadomości → co jest z nią nie tak. Bez Discorda i bazy, więc łatwo to sprawdzić.
// Rodzaje: 'reklama' (zaproszenie na inny serwer albo zachęta), 'everyone' (ping wszystkich), 'link' (strona spoza listy), 'slowo' (słowo z listy zakazanych).
const LINK = /https?:\/\/[^\s<>)\]]+|www\.[^\s<>)\]]+/gi;
// adres bez „https://”: „sklep.pl”, „strona.com/oferta”; końcówki, które są też zwykłymi słowami, łapiemy tylko z ukośnikiem
const GOLY = /(?<![\p{L}\p{N}@._/-])(?:[a-z0-9-]{2,}\.)+(?:(?:pl|com|net|org|eu|xyz|ru)(?![\p{L}\p{N}])|(?:gg|io|me|to|ly|cc|co|info|shop|store|online|site|link|top|app|dev)\/)[^\s<>)\]]*/giu;
// „discord.gg/kod”, „discord.com/invite/kod”, „dsc.gg/kod” i sprytne „.gg/kod”
const ZAPROSZENIE = /(?:discord(?:app)?\.com\/invite|discord\.(?:gg|io|me|li)|dsc\.gg|invite\.gg|(?<![\p{L}\p{N}])\.gg)\/([\w-]{2,64})/giu;
const ZACHETA = /(?<!\p{L})(?:wbij|wpad|wchod|zapra|dołącz|dolacz|reklam)\p{L}*\s(?:[^\n]{0,40}\s)?(?:mój|moj|mojego|moim|mojej|swój|swoj|swojego)\s(?:[^\n]{0,20}\s)?(?:serw|discord|dc|kana|shop|sklep)\p{L}*/iu;

// „d​iscord . gg / kod”, „discord(kropka)gg/kod”, dziwne litery → zwykły zapis
const wyczysc = (tresc) =>
  String(tresc || '')
    .normalize('NFKC')
    .replace(/[\u00ad\u034f\u200b-\u200f\u2060-\u2064\ufeff]/g, '')
    .replace(/\s*[([{]\s*(?:dot|kropka|\.)\s*[)\]}]\s*/gi, '.')
    .replace(/(discord(?:app)?|dsc)\s*[.,]\s*(gg|com|io|me|li)/gi, '$1.$2')
    .replace(/((?:^|[\s.])gg|\.com|invite)\s*\/\s*(?=\S)/gi, '$1/');

const hostname = (link) => link.replace(/^https?:\/\//i, '').split(/[/?#:]/)[0].toLowerCase().replace(/^www\./, '');
const naLiscie = (host, lista) => lista.some((d) => host === d || host.endsWith(`.${d}`));

const zaproszenia = (tresc) => [...new Set([...wyczysc(tresc).matchAll(ZAPROSZENIE)].map((m) => m[1]))];
// adresy spoza listy dozwolonych; link do wiadomości na tym samym serwerze jest w porządku
function linki(tresc, { allow = [], guildId = '' } = {}) {
  const t = wyczysc(tresc);
  return [...(t.match(LINK) || []), ...(t.match(GOLY) || [])].filter((l) => {
    const host = hostname(l);
    if (/^(?:\w+\.)?discord(?:app)?\.com$/.test(host) && guildId && l.includes(`/channels/${guildId}/`)) return false;
    return !naLiscie(host, allow);
  });
}
const everyone = (tresc) => /@(?:everyone|here)\b/.test(tresc);
const zacheta = (tresc) => ZACHETA.test(wyczysc(tresc));

// zakazane słowa z listy właściciela: całe słowo, bez względu na wielkość liter, polskie znaki i „s.p.a.c.j.e”; „słowo*” łapie też odmiany
const LITERY = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z', 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', '@': 'a', $: 's' };
const prosto = (tekst) => wyczysc(tekst).toLowerCase().replace(/[ąćęłńóśźż01345@$]/g, (z) => LITERY[z]);
const slowa = (tekst) => [...new Set(String(tekst || '').split(/[\n,;]+/).map((x) => x.replace(/\s+/g, ' ').trim().toLowerCase()).filter((x) => x.replace(/\W/g, '').length > 1 || /[ąćęłńóśźż]/.test(x)))];
function zakazane(tresc, lista = []) {
  if (!lista.length) return null;
  const t = prosto(tresc);
  const sklejony = t.replace(/(?<=(?:^|[^\p{L}])\p{L})[\s._*-]+(?=\p{L}(?:[^\p{L}]|$))/gu, ''); // „b r z y d k o” → „brzydko”
  return lista.find((w) => {
    const odmiany = w.endsWith('*');
    const wzor = prosto(odmiany ? w.slice(0, -1) : w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${wzor}${odmiany ? '' : '(?![\\p{L}\\p{N}])'}`, 'u');
    return wzor && (re.test(t) || re.test(sklejony));
  }) || null;
}

// „https://Tenor.com/view, giphy.com” → ['tenor.com', 'giphy.com'] (to, co nie jest adresem, wypada)
const adresy = (tekst) => [...new Set(String(tekst || '').split(/[\s,;]+/).map(hostname).filter((h) => /^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(h)))];

module.exports = { zaproszenia, linki, everyone, zacheta, zakazane, slowa, adresy };
