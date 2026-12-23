// 💧 Anatrade™︲WYLOSUJ ZNIŻKĘ (#wylosuj-zniżkę): raz na dobę losowanie – kod rabatowy, kaska albo pusto (szanse w config.drop.rewards).
// Kod działa tylko na koncie, które go trafiło, a kaska czeka w Panelu Klienta → Moje Nagrody. Pod przyciskiem stoi żywy licznik losujących.
// SZYBKI DROP (Panel Admina albo /drop): karta z pingiem „Drop”, wygrywają pierwsze osoby, które klikną.
const { randomInt } = require('crypto');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const kody = require('../services/kody.js');
const nagrody = require('./nagrody.js');
const { naGore } = require('./pings.js');
const { DropRoll, Giveaway } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const D = config.drop;
const G = config.giveaway;
const MIN = 60 * 1000;
const H = 60 * MIN;
const DROP = { kind: 'drop' };
const TX = config.texts.drop;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);

registry.register('drop', async (guild) => {
  const osoby = (await DropRoll.distinct('userId', { guildId: guild.id })).length;
  return ui.staly({
    title: TX.title,
    blocks: [ui.zaczepka({ body: ui.fill(TX.body, { h: D.cooldownH }), cta: TX.cta }, 'prezent')],
    rows: ui.stack(ui.button('dr:los', TX.button, e('prezent')), osoby ? ui.button('dr:ile', ui.fill(TX.count, { n: ui.odm(osoby, 'osoba', 'osoby', 'osób') }), e('osoby'), 'gray', true) : null),
    banner: 'drop',
    footer: TX.title,
  });
});

// ───────────── LOSOWANIE ─────────────
// szanse w procentach z dokładnością do 0.01; suma nie musi być równa 100
function wylosuj() {
  const waga = (r) => Math.round(r.chance * 100);
  let n = randomInt(D.rewards.reduce((s, r) => s + waga(r), 0));
  return D.rewards.find((r) => (n -= waga(r)) < 0);
}
const wierszNagrody = (label) => ui.row('Nagroda', ui.code(label), e('prezent'));
const WYDAJ = {
  nic: async (i, w, kiedy) => ({
    odp: ui.panel({ title: TX.title, blocks: [ui.quote(`**Tym razem** __pusto__. Następne losowanie ${ui.ts(kiedy)}!`, e('znizka'))], rows: [ui.buttons(ui.button('dr:lista', 'Co Można Trafić', e('lista')))], ephemeral: true }),
  }),
  kod: async (i, w) => {
    const k = await kody.osobisty(i.guildId, i.user.id, w.pct, D.codeValidH);
    const url = ids.channelUrl(i.guildId, 'tickets');
    return {
      ref: k.code,
      odp: ui.panel({
        title: 'Trafione',
        blocks: [ui.zaczepka({ body: `**Mamy to!** Trafia do Ciebie **kod** na __-${w.pct}%__!`, cta: '**Wpisz** go przy najbliższym __zakupie__!' }, 'konfetti', ui.row('Kod', ui.code(k.code), e('procent')), ui.row('Ważny Do', ui.ts(k.expiresAt, 'f'), e('zegar')))],
        rows: url ? [ui.buttons(ui.linkButton(url, 'Stwórz Ticket', e('ticket')))] : [],
        ephemeral: true,
        footer: TX.title,
      }),
    };
  },
  kasa: async (i, w) => {
    const r = await nagrody.daj(i.guild, { userId: i.user.id, source: 'drop', label: w.label, kasa: w.kasa });
    return { ref: r.code, publicznie: true, odp: trafione(w.label, r) };
  },
};
const trafione = (label, r) =>
  ui.panel({
    title: 'Trafione',
    blocks: [[ui.quote('**Mamy to!** Trafia do Ciebie __nagroda__!', e('konfetti')), '', wierszNagrody(label), ui.row('Odbierz Do', ui.ts(r.expiresAt, 'f'), e('zegar'))].join('\n')],
    rows: [ui.buttons(ui.button('ng:odbierz', 'Odbierz Nagrodę', e('ticket')))],
    ephemeral: true,
    footer: 'Moje Nagrody',
  });
