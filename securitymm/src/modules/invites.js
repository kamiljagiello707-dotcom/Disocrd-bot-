// 🛡️ SecurityMm™︲ZAPROSZENIA: bot widzi, kto kogo zaprosił (porównuje liczniki zaproszeń) i wysyła kartę na #zaproszenia
// (układ 1:1 jak na zdjęciu wzoru). Nowe konta i osoby, które wyszły, się nie liczą. #topka-zaproszeń odświeża się na żywo.
// Wejście przez link z ticketa (druga strona transakcji) od razu trafia do tej transakcji – modules/deals.js.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const registry = require('../panels/registry.js');
const { InviteJoin, InviteBonus } = require('../db/models');
const { sekcja } = require('./rules.js');
const { log, kto } = require('../logs.js');

const { e } = ui;
const I = config.invites;
const TX = config.texts.invites;
const DZIEN = 24 * 60 * 60 * 1000;
const cache = new Map(); // guildId → Map(code → { uses, inviterId, maxUses })
const zapro = (n) => ui.odm(n, 'zaproszenie', 'zaproszenia', 'zaproszeń');

// zaproszenia zrobione przez boty nie liczą się nikomu
const osoba = (u) => (u && !u.bot ? u.id : null);
async function wczytajZaproszenia(guild) {
  const lista = await guild.invites.fetch().catch(() => null);
  if (!lista) return null;
  const m = new Map(lista.map((inv) => [inv.code, { uses: inv.uses || 0, inviterId: osoba(inv.inviter), maxUses: inv.maxUses || 0 }]));
  if (guild.vanityURLCode) {
    const v = await guild.fetchVanityData().catch(() => null);
    if (v) m.set(guild.vanityURLCode, { uses: v.uses || 0, inviterId: null, maxUses: 0 });
  }
  cache.set(guild.id, m);
  return m;
}

// licznik jednej osoby: prawdziwe (konto nie jest nowe i dalej tu jest) + korekta z /zaproszenia bonus
async function liczba(guildId, userId) {
  const [prawdziwe, b] = await Promise.all([InviteJoin.countDocuments({ guildId, inviterId: userId, fake: false, left: false }), InviteBonus.findOne({ guildId, userId }).lean()]);
  return Math.max(0, prawdziwe + (b?.bonus || 0));
}
// ranking: [{ _id, n }] – najwięcej na górze (limit 0 = wszyscy)
async function ranking(guildId, limit = I.top || 10) {
  const [joins, bonusy] = await Promise.all([
    InviteJoin.aggregate([{ $match: { guildId, inviterId: { $ne: null }, fake: false, left: false } }, { $group: { _id: '$inviterId', n: { $sum: 1 } } }]),
    InviteBonus.find({ guildId, bonus: { $ne: 0 } }).lean(),
  ]);
  const m = new Map(joins.map((x) => [x._id, x.n]));
  for (const b of bonusy) m.set(b.userId, (m.get(b.userId) || 0) + b.bonus);
  const lista = [...m].map(([_id, n]) => ({ _id, n })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n || a._id.localeCompare(b._id));
  return limit ? lista.slice(0, limit) : lista;
}

// ───────────── TOPKA ─────────────
const NR = ['nr1', 'nr2', 'nr3', 'nr4', 'nr5'];
registry.register('inviteTop', async (guild) => {
  const tx = config.texts.inviteTop;
  const linie = (await ranking(guild.id)).map((r, n) => `> ${NR[n] ? ui.S(e(NR[n])) : `${ui.code(n + 1)} `}<@${r._id}> - ${ui.code(zapro(r.n))}`);
  return ui.panel({ title: tx.title, blocks: [ui.zaczepka(tx, 'topka', ...linie)], rows: [ui.buttons(ui.button('iv:moje', tx.button, e('koperta')))], banner: 'inviteTop' });
});

