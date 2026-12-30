// 🐒 JungleExchange︲FILTR CZATU: sama treść wiadomości → co jest z nią nie tak. Bez Discorda i bazy, więc łatwo to sprawdzić.
// Rodzaje: 'reklama' (zaproszenie na inny serwer albo zachęta), 'everyone' (ping wszystkich), 'link' (strona spoza listy), 'handel' (kupno i sprzedaż na czacie).
const LINK = /https?:\/\/[^\s<>)\]]+|www\.[^\s<>)\]]+/gi;
// adres bez „https://”: „sklep.pl”, „strona.com/oferta”; końcówki, które są też zwykłymi słowami, łapiemy tylko z ukośnikiem
const GOLY = /(?<![\p{L}\p{N}@._/-])(?:[a-z0-9-]{2,}\.)+(?:(?:pl|com|net|org|eu|xyz|ru)(?![\p{L}\p{N}])|(?:gg|io|me|to|ly|cc|co|info|shop|store|online|site|link|top|app|dev)\/)[^\s<>)\]]*/giu;
// „discord.gg/kod”, „discord.com/invite/kod”, „dsc.gg/kod” i sprytne „.gg/kod”
const ZAPROSZENIE = /(?:discord(?:app)?\.com\/invite|discord\.(?:gg|io|me|li)|dsc\.gg|invite\.gg|(?<![\p{L}\p{N}])\.gg)\/([\w-]{2,64})/giu;
const ZACHETA = /(?<!\p{L})(?:wbij|wpad|wchod|zapra|dołącz|dolacz|reklam)\p{L}*\s(?:[^\n]{0,40}\s)?(?:mój|moj|mojego|moim|mojej|swój|swoj|swojego)\s(?:[^\n]{0,20}\s)?(?:serw|discord|dc|shop|sklep)\p{L}*/iu;
const OFERTA = /(?<!\p{L})(?:sprzedam|sprzedaje|sprzedaję|odsprzedam|kupię|kupie|skupuję|skupuje|wymienię|wymienie|wts|wtb|selling)(?!\p{L})/iu;
// sama „kupię to jutro” jest w porządku – oferta ma jeszcze cenę albo „pisz na priv”
const KONKRET = /\d+(?:[.,]\d+)?\s*(?:zł|zl|pln|eur|euro|usd|€|\$)(?!\p{L})|(?<!\p{L})(?:pw|dm|pv|priv\p{L}*|pryw\p{L}*|pisać|pisac|pisz|piszcie|tanio|okazja|cena|blik|psc|paysafecard|paypal)(?!\p{L})/iu;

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
const oferta = (tresc) => OFERTA.test(wyczysc(tresc)) && KONKRET.test(wyczysc(tresc));

// „https://Tenor.com/view, giphy.com” → ['tenor.com', 'giphy.com'] (to, co nie jest adresem, wypada)
const adresy = (tekst) => [...new Set(String(tekst || '').split(/[\s,;]+/).map(hostname).filter((h) => /^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(h)))];

module.exports = { zaproszenia, linki, everyone, zacheta, oferta, adresy };