const kanalDropa = (guild) => {
  const id = ids.channelId(guild.id, 'drop');
  return id ? guild.channels.fetch(id).catch(() => null) : null;
};
const losuja = new Set(); // dwa kliknięcia naraz = jedno losowanie
async function losuj(i) {
  const klucz = `${i.guildId}:${i.user.id}`;
  if (ids.maRole(i.member, ['blacklisted', 'scammer'])) return i.reply(ODP(config.texts.errors.blacklisted, 'err'));
  const odKiedy = i.user.createdTimestamp + D.minAccountDays * 24 * H;
  if (odKiedy > Date.now()) return i.reply(ODP(`**Twoje konto** jest jeszcze za __nowe__. Wpadnij ${ui.ts(odKiedy / 1000)}!`, 'err', TX.title));
  if (losuja.has(klucz)) return i.reply(ODP('**Spokojnie**, już __losujemy__!', 'info', TX.title));
  losuja.add(klucz);
  try {
    const ost = await DropRoll.findOne({ guildId: i.guildId, userId: i.user.id }).sort({ createdAt: -1 }).lean();
    const znowu = ost && ost.createdAt.getTime() + D.cooldownH * H;
    if (znowu > Date.now()) return await i.reply(ODP(`**Dzisiaj** już było __losowanie__. Następne ${ui.ts(znowu / 1000)}!`, 'info', TX.title));
    await i.deferReply({ flags: ui.EPH });
    const w = wylosuj();
    const { odp, ref = '', publicznie } = await WYDAJ[w.type](i, w, (Date.now() + D.cooldownH * H) / 1000);
    await DropRoll.create({ guildId: i.guildId, userId: i.user.id, rewardId: w.id, label: w.label, type: w.type, ref });
    await i.editReply(ui.forEdit(odp));
    registry.refreshSoon(i.guild, 'drop', 2000); // licznik pod przyciskiem
    if (w.type === 'nic') return null;
    await log(i.guild, 'nagrody', 'Trafione', [ui.row('Osoba', kto(i.user), e('osoba')), ui.row('Trafione', ui.code(w.label), e('prezent')), ui.row('Kod', ui.code(ref), e('hashtag'))], { user: i.user });
    const ch = publicznie && (await kanalDropa(i.guild));
    if (!ch) return null;
    await ch.send(ui.info([ui.quote(`<@${i.user.id}> **trafia** __${w.label}__!`, e('konfetti'))], { title: 'Trafione', footer: TX.title })).catch(() => {});
    return sticky.poWiadomosci(ch, 'drop');
  } finally {
    losuja.delete(klucz);
  }
}

