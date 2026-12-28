// 🍊 OrangeStore︲ZAPROSZENIA: bot widzi, kto kogo zaprosił (porównuje liczniki zaproszeń) i wysyła kartę na #zaproszenia.
// Nowe konta i osoby, które wyszły, się nie liczą. #topka-zaproszeń odświeża się na żywo.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const registry = require('../panels/registry.js');
const { InviteJoin, InviteBonus } = require('../db/models');
const { wyrzucony } = require('./antyraid.js');
const { sekcja } = require('./rules.js');
const malarz = require('../services/malarz.js');
const { log, kto } = require('../logs.js');

const { e } = ui;
const I = config.invites;
const LOGI = config.serverLogs.members;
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

// licznik jednej osoby: prawdziwe (konto nie jest nowe i dalej tu jest) + bonus z /zaproszenia bonus
async function liczba(guildId, userId) {
  const [prawdziwe, b] = await Promise.all([InviteJoin.countDocuments({ guildId, inviterId: userId, fake: false, left: false }), InviteBonus.findOne({ guildId, userId }).lean()]);
  return Math.max(0, prawdziwe + (b?.bonus || 0));
}
// ranking: [{ _id, n }] – najwięcej na górze (limit 0 = wszyscy)
async function ranking(guildId, limit = I.top) {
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
registry.register('inviteTop', async (guild) => {
  const tx = config.texts.inviteTop;
  const linie = (await ranking(guild.id)).map((r, n) => ui.linia(n < 3 ? e(`nr${n + 1}`) : ui.code(`${n + 1}.`), `<@${r._id}> - ${ui.code(zapro(r.n))}`));
  return ui.panel({ title: tx.title, blocks: [ui.zaczepka(tx, 'topka', ...linie)], rows: [ui.buttons(ui.button('iv:moje', tx.button, e('zaproszenie')))], banner: 'inviteTop', footer: tx.title });
});

// prywatnie: ile zaproszeń i które miejsce (cudze: /zaproszenia sprawdz osoba)
async function widokMoje(guild, user, tytul = 'Twoje Zaproszenia') {
  const [ile, lista] = await Promise.all([liczba(guild.id, user.id), ranking(guild.id, 0)]);
  const nr = lista.findIndex((r) => r._id === user.id) + 1;
  const linie = [ui.row('Zaproszenia', ui.code(ile), e('zaproszenie')), nr ? ui.row('Miejsce W Topce', ui.code(`${nr}.`), e('topka')) : null];
  const kim = malarz.wizytowka((await guild.members.fetch(user.id).catch(() => null)) || user);
  const grafika = ui.obrazek(await malarz.osoba({ ...kim, kafle: [{ ikona: 'zaproszenie', wartosc: String(ile), opis: 'Zaproszenia' }, ...(nr ? [{ ikona: 'topka', wartosc: `#${nr}`, opis: 'Topka' }] : [])] }), 'zaproszenia', `${kim.nick}: ${zapro(ile)}${nr ? `, miejsce w topce ${nr}` : ''}`);
  if (grafika) return ui.panel({ title: tytul, blocks: [{ image: grafika }], ephemeral: true });
  return ui.panel({ title: tytul, blocks: [{ text: linie.filter(Boolean).join('\n'), thumbnail: user.displayAvatarURL({ size: 256 }) }], ephemeral: true });
}
async function handle(i) {
  if (i.customId !== 'iv:moje') return null;
  await i.deferReply({ flags: ui.EPH });
  return i.editReply(ui.forReply(await widokMoje(i.guild, i.user)));
}

// ręczna korekta (/zaproszenia bonus) – tylko administracja
async function bonus(guild, user, ile, byId) {
  await InviteBonus.updateOne({ guildId: guild.id, userId: user.id }, { $inc: { bonus: ile } }, { upsert: true });
  registry.refreshSoon(guild, 'inviteTop');
  const razem = await liczba(guild.id, user.id);
  await log(guild, 'wejscia', 'Zmiana Zaproszeń', [ui.row('Osoba', kto(user), e('osoba')), ui.row('Zmiana', ui.code(ile > 0 ? `+${ile}` : ile), e('zmiana')), ui.row('Razem', ui.code(zapro(razem)), e('zaproszenie')), ui.row('Zmienia', `<@${byId}>`, e('korona'))], { user });
  return razem;
}

// ───────────── KARTA NA #ZAPROSZENIA ─────────────
function karta(guild, member, { inviterId, razem, fake }) {
  const tekst = !inviterId ? TX.unknown : fake ? TX.fake : TX.known;
  return ui.panel({
    title: TX.title,
    blocks: [
      { text: [ui.li(ui.fill(tekst, { user: `<@${member.id}>`, inviter: `<@${inviterId}>`, n: ui.code(zapro(razem)) }), e('osoba')), '\u200b'].join('\n'), thumbnail: member.user.displayAvatarURL({ size: 256 }) },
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
  if (member.user.bot || wyrzucony(member.id)) return null;
  const poprzednie = kolejka.get(member.guild.id) || Promise.resolve();
  const teraz = poprzednie.catch(() => {}).then(() => noweWejscie(member));
  kolejka.set(member.guild.id, teraz);
  return teraz;
}
async function noweWejscie(member) {
  const { guild } = member;
  const stare = cache.get(guild.id) || new Map();
  const swieze = await wczytajZaproszenia(guild);
  const nowe = swieze || new Map();
  // użyte zaproszenie = to, którego licznik urósł; jednorazowe znika od razu po użyciu, więc szukamy też tego, którego już nie ma
  const uzyte = [...nowe].find(([c, v]) => v.uses > (stare.get(c)?.uses || 0)) || (swieze && [...stare].find(([c, v]) => !nowe.has(c) && v.maxUses && v.uses + 1 >= v.maxUses));
  // dwie osoby naraz na jednym zaproszeniu: licznik skoczył o 2 → drugą osobę też mu zapisujemy
  if (uzyte && nowe.has(uzyte[0]) && uzyte[1].uses - (stare.get(uzyte[0])?.uses || 0) > 1 && stare.has(uzyte[0])) nowe.get(uzyte[0]).uses = stare.get(uzyte[0]).uses + 1;
  const code = uzyte?.[0] || '';
  const inviterId = uzyte && uzyte[1].inviterId !== member.id ? uzyte[1].inviterId : null;
  const fake = Date.now() - member.user.createdTimestamp < I.fakeDays * DZIEN;
  const byl = await InviteJoin.findOne({ guildId: guild.id, userId: member.id }).lean();
  await InviteJoin.updateOne({ guildId: guild.id, userId: member.id }, { inviterId, code, fake, left: false, joinedAt: new Date() }, { upsert: true });
  registry.refreshSoon(guild, 'inviteTop');
  const razem = inviterId ? await liczba(guild.id, inviterId) : 0;
  const id = ids.channelId(guild.id, 'invites');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (ch) await ch.send(karta(guild, member, { inviterId, razem, fake })).catch((err) => console.error('⚠️ Karta zaproszenia:', err.message));
  if (!LOGI) return;
  await log(
    guild,
    'wejscia',
    'Wejście Na Serwer',
    [
      ui.row('Osoba', kto(member.user), e('osoba')),
      ui.row('Kto Zaprasza', inviterId ? `<@${inviterId}> ${ui.code(zapro(razem))}` : ui.code(code ? 'Link serwera' : 'Nieznane'), e('zaproszenie')),
      code ? ui.row('Kod', ui.code(code), e('link')) : null,
      ui.row('Konto Od', `${ui.ts(member.user.createdTimestamp / 1000, 'D')} ${ui.code(ui.odm(Math.floor((Date.now() - member.user.createdTimestamp) / DZIEN), 'dzień', 'dni', 'dni'))}`, e('kalendarz')),
      fake ? ui.row('Nie Liczy Się', ui.code(`konto młodsze niż ${ui.odm(I.fakeDays, 'dzień', 'dni', 'dni')}`), e('uwaga')) : null,
      byl ? ui.row('Powrót Na Serwer', ui.code('Tak'), e('odswiez')) : null,
      ui.row('Osoby Na Serwerze', ui.code(guild.memberCount), e('osoby')),
    ],
    { user: member.user, color: ui.KOLORY.ok },
  );
}
async function guildMemberRemove(member) {
  if (member.user?.bot) return;
  const z = await InviteJoin.findOneAndUpdate({ guildId: member.guild.id, userId: member.id }, { left: true, leftAt: new Date() }, { upsert: !wyrzucony(member.id), returnDocument: 'after' }).lean();
  if (z?.inviterId) registry.refreshSoon(member.guild, 'inviteTop');
  if (!LOGI || wyrzucony(member.id)) return;
  const role = member.roles?.cache?.filter((r) => r.id !== member.guild.id);
  await log(
    member.guild,
    'wejscia',
    'Wyjście Z Serwera',
    [
      ui.row('Osoba', kto(member.user), e('osoba')),
      member.joinedTimestamp ? ui.row('Na Serwerze Od', ui.ts(member.joinedTimestamp / 1000), e('kalendarz')) : null,
      z?.inviterId ? ui.row('Kto Zaprosił', `<@${z.inviterId}>`, e('zaproszenie')) : null,
      role?.size ? ui.row('Role', role.map((r) => ui.code(r.name)).join(' '), e('medal')) : null,
      ui.row('Osoby Na Serwerze', ui.code(member.guild.memberCount), e('osoby')),
    ],
    { user: member.user, color: ui.KOLORY.err },
  );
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
async function onReady(client) {
  for (const gid of state.guildIds()) {
    const g = client.guilds.cache.get(gid);
    if (g) await wczytajZaproszenia(g);
  }
}

module.exports = { name: 'zaproszenia', prefix: 'iv', handle, onReady, events: { guildMemberAdd, guildMemberRemove, inviteCreate, inviteDelete }, widokMoje, bonus };