// prywatnie: ile zaproszeń i które miejsce
async function widokMoje(guild, user, tytul = 'Twoje Zaproszenia') {
  const [razem, lista] = await Promise.all([liczba(guild.id, user.id), ranking(guild.id, 0)]);
  const nr = lista.findIndex((r) => r._id === user.id) + 1;
  return ui.panel({
    title: tytul,
    blocks: [{ text: [ui.row('Zaproszenia', ui.code(razem), e('koperta')), nr ? ui.row('Miejsce W Topce', ui.code(nr), e('topka')) : null].filter(Boolean).join('\n'), thumbnail: user.displayAvatarURL({ size: 256 }) }],
    ephemeral: true,
  });
}
async function handle(i) {
  return i.customId === 'iv:moje' ? i.reply(await widokMoje(i.guild, i.user)) : null;
}

// ręczna korekta (/zaproszenia bonus) – tylko administracja
async function bonus(guild, user, ile, byId) {
  await InviteBonus.updateOne({ guildId: guild.id, userId: user.id }, { $inc: { bonus: ile } }, { upsert: true });
  registry.refreshSoon(guild, 'inviteTop');
  const razem = await liczba(guild.id, user.id);
  await log(guild, 'zaproszenia', 'Zmiana Zaproszeń', [ui.row('Osoba', kto(user), e('osoba')), ui.row('Zmiana', ui.code(ile > 0 ? `+${ile}` : ile), e(ile > 0 ? 'plus' : 'minus')), ui.row('Razem', ui.code(zapro(razem)), e('koperta')), ui.row('Zmienia', `<@${byId}>`, e('korona'))], { user });
  return razem;
}

// ───────────── KARTA NA #ZAPROSZENIA ─────────────
const ODSTEP = '\n\u200b'; // pusta linia pod cytatem
function karta(guild, member, { inviterId, razem, fake }) {
  const user = `<@${member.id}>`;
  const zdanie = inviterId ? ui.fill(fake ? TX.fake : TX.known, { user, inviter: `<@${inviterId}>`, n: ui.code(razem) }) : ui.fill(TX.unknown, { user });
  return ui.panel({
    title: TX.title,
    blocks: [
      { text: `${ui.linia(e('osoba'), zdanie)}${ODSTEP}`, thumbnail: member.user.displayAvatarURL({ size: 256 }) },
      `-# ${ui.S(e('serce'))}${TX.hope}`,
      ...sekcja(guild.id),
    ],
    banner: 'invites',
    mentions: { users: [...new Set([member.id, inviterId].filter(Boolean))] },
  });
}

