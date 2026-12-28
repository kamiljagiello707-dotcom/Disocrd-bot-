// 🦀 CrabCommunity︲URODZINY (#urodziny): każda osoba zapisuje swój dzień, a bot rano sam składa życzenia, daje muszelki i rangę na cały dzień.
// Prezent jest raz w roku, a datę można zmienić co config.birthdays.changeDays dni, więc nikt nie ma urodzin co tydzień.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const data = require('../services/data.js');
const muszelki = require('../services/muszelki.js');
const { Profile } = require('../db/models');

const { e } = ui;
const B = config.birthdays;
const TX = config.texts.birthdays;
const DZIEN = 24 * 60 * 60 * 1000;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const dzienTxt = (mmdd) => `${mmdd.slice(3)}.${mmdd.slice(0, 2)}`;
const ROLA = 'birthday';

async function najblizsze(guild, ile = 5) {
  const dzis = ui.dzien();
  const lista = await Profile.find({ guildId: guild.id, birthday: { $ne: '' } }, { userId: 1, birthday: 1 }).lean();
  return lista
    .filter((p) => p.birthday && guild.members.cache.has(p.userId))
    .map((p) => ({ ...p, kiedy: data.najblizszy(p.birthday, dzis) }))
    .sort((a, b) => a.kiedy.localeCompare(b.kiedy))
    .slice(0, ile);
}
registry.register('birthdays', async (guild) => {
  const lista = await najblizsze(guild);
  return ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka({ ...TX, body: ui.fill(TX.body, { shells: muszelki.tekst(B.shells) }) }, 'tort', lista.length ? lista.map((p) => ui.li(`<@${p.userId}> - ${ui.code(p.kiedy === ui.dzien() ? 'Dziś!' : dzienTxt(p.birthday))}`, e('kalendarz'))).join('\n') : null)],
    rows: [ui.buttons(ui.button('ur:data', TX.button, e('kalendarz')))],
    banner: 'birthdays',
  });
});

const okienko = (p) => ui.modal('ur:dataM', TX.title, [{ id: 'dzien', label: 'Kiedy Masz Urodziny?', description: 'Puste pole usuwa datę', placeholder: 'np. 24.12', value: p?.birthday ? dzienTxt(p.birthday) : '', required: false, max: 6 }]);
async function zapisz(i) {
  const wpis = ui.wartosc(i, 'dzien');
  const kto = { guildId: i.guildId, userId: i.user.id };
  const p = await Profile.findOne(kto).lean();
  if (!wpis) {
    if (p?.birthday) await Profile.updateOne(kto, { birthday: '' }); // data zmiany zostaje, żeby nie dało się obejść przerwy
    registry.refreshSoon(i.guild, 'birthdays', 1000);
    return ODP(TX.removed, 'info');
  }
  const mmdd = data.dzienRoku(wpis);
  if (!mmdd) return ODP(TX.bad, 'err');
  const znowu = p?.birthdaySetAt ? new Date(p.birthdaySetAt.getTime() + B.changeDays * DZIEN) : null;
  if (p?.birthday !== mmdd && znowu > new Date()) return ODP(ui.fill(TX.wait, { when: ui.ts(znowu) }), 'err');
  if (p?.birthday !== mmdd) await Profile.updateOne(kto, { birthday: mmdd, birthdaySetAt: new Date() }, { upsert: true });
  registry.refreshSoon(i.guild, 'birthdays', 1000);
  const [r, m, d] = data.najblizszy(mmdd).split('-').map(Number);
  return ODP(ui.fill(TX.saved, { when: ui.ts(data.naMoment(r, m, d, B.hour), 'D') }));
}

// ───────────── ŻYCZENIA ─────────────
async function zyczenia(guild) {
  const dzis = ui.dzien();
  const rok = Number(dzis.slice(0, 4));
  if (data.godzina() < B.hour) return;
  const dni = [dzis.slice(5)];
  if (dni[0] === '02-28' && data.najblizszy('02-29', dzis) === dzis) dni.push('02-29'); // 29 lutego w zwykłym roku
  for (const p of await Profile.find({ guildId: guild.id, birthday: { $in: dni }, birthdayYear: { $ne: rok } }).lean()) {
    const member = await guild.members.fetch(p.userId).catch(() => null);
    if (!member || ids.maRole(member, ['blacklisted', 'scammer'])) continue;
    if (!(await Profile.updateOne({ _id: p._id, birthdayYear: { $ne: rok } }, { birthdayYear: rok, birthdayDay: dzis })).modifiedCount) continue;
    const rola = ids.roleId(guild.id, ROLA);
    if (rola) await member.roles.add(rola, 'Urodziny').catch((err) => console.error('⚠️ Rola urodzinowa:', err.message));
    await muszelki.dodaj(guild.id, p.userId, B.shells);
    const id = ids.channelId(guild.id, 'birthdays');
    const ch = id && (await guild.channels.fetch(id).catch(() => null));
    if (!ch) continue;
    await ch.send(
      ui.panel({
        title: 'Sto Lat',
        blocks: [{ text: [ui.quote(ui.fill(TX.wish, { user: `<@${p.userId}>` }), e('konfetti')), '', ui.row('Prezent', muszelki.txt(B.shells), e('prezent'))].join('\n'), thumbnail: member.user.displayAvatarURL({ size: 256 }) }],
        top: `<@${p.userId}>`,
        mentions: { users: [p.userId] },
      }),
    ).then((m) => m.react('🎂')).catch((err) => console.error('⚠️ Życzenia:', err.message));
    sticky.poWiadomosci(ch, 'birthdays', 1500);
  }
}
// następnego dnia ranga „Ma Urodziny” znika
async function poUrodzinach(guild) {
  const dzis = ui.dzien();
  const rola = ids.roleId(guild.id, ROLA);
  for (const p of await Profile.find({ guildId: guild.id, birthdayDay: { $nin: ['', null, dzis] } }).limit(20).lean()) {
    const member = await guild.members.fetch(p.userId).catch(() => null);
    if (rola && member?.roles.cache.has(rola)) await member.roles.remove(rola, 'Po urodzinach').catch(() => {});
    await Profile.updateOne({ _id: p._id }, { birthdayDay: '' });
  }
}

let ostatniDzien = '';
async function tick(guild) {
  await poUrodzinach(guild);
  await zyczenia(guild);
  if (ostatniDzien !== ui.dzien()) {
    ostatniDzien = ui.dzien();
    await registry.refresh(guild, 'birthdays'); // nowy dzień = inna lista najbliższych
  }
}
async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (akcja === 'data') return i.showModal(okienko(await Profile.findOne({ guildId: i.guildId, userId: i.user.id }, { birthday: 1 }).lean()));
  if (akcja !== 'dataM') return null;
  await i.deferReply({ flags: ui.EPH });
  return i.editReply(ui.forReply(await zapisz(i)));
}

module.exports = { name: 'urodziny', prefix: 'ur', handle, tick };
