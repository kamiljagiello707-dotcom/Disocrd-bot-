// 🐒 JungleExchange︲OCHRONA CZATU: Anty Link, Anty Reklama, handel na czacie i spam. Wiadomość znika, osoba dostaje upomnienie (samo się kasuje),
// a za kolejne wpadki bot sam daje przerwę (config.automod.penalties). Każda wpadka idzie na #logi-kar. Ekipy bot nie rusza.
// Co jest włączone i jakie strony wolno wrzucać, ustawia Panel Ownera → Ochrona Serwera (modules/ochrona.js).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const filtr = require('../services/filtr.js');
const ustawienia = require('../services/ustawienia.js');
const { KARY, oznacz } = require('../services/moderacja.js');
const { Strike } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const A = config.automod;
const TX = config.texts.automod;
const MIN = 60 * 1000;
// pilnujemy tylko kanałów, na których pisze każdy (na ticketach link do PayPala jest w porządku, a #legit-checki sprawdza lc.js)
const PILNOWANE = config.categories.flatMap((k) => k.channels).filter((c) => ['write', 'vipWrite'].includes(c.type) && c.key !== 'lc').map((c) => c.key);
const zalatwione = new Set(); // ID wiadomości, które skasował już Anty Scam (modules/antyscam.js jest przed tym modułem)
const pilnowany = (msg) => PILNOWANE.some((k) => ids.channelId(msg.guild.id, k) === msg.channelId);
// treść razem z przekazanymi dalej wiadomościami („Przekaż”)
const tresc = (msg) => [msg.content, ...[...(msg.messageSnapshots?.values?.() || [])].map((m) => m.content)].filter(Boolean).join('\n');

// zaproszenie na NASZ serwer jest w porządku
async function obceZaproszenie(guild, kody) {
  for (const kod of kody.slice(0, 3)) {
    if (kod === guild.vanityURLCode || guild.invites.cache.has(kod)) continue;
    const inv = await guild.client.fetchInvite(kod).catch(() => null);
    if (inv?.guild?.id !== guild.id) return true;
  }
  return kody.length > 3;
}
async function wpadka(guild, tekst) {
  const O = ustawienia.ochrona(guild.id);
  const kody = O.ads || O.links ? filtr.zaproszenia(tekst) : [];
  const obce = kody.length > 0 && (await obceZaproszenie(guild, kody));
  if (O.ads && (obce || filtr.zacheta(tekst))) return 'reklama';
  if (O.ads && filtr.everyone(tekst)) return 'everyone';
  if (O.links && filtr.linki(tekst, { allow: O.allow, guildId: guild.id }).some((l) => obce || !filtr.zaproszenia(l).length)) return 'link';
  return O.rynek && filtr.oferta(tekst) ? 'handel' : null;
}

// ───────────── SPAM ─────────────
// dużo wiadomości naraz, w kółko to samo albo wiele wzmianek (krótka pamięć – po restarcie liczy od nowa)
const ostatnie = new Map(); // „serwer:osoba” → [{ at, co, msg }]
function spam(msg) {
  const S = A.spam;
  const klucz = `${msg.guild.id}:${msg.author.id}`;
  const teraz = Date.now();
  const zal = [...(msg.attachments?.values() || [])].map((a) => `${a.name}:${a.size}`).join('|');
  const lista = [...(ostatnie.get(klucz) || []), { at: teraz, co: `${tresc(msg).trim().toLowerCase()}#${zal}`, msg }].filter((x) => teraz - x.at < Math.max(S.seconds, S.sameSeconds) * 1000);
  ostatnie.set(klucz, lista);
  const naraz = lista.filter((x) => teraz - x.at < S.seconds * 1000);
  const takie = lista.filter((x) => teraz - x.at < S.sameSeconds * 1000 && x.co === lista.at(-1).co);
  const wzmianki = (msg.mentions?.users?.size || 0) + (msg.mentions?.roles?.size || 0);
  const winne = naraz.length >= S.messages ? naraz : takie.length >= S.same ? takie : wzmianki >= S.mentions ? [lista.at(-1)] : null;
  if (winne) ostatnie.delete(klucz);
  return winne?.map((x) => x.msg);
}
// co jakiś czas zapominamy tych, co już nic nie piszą
async function tick() {
  if (zalatwione.size > 500) zalatwione.clear();
  for (const [k, l] of ostatnie) if (Date.now() - l.at(-1).at > MIN) ostatnie.delete(k);
}

