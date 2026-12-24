// 🛡️ SecurityMm™︲MIDDLEMANI: limit (ile łącznie mogą naraz trzymać) widoczny w nicku „Nick [LIMIT 1000]” – ustawia go i pilnuje bot –
// dyżur (te osoby bot powiadamia o nowych transakcjach najpierw), zarobki z prowizji i ile z nich jest do oddania.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const { Middleman, Earning, Deal } = require('../db/models');
const { log, kto } = require('../logs.js');
const ustawienia = require('./ustawienia.js');

const M = config.middlemen;
const { e } = ui;
const wymuszone = new Map(); // `${guildId}:${userId}` → nick, który ma mieć middleman
const registry = () => require('../panels/registry.js');

const czysty = (nick) => String(nick || '').replace(/\s*\[[^\]]*\]\s*$/, '').trim() || 'Middleman';
const aktywny = (guildId, userId) => Middleman.findOne({ guildId, userId, active: true }).lean();
const lista = (guildId) => Middleman.find({ guildId, active: true }).sort({ limitGr: -1, createdAt: 1 }).lean();
const domyslnyLimit = (ranga) => Math.round((M.limits[ranga] || 0) * 100);

// ───────────── LIMIT ─────────────
// ile middleman teraz trzyma albo zaraz dostanie (transakcje, które przejął i których jeszcze nie zakończył)
async function trzyma(guildId, mmId) {
  const [w] = await Deal.aggregate([{ $match: { guildId, mmId, stage: { $in: Deal.AKTYWNE } } }, { $group: { _id: null, gr: { $sum: '$amountGr' }, ile: { $sum: 1 } } }]);
  return { gr: w?.gr || 0, ile: w?.ile || 0 };
}
// czemu ta osoba nie może wziąć transakcji → tekst albo null (administracja bez karty middlemana nie ma limitu)
async function odmowaLimitu(guild, member, d) {
  const s = await aktywny(guild.id, member.id);
  if (!s) return ids.isAdmin(member) ? null : config.texts.errors.noMm;
  const { gr } = await trzyma(guild.id, member.id);
  const wolne = s.limitGr - gr;
  if (d.amountGr <= wolne) return null;
  return d.amountGr > s.limitGr
    ? `Ta transakcja jest **ponad limit** <@${member.id}>: ${ui.code(ui.zl(s.limitGr))}.`
    : `<@${member.id}> ma jeszcze **wolne** ${ui.code(ui.zl(Math.max(0, wolne)))} __limitu__ - najpierw zakończ inne transakcje.`;
}

// ───────────── NICK ─────────────
// nick wg wzoru – max 32 znaki (Discord), w razie czego skracamy samą nazwę
function nickDla(s) {
  const limit = ui.calkowita(s.limitGr);
  const miejsce = Math.max(1, 32 - ui.fill(M.nickFormat, { limit, nick: '' }).length);
  return ui.fill(M.nickFormat, { limit, nick: s.baseNick.slice(0, miejsce).trim() }).trim();
}
// ustaw nick, jeśli się nie zgadza (bot nie zmieni nicku właściciela serwera ani osoby z wyższą rolą) → true = nick się zgadza
async function wymus(member, s) {
  if (!M.nickFormat) return true;
  if (!member || !s?.active) return false;
  const nick = nickDla(s);
  wymuszone.set(`${member.guild.id}:${member.id}`, nick);
  if (member.nickname === nick) return true;
  if (!member.manageable) {
    if (member.id !== member.guild.ownerId) console.error(`⚠️ Nie mogę zmienić nicku ${member.user.tag} – przesuń rolę bota wyżej niż rola tej osoby.`);
    return false;
  }
  return member.setNickname(nick, 'Limit middlemana').then(() => true, (err) => {
    console.error('⚠️ Nick middlemana:', err.message);
    return false;
  });
}
// ktoś zmienił nick middlemana (albo middleman sam) → wraca jak było; limit w nicku ma się zawsze zgadzać
async function guildMemberUpdate(stary, nowy) {
  const klucz = `${nowy.guild.id}:${nowy.id}`;
  if (!wymuszone.has(klucz)) return null;
  if (stary.nickname === nowy.nickname && !stary.partial) return null;
  const s = await aktywny(nowy.guild.id, nowy.id);
  if (!s) return wymuszone.delete(klucz);
  const nick = nickDla(s);
  const zmieniony = nowy.nickname;
  if (zmieniony === nick || !(await wymus(nowy, s))) return null;
  await nowy.send(ui.panel({ title: 'Zmiana Limitu', small: true, blocks: [ui.quote('Limit w nicku zmienia **tylko __administracja__**.', e('uwaga'))] })).catch(() => {});
  return log(nowy.guild, 'team', 'Przywrócony Nick', [ui.row('Middleman', kto(nowy.user), e('osoba')), zmieniony ? ui.row('Zmieniony Na', ui.code(zmieniony), e('olowek')) : null, ui.row('Przywrócony', ui.code(nick), e('zwrot'))], { user: nowy.user });
}

