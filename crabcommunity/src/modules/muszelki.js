// 🦀 CrabCommunity︲MUSZELKI (#muszelki): waluta serwera – nagroda dnia, połów, rzut monetą, prezenty, sklepik i skrzynie na czacie.
// Stan konta, przerwy i zakupy na czas siedzą w MongoDB; po terminie bot sam zdejmuje rolę (także po restarcie).
const { randomInt } = require('crypto');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const registry = require('../panels/registry.js');
const bank = require('../services/muszelki.js');
const { Profile, TempRole, Chest } = require('../db/models');

const { e } = ui;
const M = config.shells;
const TX = config.texts.shells;
const MIN = 60 * 1000;
const DZIEN = 24 * 60 * MIN;
const ODP = (tresc, rodzaj = 'ok', rows = []) => ui.notice(tresc, rodzaj, null, rows);
const brakuje = async (guildId, userId, n) => ODP(ui.fill(TX.poor, { n: bank.txt(n - (await bank.stan(guildId, userId))) }), 'err');
const profil = (i) => Profile.findOne({ guildId: i.guildId, userId: i.user.id }).lean();
// pierwszy raz na serwerze: pusty profil, żeby zapytania z warunkiem miały co zmienić
const zaloz = (i) => Profile.updateOne({ guildId: i.guildId, userId: i.user.id }, { $setOnInsert: { shells: 0 } }, { upsert: true }).catch((err) => (err.code === 11000 ? null : Promise.reject(err)));

registry.register('shells', async () =>
  ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'muszelka')],
    rows: [
      ui.select('ms:opt', TX.placeholder, [
        { label: 'Moje Muszelki', description: 'Ile masz i co działa', value: 'stan', emoji: e('portfel') },
        { label: 'Nagroda Dnia', description: 'Codziennie coraz większa', value: 'dzien', emoji: e('prezent') },
        { label: 'Połów', description: `Zarzuć wędkę co ${M.fish.cooldownMin} min`, value: 'polow', emoji: e('ryba') },
        { label: 'Rzut Monetą', description: 'Podwój albo strać', value: 'moneta', emoji: e('moneta') },
        { label: 'Wyślij Muszelki', description: 'Prezent dla innej osoby', value: 'wyslij', emoji: e('serce') },
        { label: 'Sklepik', description: 'VIP, kolor nicku i więcej XP', value: 'sklep', emoji: e('sklepik') },
        { label: 'Topka Muszelek', description: 'Kto uzbierał najwięcej', value: 'topka', emoji: e('topka') },
      ]),
    ],
    banner: 'shells',
  }),
);

// ───────────── STAN KONTA I TOPKA ─────────────
const nazwaRoli = (klucz) => M.shop.find((x) => x.role === klucz)?.name || klucz;
async function widokStan(guild, user, swoje = true) {
  const [p, role] = await Promise.all([Profile.findOne({ guildId: guild.id, userId: user.id }).lean(), TempRole.find({ guildId: guild.id, userId: user.id }).sort({ until: 1 }).lean()]);
  const dziala = [...role.map((r) => [nazwaRoli(r.role), r.until]), ...(p?.boostUntil > new Date() ? [[M.shop.find((x) => x.boostH).name, p.boostUntil]] : [])];
  return ui.panel({
    title: swoje ? 'Twoje Muszelki' : 'Muszelki',
    blocks: [
      {
        text: [
          swoje ? null : `> <@${user.id}>`,
          ui.row('Na Koncie', bank.txt(p?.shells || 0), e('muszelka')),
          p?.streak > 1 && [ui.dzien(), ui.plusDni(ui.dzien(), -1)].includes(p.dailyDay) ? ui.row('Dni Z Rzędu', ui.code(p.streak), e('ogien')) : null,
          ...dziala.map(([nazwa, until]) => ui.row(nazwa, `do ${ui.ts(until, 'f')}`, e('zegar'))),
        ].filter(Boolean).join('\n'),
        thumbnail: user.displayAvatarURL({ size: 256 }),
      },
    ],
    ephemeral: true,
  });
}
async function widokTopka(guild) {
  const lista = await Profile.find({ guildId: guild.id, shells: { $gt: 0 } }).sort({ shells: -1, _id: 1 }).limit(10).lean();
  if (!lista.length) return ODP('**Nikt** nie ma jeszcze __muszelek__.', 'info');
  return ui.panel({ title: 'Topka Muszelek', blocks: [lista.map((p, n) => ui.li(`${n < 3 ? '' : `**${n + 1}.** `}<@${p.userId}> - ${bank.txt(p.shells)}`, e(n < 3 ? `nr${n + 1}` : 'strzalki'))).join('\n')], ephemeral: true });
}