// ───────────── KARA ─────────────
const usun = async (msg) => {
  zalatwione.add(msg.id);
  oznacz(msg.id); // zwykły log „Usunięta Wiadomość” byłby drugim o tym samym
  await msg.delete().catch(() => {});
};
async function ukarz(msg, co, wiadomosci = [msg]) {
  const { guild, author } = msg;
  await Promise.all(wiadomosci.map(usun));
  const punkty = A.points[co] || 1;
  await Strike.create({ guildId: guild.id, userId: author.id, kind: co, points: punkty, text: tresc(msg).slice(0, 500) });
  const od = new Date(Date.now() - A.memoryH * 60 * MIN);
  const suma = (await Strike.find({ guildId: guild.id, userId: author.id, createdAt: { $gte: od } }, { points: 1 }).lean()).reduce((n, s) => n + s.points, 0);
  const minut = Math.max(A.atOnce[co] || 0, ...A.penalties.filter((k) => suma >= k.at).map((k) => k.min));
  const member = msg.member || (await guild.members.fetch(author.id).catch(() => null));
  let kara = 'Upomnienie';
  if (minut && member) {
    const czas = ui.trwanie(minut * MIN);
    kara = !KARY.timeout.moze(member) ? 'Bot nie ma uprawnień' : await KARY.timeout.zrob(member, TX.names[co], minut * MIN).then(() => `Przerwa ${czas}`, () => 'Bot nie ma uprawnień');
  }
  const przerwa = kara.startsWith('Przerwa');
  const linie = [ui.quote(ui.fill(TX[co], { user: `<@${author.id}>` }), e('zakaz')), przerwa ? ui.row('Przerwa', ui.code(ui.trwanie(minut * MIN)), e('zegar')) : null];
  const upomnienie = await msg.channel.send(ui.info(linie.filter(Boolean), { title: 'Uwaga', color: ui.KOLORY.err, footer: 'Czat', mentions: { users: [author.id] } })).catch(() => null);
  if (upomnienie) setTimeout(() => upomnienie.delete().catch(() => {}), A.noticeSec * 1000).unref?.();
  await log(
    guild,
    'kary',
    TX.names[co],
    [
      ui.row('Osoba', kto(author), e('osoba')),
      ui.row('Kanał', `<#${msg.channelId}>`, e('hashtag')),
      ui.row('Treść', ui.code(ui.tnij(tresc(msg) || [...(msg.attachments?.values() || [])].map((a) => a.name).join(', ') || 'Sam załącznik', 900)), e('czat')),
      wiadomosci.length > 1 ? ui.row('Usunięte Wiadomości', ui.code(wiadomosci.length), e('kosz')) : null,
      ui.row('Kara', ui.code(kara), e('mlotek')),
    ],
    { user: author, color: ui.KOLORY.err },
  );
}

async function sprawdz(msg, nowa = true) {
  if (!msg.guild || !msg.author || msg.author.bot || zalatwione.has(msg.id) || !pilnowany(msg) || ids.isTeam(msg.member)) return null;
  const winne = nowa && ustawienia.ochrona(msg.guild.id).raid ? spam(msg) : null;
  if (winne) return ukarz(msg, 'spam', winne);
  const tekst = tresc(msg);
  const co = tekst && (await wpadka(msg.guild, tekst));
  return co ? ukarz(msg, co) : null;
}
// dopisany później link też znika
const messageUpdate = (stara, nowa) => (nowa.partial || stara.content === nowa.content ? null : sprawdz(nowa, false));

module.exports = { name: 'ochrona czatu', tick, events: { messageCreate: (msg) => sprawdz(msg), messageUpdate }, wpadka, ukarz, tresc, zalatwione };
