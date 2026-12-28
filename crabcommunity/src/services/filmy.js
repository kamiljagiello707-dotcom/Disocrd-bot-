// 🦀 CrabCommunity︲LINKI DO FILMÓW I PROFILI: sam tekst → sprawdzony adres z config.media.sites, a „1.5k” → 1500 (używa tego #panel·media i podanie na Media).
const config = require('../config.js');

const SITES = Object.entries(config.media.sites);
const NAZWY = SITES.map(([nazwa]) => nazwa);

// „tiktok.com/@nick?x=1” → { url, platform, yt: kod filmu z YouTube, film: czy to film, a nie sam profil } albo null (obca strona, strona główna, to nie link)
function link(tekst) {
  const txt = String(tekst || '').trim();
  let u;
  try {
    u = new URL(/^https?:\/\//i.test(txt) ? txt : `https://${txt}`);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase().replace(/^(?:www|m)\./, '');
  const platform = SITES.find(([, adresy]) => adresy.some((a) => host === a || host.endsWith(`.${a}`)))?.[0];
  if (!platform || u.username || u.port || u.pathname.length < 2) return null;
  // śledzące dopiski („?si=…”) wypadają, zostaje tylko to, co wskazuje film – ten sam film ma zawsze ten sam adres
  const yt = platform === 'YouTube' ? youtube(host, u) : null;
  const url = yt ? `https://youtu.be/${yt}` : `https://${host}${u.pathname.replace(/\/+$/, '')}`;
  if (url.length > 300 || /[\s<>()`*|\\]/.test(url)) return null;
  // jedna część adresu („/@nick”) to profil, chyba że to krótki link („vm.tiktok.com/abc”, „clips.twitch.tv/abc”)
  const krotki = SITES.every(([, adresy]) => !adresy.includes(host));
  return { url, platform, yt, film: platform === 'YouTube' ? Boolean(yt) : krotki || /^\/[^/]+\/./.test(u.pathname) };
}
function youtube(host, u) {
  const kod = host === 'youtu.be' ? u.pathname.slice(1) : u.searchParams.get('v') || /^\/(?:shorts|live|embed)\/([^/]+)/.exec(u.pathname)?.[1];
  return /^[\w-]{11}$/.test(kod || '') ? kod : null;
}
// miniaturka filmu z YouTube (inne strony jej nie udostępniają)
const miniaturka = (yt) => (yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : null);

// „1500”, „1.5k”, „10 tys”, „1 200” → liczba osób (null = tu nie ma liczby)
const obserwujacych = (txt) => {
  const m = /^\D*?(\d[\d\s]*)(?:[.,](\d+))?\s*(k|tys|mln|m)?(?:(?<=tys)\p{L}+)?(?![\p{L}\d])/iu.exec(String(txt || '').trim());
  if (!m) return null;
  const razy = { k: 1e3, tys: 1e3, m: 1e6, mln: 1e6 }[m[3]?.toLowerCase()];
  const calosc = m[1].replace(/\s/g, '');
  const n = razy ? Number(`${calosc}.${m[2] || 0}`) * razy : Number(m[2]?.length === 3 ? calosc + m[2] : calosc); // „1.200” to tysiąc dwieście
  return Number.isFinite(n) && n <= 1e9 ? Math.round(n) : null;
};

module.exports = { obserwujacych, link, miniaturka, NAZWY };