// ───────────── NAGRODA DNIA ─────────────
async function nagrodaDnia(i) {
  await zaloz(i);
  const [dzis, jutro] = [ui.dzien(), ui.poczatekDnia(new Date(ui.poczatekDnia().getTime() + 26 * 60 * MIN))];
  const p = await profil(i);
  const streak = p.dailyDay === ui.plusDni(dzis, -1) ? (p.streak || 0) + 1 : 1;
  const ile = M.daily.base + M.daily.perDay * Math.min(streak - 1, M.daily.maxDays);
  const ok = p.dailyDay !== dzis && (await Profile.updateOne({ _id: p._id, dailyDay: p.dailyDay || '' }, { dailyDay: dzis, streak, $inc: { shells: ile } })).modifiedCount;
  if (!ok) return ODP(ui.fill(TX.dailyWait, { when: ui.ts(jutro) }), 'info');
  return ODP(`${ui.fill(TX.daily, { n: bank.txt(ile) })}${streak > 1 ? `\n**Dni z rzędu:** ${ui.code(streak)}` : ''}`);
}

// ───────────── POŁÓW ─────────────
function wyciagnij() {
  let los = randomInt(M.fish.items.reduce((s, x) => s + x.chance, 0));
  const co = M.fish.items.find((x) => (los -= x.chance) < 0);
  return { ...co, ile: co.win[1] ? randomInt(co.win[0], co.win[1] + 1) : 0 };
}
async function polow(i) {
  await zaloz(i);
  const przerwa = M.fish.cooldownMin * MIN;
  const co = wyciagnij();
  const przed = await Profile.findOneAndUpdate({ guildId: i.guildId, userId: i.user.id, $or: [{ fishAt: null }, { fishAt: { $lte: new Date(Date.now() - przerwa) } }] }, { fishAt: new Date(), $inc: { shells: co.ile } }).lean();
  if (!przed) return ODP(ui.fill(config.texts.errors.cooldown, { when: ui.ts(new Date((await profil(i)).fishAt.getTime() + przerwa)) }), 'info');
  const kiedy = ui.ts(new Date(Date.now() + przerwa));
  const tekst = co.ile ? ui.fill(TX.fishWin, { name: co.name, n: bank.txt(co.ile) }) : ui.fill(TX.fishMiss, { name: co.name, when: kiedy });
  return ui.panel({ title: 'Połów', blocks: [ui.quote(tekst, e(co.icon))], ephemeral: true, color: co.ile ? ui.KOLORY.ok : config.color });
}

// ───────────── RZUT MONETĄ ─────────────
const STRONY = { orzel: 'Orzeł', reszka: 'Reszka' };
const okienkoMonety = () =>
  ui.modal('ms:monetaM', 'Rzut Monetą', [
    { id: 'ile', label: 'Ile Stawiasz?', placeholder: `od ${M.flip.min} do ${M.flip.max}`, max: 6 },
    { id: 'strona', label: 'Co Wypadnie?', type: 'select', options: Object.entries(STRONY).map(([value, label], n) => ({ label, value, default: !n })) },
  ]);