// ───────────── ZDARZENIA ─────────────
const kolejka = new Map(); // guildId → Promise (kilka osób naraz: każda porównuje licznik po poprzedniej)
function guildMemberAdd(member) {
  if (member.user.bot) return null;
  const teraz = (kolejka.get(member.guild.id) || Promise.resolve()).catch(() => {}).then(() => noweWejscie(member));
  kolejka.set(member.guild.id, teraz);
  return teraz;
}
// użyte zaproszenie = to, którego licznik urósł; jednorazowe znika od razu po użyciu, więc szukamy też tego, którego już nie ma
async function uzyte(guild) {
  const stare = cache.get(guild.id) || new Map();
  const nowe = await wczytajZaproszenia(guild);
  if (!nowe) return null;
  const wzrost = ([c, v]) => v.uses > (stare.get(c)?.uses || 0);
  const z = [...nowe].find(wzrost) || [...stare].find(([c, v]) => !nowe.has(c) && v.maxUses && v.uses + 1 >= v.maxUses);
  if (!z) return null;
  const [code, dane] = z;
  // dwie osoby naraz na jednym zaproszeniu: licznik skoczył o 2 → drugą osobę też mu zapisujemy
  if (nowe.has(code) && stare.has(code) && dane.uses - stare.get(code).uses > 1) nowe.get(code).uses = stare.get(code).uses + 1;
  return { code, inviterId: dane.inviterId };
}
async function noweWejscie(member) {
  const { guild } = member;
  const z = await uzyte(guild);
  const code = z?.code || '';
  // link z ticketa: bot od razu dodaje osobę do transakcji, a zaproszenie liczy się osobie, która ją otworzyła
  const transakcja = await require('./deals.js').poLinku(member, code).catch((err) => console.error('⚠️ Druga strona z linku:', err.message));
  const zaprasza = transakcja?.authorId || z?.inviterId || null;
  const inviterId = zaprasza !== member.id ? zaprasza : null;
  const fake = Date.now() - member.user.createdTimestamp < I.fakeDays * DZIEN;
  const byl = await InviteJoin.findOneAndUpdate({ guildId: guild.id, userId: member.id }, { inviterId, code, fake, left: false }, { upsert: true }).lean();
  if (byl) await InviteJoin.updateOne({ guildId: guild.id, userId: member.id }, { rejoin: true });
  const razem = inviterId ? await liczba(guild.id, inviterId) : 0;
  registry.refreshSoon(guild, 'inviteTop');
  const id = ids.channelId(guild.id, 'invites');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (ch) await ch.send(karta(guild, member, { inviterId, razem, fake })).catch((err) => console.error('⚠️ Karta zaproszenia:', err.message));
  await log(guild, 'zaproszenia', 'Wejście Na Serwer', [
    ui.row('Osoba', kto(member.user), e('osoba')),
    ui.row('Zaprasza', inviterId ? `<@${inviterId}> ${ui.code(zapro(razem))}` : ui.code(code ? 'Link serwera' : 'Nieznane'), e('koperta')),
    code ? ui.row('Kod', ui.code(code), e('link')) : null,
    transakcja ? ui.row('Transakcja', ui.code(transakcja.code), e('umowa')) : null,
    ui.row('Konto Założone', ui.ts(member.user.createdTimestamp / 1000, 'D'), e('kalendarz')),
    fake ? ui.row('Nie Liczy Się', ui.code(`konto młodsze niż ${ui.odm(I.fakeDays, 'dzień', 'dni', 'dni')}`), e('uwaga')) : null,
    byl ? ui.row('Powrót', ui.code('ta osoba była już na serwerze'), e('odswiez')) : null,
  ], { user: member.user });
}
async function guildMemberRemove(member) {
  if (member.user?.bot) return;
  const z = await InviteJoin.findOneAndUpdate({ guildId: member.guild.id, userId: member.id }, { left: true }, { new: true }).lean();
  if (z?.inviterId) registry.refreshSoon(member.guild, 'inviteTop');
  await log(member.guild, 'zaproszenia', 'Wyjście Z Serwera', [ui.row('Osoba', kto(member.user), e('osoba')), z?.inviterId ? ui.row('Zaprasza', `<@${z.inviterId}>`, e('koperta')) : null], { user: member.user });
}
async function inviteCreate(inv) {
  if (!inv.guild) return;
  const m = cache.get(inv.guild.id) || new Map();
  m.set(inv.code, { uses: inv.uses || 0, inviterId: osoba(inv.inviter), maxUses: inv.maxUses || 0 });
  cache.set(inv.guild.id, m);
}
async function inviteDelete(inv) {
  // nie usuwamy od razu – jednorazowe zaproszenie znika ZARAZ po użyciu i musimy je jeszcze rozpoznać w guildMemberAdd
  setTimeout(() => cache.get(inv.guild?.id)?.delete(inv.code), 10000).unref?.();
}
// bot sam kasuje link (druga strona wskazana ręcznie) → nikt już przez niego nie wejdzie
const zapomnij = (guildId, code) => cache.get(guildId)?.delete(code);
async function onReady(client) {
  for (const gid of state.guildIds()) {
    const g = client.guilds.cache.get(gid);
    if (g) await wczytajZaproszenia(g);
  }
}

module.exports = { name: 'zaproszenia', prefix: 'iv', handle, onReady, events: { guildMemberAdd, guildMemberRemove, inviteCreate, inviteDelete }, widokMoje, bonus, karta, zapomnij };