// ───────────── DYŻUR ─────────────
// doKiedy = koniec dyżuru (null = koniec teraz) → rola i data w bazie idą razem, więc po restarcie dalej się zgadza
async function dyzur(guild, member, doKiedy) {
  await Middleman.updateOne({ guildId: guild.id, userId: member.id }, { dutyUntil: doKiedy });
  const rola = ids.roleId(guild.id, 'duty');
  if (rola) {
    const ma = member.roles.cache.has(rola);
    if (doKiedy && !ma) await member.roles.add(rola, 'Dyżur').catch(() => {});
    if (!doKiedy && ma) await member.roles.remove(rola, 'Koniec dyżuru').catch(() => {});
  }
  registry().refreshSoon(guild, 'kadra', 1000);
}
async function skonczoneDyzury(guild) {
  for (const s of await Middleman.find({ guildId: guild.id, dutyUntil: { $ne: null, $lte: new Date() } }, { userId: 1 }).lean()) {
    const member = await guild.members.fetch(s.userId).catch(() => null);
    if (member) await dyzur(guild, member, null);
    else await Middleman.updateOne({ guildId: guild.id, userId: s.userId }, { dutyUntil: null });
  }
}

// ───────────── SKŁAD ─────────────
const odswiezPanele = (guild) => {
  for (const k of ['kadra', 'settlements', 'escrow', 'admin']) registry().refreshSoon(guild, k);
};
// nowa osoba (albo nowy limit) → karta w bazie i nick; rangę daje modules/team.js
async function zapisz(guild, member, limitGr, byId) {
  const jest = await Middleman.findOne({ guildId: guild.id, userId: member.id }).lean();
  const baseNick = jest?.active ? jest.baseNick : czysty(member.nickname || member.user.globalName || member.user.username).slice(0, 32);
  const s = await Middleman.findOneAndUpdate({ guildId: guild.id, userId: member.id }, { $set: { limitGr, active: true, addedBy: byId, baseNick } }, { upsert: true, new: true, runValidators: true }).lean();
  const nickOk = await wymus(member, s);
  odswiezPanele(guild);
  return { stary: jest?.active ? jest.limitGr : null, nickOk };
}
async function usun(guild, userId) {
  const s = await Middleman.findOneAndUpdate({ guildId: guild.id, userId, active: true }, { active: false, dutyUntil: null }, { new: true }).lean();
  if (!s) return null;
  wymuszone.delete(`${guild.id}:${userId}`);
  const member = await guild.members.fetch(userId).catch(() => null);
  if (member) {
    await dyzur(guild, member, null);
    const wlasny = [member.user.globalName, member.user.username].includes(s.baseNick) ? null : s.baseNick; // null = znowu nazwa z konta
    if (M.nickFormat && member.manageable) await member.setNickname(wlasny, 'Koniec współpracy').catch(() => {});
  }
  odswiezPanele(guild);
  return s;
}

// ───────────── ZAROBKI ─────────────
// ile % prowizji zostaje u tej osoby (właściciel i współwłaściciel zostawiają sobie wszystko)
async function udzial(guild, userId) {
  const member = await guild.members.fetch(userId).catch(() => null);
  return member && ids.isBoss(member) ? 100 : Number(ustawienia.wez(guild.id, 'sharePct'));
}
// prowizja ze zrealizowanej transakcji → wpis do rozliczeń (jedna transakcja = jeden wpis)
async function zapiszZarobek(guild, d) {
  if (!d.feeGr) return null;
  const serverGr = Math.round((d.feeGr * (100 - (await udzial(guild, d.mmId)))) / 100);
  return Earning.create({ guildId: guild.id, mmId: d.mmId, dealCode: d.code, feeGr: d.feeGr, serverGr, settled: serverGr === 0 }).catch((err) => (err.code === 11000 ? null : Promise.reject(err)));
}
// { feeGr: zebrane prowizje, mojeGr: zostaje, oddacGr: jeszcze do oddania, ile: z ilu transakcji jest dług }
async function saldo(guildId, mmId) {
  const [w] = await Earning.aggregate([
    { $match: { guildId, mmId } },
    { $group: { _id: null, feeGr: { $sum: '$feeGr' }, serverGr: { $sum: '$serverGr' }, oddacGr: { $sum: { $cond: ['$settled', 0, '$serverGr'] } }, ile: { $sum: { $cond: ['$settled', 0, 1] } } } },
  ]);
  return { feeGr: w?.feeGr || 0, mojeGr: (w?.feeGr || 0) - (w?.serverGr || 0), oddacGr: w?.oddacGr || 0, ile: w?.ile || 0 };
}
// wszyscy, którzy mają coś do oddania → [{ mmId, gr, ile }]
const dlugi = (guildId) => Earning.aggregate([{ $match: { guildId, settled: false } }, { $group: { _id: '$mmId', gr: { $sum: '$serverGr' }, ile: { $sum: 1 } } }, { $sort: { gr: -1 } }]).then((l) => l.map((x) => ({ mmId: x._id, gr: x.gr, ile: x.ile })));

// start: wszyscy middlemani dostają swój nick (i trafiają do pilnowania)
async function onReady(client) {
  for (const s of await Middleman.find({ active: true }).lean()) {
    const guild = client.guilds.cache.get(s.guildId);
    const member = guild && (await guild.members.fetch(s.userId).catch(() => null));
    if (member) await wymus(member, s);
  }
}

module.exports = { czysty, aktywny, lista, domyslnyLimit, trzyma, odmowaLimitu, nickDla, wymus, guildMemberUpdate, dyzur, skonczoneDyzury, zapisz, usun, udzial, zapiszZarobek, saldo, dlugi, onReady };