const calkowita = (txt) => (/^\d{1,9}$/.test(String(txt).replace(/\s/g, '')) ? Number(String(txt).replace(/\s/g, '')) : null);
const zlaLiczba = ({ min, max }) => ODP(ui.fill(TX.badAmount, { min: ui.code(min), max: ui.code(max) }), 'err');
async function moneta(i) {
  const ile = calkowita(ui.wartosc(i, 'ile'));
  if (ile === null || ile < M.flip.min || ile > M.flip.max) return zlaLiczba(M.flip);
  await zaloz(i);
  const przerwa = M.flip.cooldownSec * 1000;
  const wybor = STRONY[ui.wartosc(i, 'strona')] ? ui.wartosc(i, 'strona') : 'orzel';
  const wypadlo = randomInt(2) ? 'orzel' : 'reszka';
  const wygrana = wybor === wypadlo;
  // stawka i wynik w jednym zapisie – nie da się rzucić dwa razy za te same muszelki
  const po = await Profile.updateOne(
    { guildId: i.guildId, userId: i.user.id, shells: { $gte: ile }, $or: [{ flipAt: null }, { flipAt: { $lte: new Date(Date.now() - przerwa) } }] },
    { flipAt: new Date(), $inc: { shells: wygrana ? ile : -ile } },
  );
  if (!po.modifiedCount) {
    const p = await profil(i);
    return (p.shells || 0) < ile ? brakuje(i.guildId, i.user.id, ile) : ODP(ui.fill(config.texts.errors.cooldown, { when: ui.ts(new Date(p.flipAt.getTime() + przerwa)) }), 'info');
  }
  return ODP(ui.fill(wygrana ? TX.flipWin : TX.flipLose, { side: STRONY[wypadlo], n: bank.txt(ile) }), wygrana ? 'ok' : 'info');
}

// ───────────── WYSYŁANIE ─────────────
const okienkoWysylki = () =>
  ui.modal('ms:wyslijM', 'Wyślij Muszelki', [
    { id: 'osoba', label: 'Dla Kogo?', type: 'user', placeholder: 'Wybierz osobę...' },
    { id: 'ile', label: 'Ile Muszelek?', placeholder: `od ${M.transfer.min} do ${M.transfer.max}`, max: 9 },
  ]);
async function wyslij(i, userId, ile) {
  const member = userId && userId !== i.user.id ? await i.guild.members.fetch(userId).catch(() => null) : null;
  if (!member || member.user.bot) return ODP(TX.bad, 'err');
  if (ile === null || ile < M.transfer.min || ile > M.transfer.max) return zlaLiczba(M.transfer);
  if ((await bank.zabierz(i.guildId, i.user.id, ile)) === null) return brakuje(i.guildId, i.user.id, ile);
  await bank.dodaj(i.guildId, userId, ile);
  await member.send(ui.info(ui.quote(ui.fill(TX.got, { user: `<@${i.user.id}>`, n: bank.txt(ile) }), e('muszelka')), { title: TX.title })).catch(() => {});
  return ODP(ui.fill(TX.sent, { user: `<@${userId}>`, n: bank.txt(ile) }));
}