// ───────────── SZYBKI DROP: KTO PIERWSZY, TEN LEPSZY ─────────────
function karta(guild, k) {
  const koniec = k.status === 'ended';
  const zostalo = k.winners - k.winnerIds.length;
  return ui.panel({
    title: koniec ? 'Drop Zakończony' : 'Szybki Drop',
    blocks: [
      ui.zaczepka(
        koniec ? { body: k.winnerIds.length ? '**Rozeszło się!** Gratulacje dla **__najszybszych__**!' : '**Nikt** nie __zdążył__. Czekajcie na **następny**!' } : { body: '**Kto pierwszy**, ten __lepszy__! Łap, zanim **zrobi to** __ktoś inny__!', cta: '**Kliknij** przycisk __**poniżej**__ i **zgarnij**!' },
        'prezent',
        wierszNagrody(k.prize),
        koniec ? null : ui.row('Zostało', ui.code(`${zostalo} z ${k.winners}`), e('paczka')),
        koniec ? null : ui.row('Koniec', ui.ts(k.endAt), e('zegar')),
        k.winnerIds.length ? ui.row('Zgarnięte Przez', k.winnerIds.map((id) => `<@${id}>`).join(' '), e('topka')) : null,
      ),
    ],
    rows: koniec ? [] : [ui.buttons(ui.button(`dr:lap:${k.code}`, 'Zgarniam!', e('prezent')))],
    banner: 'quickDrop',
    footer: `Drop ${k.code}`,
    ...(koniec ? {} : naGore(guild.id, 'pingDrop')),
  });
}
// → { k } albo { stop }
async function rzuc(guild, { prize, ile, czas }, byId) {
  const ms = ui.czas(czas);
  const osob = Number(ile || 1);
  if (!ms) return { stop: `**Czas** wpisz tak: ${ui.code('30m')} albo ${ui.code('24h')}.` };
  if (ms < G.minMinutes * MIN || ms > G.maxDays * 24 * H) return { stop: `**Drop** może trwać od ${ui.code(`${G.minMinutes} min`)} do ${ui.code(ui.odm(G.maxDays, 'dnia', 'dni', 'dni'))}.` };
  if (!Number.isInteger(osob) || osob < 1 || osob > G.maxWinners) return { stop: `**Osób** może być od ${ui.code(1)} do ${ui.code(G.maxWinners)}.` };
  const nagroda = nagrody.zTekstu(prize);
  if (!nagroda.label) return { stop: '**Wpisz** nagrodę.' };
  const ch = await kanalDropa(guild);
  if (!ch) return { stop: config.texts.errors.notSetup };
  const k = await Giveaway.create({ guildId: guild.id, code: ui.kodDuzy(6), ...DROP, prize: nagroda.label, kasa: nagroda.kasa, winners: osob, endAt: new Date(Date.now() + ms), channelId: ch.id, announced: true, createdBy: byId });
  try {
    k.messageId = (await ch.send(karta(guild, k))).id;
    await k.save();
  } catch (err) {
    await Giveaway.deleteOne({ _id: k._id });
    throw err;
  }
  sticky.poWiadomosci(ch, 'drop'); // panel dropa wraca na dół kanału
  await log(guild, 'nagrody', 'Szybki Drop', [wierszNagrody(k.prize), ui.row('Dla Ilu Osób', ui.code(k.winners), e('osoby')), ui.row('Koniec', ui.ts(k.endAt, 'f'), e('zegar')), ui.row('Dodaje', `<@${byId}>`, e('korona'))]);
  return { k };
}
async function lap(i, code) {
  if (ids.maRole(i.member, ['blacklisted', 'scammer'])) return i.reply(ODP(config.texts.errors.blacklisted, 'err'));
  const trwa = { guildId: i.guildId, code, ...DROP, status: 'active', endAt: { $gt: new Date() } };
  // jedno zapytanie = nikt nie zgarnie dwa razy i nie wejdzie więcej osób, niż jest nagród
  const k = await Giveaway.findOneAndUpdate({ ...trwa, winnerIds: { $ne: i.user.id }, $expr: { $lt: [{ $size: '$winnerIds' }, '$winners'] } }, { $push: { winnerIds: i.user.id } }, { new: true }).lean();
  if (!k) return i.reply((await Giveaway.exists({ ...trwa, winnerIds: i.user.id })) ? ODP('Ta nagroda jest **już** __Twoja__.', 'info', 'Szybki Drop') : ODP('**Za późno!** Wszystko już się __rozeszło__.', 'info', 'Szybki Drop'));
  await i.deferReply({ flags: ui.EPH });
  const r = await nagrody.daj(i.guild, { userId: i.user.id, source: 'drop', label: k.prize, kasa: k.kasa, ref: `drop:${k.code}` });
  await i.editReply(ui.forEdit(r ? trafione(k.prize, r) : ODP('Ta nagroda jest **już** __Twoja__.', 'info', 'Szybki Drop')));
  await log(i.guild, 'nagrody', 'Szybki Drop - Zgarnięty', [ui.row('Osoba', kto(i.user), e('osoba')), wierszNagrody(k.prize)], { user: i.user });
  if (k.winnerIds.length >= k.winners) return zakoncz(i.guild, k._id);
  return odswiez(i.guild, k);
}
async function odswiez(guild, k) {
  const ch = await guild.channels.fetch(k.channelId).catch(() => null);
  const msg = ch && k.messageId && (await ch.messages.fetch(k.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(karta(guild, k))).catch((err) => console.error('⚠️ Karta dropa:', err.message));
}
async function zakoncz(guild, id) {
  const k = await Giveaway.findOneAndUpdate({ _id: id, status: 'active' }, { status: 'ended', endAt: new Date() }, { new: true }).lean();
  if (k) await odswiez(guild, k);
  return k;
}

const okienko = () =>
  ui.modal('dr:newM', 'Szybki Drop', [
    { id: 'prize', label: 'Nagroda', placeholder: 'np. 100k$ albo Nitro', max: 100 },
    { id: 'ile', label: 'Dla Ilu Osób?', placeholder: 'np. 3', value: '1', max: 2 },
    { id: 'czas', label: 'Jak Długo Czeka?', placeholder: 'np. 30m albo 24h', value: '24h', max: 12 },
  ]);
const poRzucie = (w) => (w.stop ? ODP(w.stop, 'err') : ODP(`**Drop** jest już na <#${w.k.channelId}>.`));

async function handle(i) {
  const [, akcja, code] = i.customId.split(':');
  if (akcja === 'los') return losuj(i);
  if (akcja === 'lista') return i.reply(ui.panel({ title: 'Co Można Trafić', blocks: [D.rewards.filter((r) => r.type !== 'nic').map((r) => ui.li(`**${r.label}**`, e(r.type === 'kod' ? 'procent' : 'worek'))).join('\n')], ephemeral: true, footer: TX.title }));
  if (akcja === 'lap') return lap(i, code);
  if (akcja === 'newM') {
    if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forEdit(poRzucie(await rzuc(i.guild, { prize: ui.wartosc(i, 'prize'), ile: ui.wartosc(i, 'ile'), czas: ui.wartosc(i, 'czas') }, i.user.id))));
  }
  return null;
}
async function tick(guild) {
  for (const k of await Giveaway.find({ guildId: guild.id, ...DROP, status: 'active', endAt: { $lte: new Date() } }, { _id: 1 }).lean()) await zakoncz(guild, k._id);
}

module.exports = { name: 'drop', prefix: 'dr', handle, tick, rzuc, poRzucie, okienko };