// ───────────── SKLEPIK ─────────────
async function widokSklepu(i) {
  return ui.panel({
    title: 'Sklepik',
    blocks: [[ui.row('Na Koncie', bank.txt(await bank.stan(i.guildId, i.user.id)), e('muszelka')), ui.cta(TX.shopCta)].join('\n\n')],
    rows: [ui.select('ms:kup', TX.shopPlaceholder, M.shop.map((x) => ({ label: `${x.name} (${bank.tekst(x.price)})`, description: x.text, value: x.id, emoji: e(x.icon) })))],
    ephemeral: true,
  });
}
// kupiony kolor zastępuje poprzedni, a ta sama rzecz kupiona drugi raz przedłuża czas
async function kup(i, x) {
  if (!x) return ODP(config.texts.errors.old, 'info');
  const rola = x.role && ids.roleId(i.guildId, x.role);
  if (x.role && !(rola && i.guild.roles.cache.has(rola))) return ODP(config.texts.errors.notSetup, 'err');
  if ((await bank.zabierz(i.guildId, i.user.id, x.price)) === null) return brakuje(i.guildId, i.user.id, x.price);
  const teraz = Date.now();
  try {
    let until;
    if (x.boostH) {
      const stary = (await profil(i)).boostUntil;
      until = new Date(Math.max(teraz, stary?.getTime() || 0) + x.boostH * 60 * MIN);
      await Profile.updateOne({ guildId: i.guildId, userId: i.user.id }, { boostUntil: until });
    } else {
      const member = await i.guild.members.fetch(i.user.id);
      const inne = x.group ? M.shop.filter((y) => y.group === x.group && y.id !== x.id).map((y) => y.role) : [];
      const stary = await TempRole.findOne({ guildId: i.guildId, userId: i.user.id, role: x.role }).lean();
      until = new Date(Math.max(teraz, stary?.until.getTime() || 0) + x.days * DZIEN);
      if (!member.roles.cache.has(rola)) await member.roles.add(rola, 'Sklepik');
      await TempRole.updateOne({ guildId: i.guildId, userId: i.user.id, role: x.role }, { until }, { upsert: true });
      for (const k of inne) if (ids.maRole(member, [k])) await member.roles.remove(ids.roleId(i.guildId, k), 'Sklepik: nowy kolor').catch(() => {});
      if (inne.length) await TempRole.deleteMany({ guildId: i.guildId, userId: i.user.id, role: { $in: inne } });
    }
    return ODP(ui.fill(TX.bought, { item: x.name, when: ui.ts(until, 'f') }));
  } catch (err) {
    await bank.dodaj(i.guildId, i.user.id, x.price); // coś się wysypało – muszelki wracają
    throw err;
  }
}
// po terminie: rola znika, a na PV leci krótka wiadomość
async function poTerminie(guild) {
  for (const t of await TempRole.find({ guildId: guild.id, until: { $lte: new Date() } }).limit(20).lean()) {
    const skasowany = await TempRole.findOneAndDelete({ _id: t._id, until: { $lte: new Date() } }).lean(); // przedłużony w międzyczasie zostaje
    if (!skasowany) continue;
    const member = await guild.members.fetch(t.userId).catch(() => null);
    if (!member || !ids.maRole(member, [t.role])) continue;
    await member.roles.remove(ids.roleId(guild.id, t.role), 'Sklepik: koniec czasu').catch((err) => console.error('⚠️ Rola na czas:', err.message));
    const url = ids.channelUrl(guild.id, 'shells');
    await member.send(ui.info(ui.quote(ui.fill(TX.ended, { item: nazwaRoli(t.role) }), e('zegar')), { title: TX.title, rows: url ? [ui.buttons(ui.linkButton(url, 'Otwórz Sklepik', e('sklepik')))] : [] })).catch(() => {});
  }
}
// powrót na serwer → kupione role wracają do końca swojego czasu
async function guildMemberAdd(member) {
  if (member.user.bot || ids.maRole(member, ['blacklisted', 'scammer'])) return;
  for (const t of await TempRole.find({ guildId: member.guild.id, userId: member.id, until: { $gt: new Date() } }).lean()) {
    const rola = ids.roleId(member.guild.id, t.role);
    if (rola) await member.roles.add(rola, 'Sklepik: powrót na serwer').catch(() => {});
  }
}

// ───────────── SKRZYNIE NA CZACIE ─────────────
const napisane = new Map(); // guildId → ile wiadomości od ostatniej skrzyni
const kartaSkrzyni = (s, tresc, otwarta) =>
  ui.panel({ title: TX.chestTitle, blocks: [ui.quote(tresc, e('skrzynia'))], rows: otwarta ? [ui.buttons(ui.button(`ms:chest:${s._id}`, TX.chestButton, e('klucz')))] : [] });
async function messageCreate(msg) {
  if (!msg.guild || msg.author?.bot || msg.channelId !== ids.channelId(msg.guild.id, 'chat')) return;
  const { guild } = msg;
  const n = (napisane.get(guild.id) || 0) + 1;
  napisane.set(guild.id, n);
  if (n < M.chest.messages || Date.now() - (state.get(guild.id).settings.chestAt || 0) < M.chest.everyMin * MIN) return;
  napisane.set(guild.id, 0);
  await state.ustaw(guild.id, 'settings', 'chestAt', Date.now());
  const s = await Chest.create({ guildId: guild.id, channelId: msg.channelId, amount: randomInt(M.chest.amount[0], M.chest.amount[1] + 1), endAt: new Date(Date.now() + M.chest.openMin * MIN) });
  const w = await msg.channel.send(kartaSkrzyni(s, ui.fill(TX.chest, { n: bank.txt(s.amount) }), true)).catch(() => null);
  await (w ? Chest.updateOne({ _id: s._id }, { messageId: w.id }) : Chest.deleteOne({ _id: s._id }));
}
async function otworz(i, id) {
  if (ids.maRole(i.member, ['blacklisted', 'scammer'])) return i.reply(ODP(config.texts.errors.blacklisted, 'err'));
  await i.deferUpdate();
  const s = /^[a-f\d]{24}$/.test(id) && (await Chest.findOneAndUpdate({ _id: id, guildId: i.guildId, takenBy: null, endAt: { $gt: new Date() } }, { takenBy: i.user.id }).lean());
  if (!s) {
    const kto = /^[a-f\d]{24}$/.test(id) && (await Chest.findById(id).lean())?.takenBy;
    return i.followUp(ODP(kto ? ui.fill(TX.chestGone, { user: `<@${kto}>` }) : TX.chestLost, 'info'));
  }
  await bank.dodaj(i.guildId, i.user.id, s.amount);
  return i.editReply(ui.forEdit(kartaSkrzyni(s, ui.fill(TX.chestTaken, { user: `<@${i.user.id}>`, n: bank.txt(s.amount) }), false)));
}
async function sprzatnijSkrzynie(guild) {
  for (const s of await Chest.find({ guildId: guild.id, takenBy: null, endAt: { $lte: new Date() } }).limit(5).lean()) {
    if (!(await Chest.deleteOne({ _id: s._id, takenBy: null })).deletedCount) continue;
    const ch = await guild.channels.fetch(s.channelId).catch(() => null);
    const msg = ch && s.messageId && (await ch.messages.fetch(s.messageId).catch(() => null));
    if (msg) await ui.edytuj(msg, kartaSkrzyni(s, TX.chestLost, false)).catch(() => {});
  }
}

// ───────────── PRZYCISKI ─────────────
async function handle(i) {
  const [, akcja, id] = i.customId.split(':');
  const co = akcja === 'opt' ? i.values[0] : akcja;
  if (co === 'moneta' || co === 'wyslij') {
    await i.showModal(co === 'moneta' ? okienkoMonety() : okienkoWysylki());
    return registry.reset(i, 'shells');
  }
  if (co === 'chest') return otworz(i, id);
  if (co === 'kup') {
    await i.deferUpdate();
    const odp = await kup(i, M.shop.find((x) => x.id === i.values[0]));
    await i.editReply(ui.forEdit(await widokSklepu(i)));
    return i.followUp(odp);
  }
  await i.deferReply({ flags: ui.EPH });
  const widok = {
    stan: () => widokStan(i.guild, i.user),
    dzien: () => nagrodaDnia(i),
    polow: () => polow(i),
    monetaM: () => moneta(i),
    wyslijM: () => wyslij(i, ui.osoby(i, 'osoba')[0], calkowita(ui.wartosc(i, 'ile'))),
    sklep: () => widokSklepu(i),
    topka: () => widokTopka(i.guild),
  }[co];
  await i.editReply(ui.forReply(widok ? await widok() : ODP(config.texts.errors.old, 'info')));
  return akcja === 'opt' ? registry.reset(i, 'shells') : null;
}
async function tick(guild) {
  await poTerminie(guild);
  await sprzatnijSkrzynie(guild);
}

module.exports = { name: 'muszelki', prefix: 'ms', handle, tick, events: { messageCreate, guildMemberAdd }, widokStan, widokTopka, nagrodaDnia, polow, wyslij, widokSklepu };
