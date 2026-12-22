// 💧 FastBuy™︲GIVEAWAYS (/giveaway start • end • reroll albo Admin Panel): karta na #giveaways z przyciskiem „Join”,
// licznik uczestników odświeża się sam, koniec liczony od daty w bazie (działa po restarcie). Start pinguje „Giveaways Ping”,
// zwycięzcy dostają PV z kodem i odbierają nagrodę na tickecie, a karta zmienia się na zakończoną.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const listy = require('../services/lists.js');
const { Giveaway } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const G = config.giveaway;
const MIN = 60 * 1000;
const odswiezanie = new Set(); // kody, których karta czeka na odświeżenie (kilka kliknięć = jedna edycja)
const wzmianki = (lista) => lista.map((id) => `<@${id}>`).join(' ');
const blad = (msg) => Object.assign(new Error(msg), { msg }); // powód dla osoby, która wpisała złe dane
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj, rodzaj === 'err' ? undefined : 'Giveaway');

// rola = ping nad kartą przy starcie (po pierwszym odświeżeniu karty znika)
function karta(g, rola = '') {
  const koniec = g.status === 'ended';
  const tx = koniec
    ? { body: '**This giveaway** has __ended__. Thank you for **participating**.', cta: g.winnerIds.length ? '**Won?** Claim your prize in a __ticket__.' : '' }
    : { body: '**Would you like** to win __this prize__?', cta: '**Click** the button __**below**__ to **join**.' };
  return ui.panel({
    title: koniec ? 'Giveaway Ended' : 'Giveaway',
    blocks: [
      ui.zaczepka(
        tx,
        'gift',
        ui.row('Prize', ui.code(g.prize)),
        koniec ? null : ui.row('Winners', ui.code(g.winners)),
        ui.row('Entries', ui.code(g.entrants.length)),
        koniec ? null : ui.row('Ends', ui.ts(g.endAt)),
        koniec && g.winnerIds.length ? ui.row('Winners', wzmianki(g.winnerIds)) : null,
      ),
    ],
    rows: koniec ? [] : [ui.buttons(ui.button(`gw:join:${g.code}`, 'Join The Giveaway', e('gift')))],
    banner: 'giveaway',
    footer: `Giveaway ${g.code}`,
    top: rola ? `<@&${rola}>` : undefined,
    mentions: { roles: rola ? [rola] : [] },
  });
}
async function wiadomosc(guild, g) {
  const ch = await guild.channels.fetch(g.channelId).catch(() => null);
  return { ch, msg: ch && g.messageId ? await ch.messages.fetch(g.messageId).catch(() => null) : null };
}
function odswiezKarte(guild, code, ms = 3000) {
  if (odswiezanie.has(code)) return;
  odswiezanie.add(code);
  setTimeout(async () => {
    odswiezanie.delete(code);
    const g = await Giveaway.findOne({ guildId: guild.id, code }).lean().catch(() => null);
    const { msg } = g ? await wiadomosc(guild, g) : {};
    if (msg) await msg.edit(ui.forEdit(karta(g))).catch(() => {});
  }, ms).unref?.();
}

// ───────────── START / KONIEC / REROLL ─────────────
async function start(guild, { prize, ms, winners = 1, channelId, byId }) {
  if (!(ms >= G.minMinutes * MIN)) throw blad(`A giveaway must last **at least** ${ui.code(ui.odm(G.minMinutes, 'minute'))}, e.g. ${ui.code('24h')} or ${ui.code('3d')}.`);
  if (ms > G.maxDays * 24 * 60 * MIN) throw blad(`A giveaway can last **up to** ${ui.code(ui.odm(G.maxDays, 'day'))}.`);
  if (!Number.isInteger(winners) || winners < 1 || winners > G.maxWinners) throw blad(`The number of winners must be between ${ui.code(1)} and ${ui.code(G.maxWinners)}.`);
  const id = channelId || ids.channelId(guild.id, 'giveaways');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch?.isTextBased?.()) throw blad(config.texts.errors.notSetup);
  const g = await Giveaway.create({ guildId: guild.id, code: ui.losowyKod(6).toUpperCase(), prize: ui.clean(prize), winners, endAt: new Date(Date.now() + ms), channelId: ch.id, createdBy: byId });
  const msg = await ch.send(karta(g, ids.roleId(guild.id, 'pingGiveaway')));
  g.messageId = msg.id;
  await g.save();
  await log(guild, 'ogolne', 'Giveaway Started', [ui.row('Prize', ui.code(g.prize)), ui.row('Winners', ui.code(g.winners)), ui.row('Ends', ui.ts(g.endAt, 'f')), ui.row('Channel', `<#${ch.id}>`), ui.row('Started By', `<@${byId}>`)]);
  return g;
}

// losowanie: tylko osoby, które dalej są na serwerze i nie są na listach
async function losuj(guild, pula, ile) {
  const lista = [...pula];
  const wygrani = [];
  while (lista.length && wygrani.length < ile) {
    const [id] = lista.splice(Math.floor(Math.random() * lista.length), 1);
    if ((await guild.members.fetch(id).catch(() => null)) && !(await listy.naLiscie(guild.id, id))) wygrani.push(id);
  }
  return wygrani;
}
// karta + ogłoszenie na kanale + PV z kodem
async function oglos(guild, g, wygrani, tresc) {
  const { ch, msg } = await wiadomosc(guild, g);
  if (msg) await msg.edit(ui.forEdit(karta(g))).catch(() => {});
  if (ch) await ch.send(ui.info([ui.quote(tresc, e('gift')), '', ui.row('Prize', ui.code(g.prize))], { title: 'Giveaway', footer: `Giveaway ${g.code}`, mentions: { users: wygrani } })).catch(() => {});
  for (const id of wygrani) {
    const user = await guild.client.users.fetch(id).catch(() => null);
    const cta = `**Open** a ticket on ${ids.channelMention(guild.id, 'tickets', '#create-ticket')} and provide the **code**.`;
    if (user) await user.send(ui.panel({ title: 'You Won', small: true, blocks: [ui.zaczepka({ body: `**Congratulations!** You have won a __giveaway__ on ${ui.marka()}.`, cta }, 'gift', ui.row('Prize', ui.code(g.prize)), ui.row('Code', ui.code(g.code)))], footer: 'Giveaway' })).catch(() => {});
  }
}
async function zakoncz(guild, code) {
  const g = await Giveaway.findOneAndUpdate({ guildId: guild.id, code, status: 'active' }, { status: 'ended', endAt: new Date() }, { new: true });
  if (!g) return null;
  g.winnerIds = await losuj(guild, g.entrants, g.winners);
  await g.save();
  await oglos(guild, g, g.winnerIds, g.winnerIds.length ? `**Congratulations** to ${wzmianki(g.winnerIds)}! Claim your prize in a __ticket__.` : 'There were **no** eligible __entries__ this time.');
  await log(guild, 'ogolne', 'Giveaway Ended', [ui.row('Prize', ui.code(g.prize)), ui.row('Entries', ui.code(g.entrants.length)), g.winnerIds.length ? ui.row('Winners', wzmianki(g.winnerIds)) : null]);
  return g;
}
// nowi zwycięzcy spośród tych, którzy jeszcze nie wygrali
async function reroll(guild, code, ile = 1) {
  const g = await Giveaway.findOne({ guildId: guild.id, code, status: 'ended' });
  if (!g) return null;
  const nowi = await losuj(guild, g.entrants.filter((id) => !g.winnerIds.includes(id)), ile);
  if (!nowi.length) return { g, nowi };
  g.winnerIds.push(...nowi);
  await g.save();
  await oglos(guild, g, nowi, `**New winner:** ${wzmianki(nowi)}! Claim your prize in a __ticket__.`);
  await log(guild, 'ogolne', 'Giveaway Rerolled', [ui.row('Prize', ui.code(g.prize)), ui.row('New Winners', wzmianki(nowi))]);
  return { g, nowi };
}

// ───────────── PRZYCISKI I OKIENKO Z ADMIN PANEL ─────────────
const okno = () =>
  ui.modal('gw:startM', 'Start A Giveaway', [
    { id: 'prize', label: 'Prize', placeholder: 'e.g. Discord Nitro - 1 month', max: 100 },
    { id: 'time', label: 'Duration', placeholder: 'e.g. 24h, 3d, 90m', max: 20 },
    { id: 'winners', label: 'Number Of Winners', value: '1', max: 2 },
  ]);
async function handle(i) {
  const [, akcja, code] = i.customId.split(':');
  if (akcja === 'startM') {
    if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
    return zKomendy(i, () => start(i.guild, { prize: ui.wartosc(i, 'prize'), ms: ui.czas(ui.wartosc(i, 'time')), winners: Number(ui.wartosc(i, 'winners')), byId: i.user.id }));
  }
  if (akcja !== 'join') return null;
  const g = await Giveaway.findOne({ guildId: i.guildId, code }).lean();
  if (!g || g.status !== 'active' || g.endAt <= new Date()) return i.reply(ODP('This giveaway has **already ended**.', 'err'));
  if (await listy.naLiscie(i.guildId, i.user.id)) return i.reply(ODP(ui.fill(config.texts.errors.blacklisted, { appeals: ids.channelMention(i.guildId, 'appeals', '#appeals') }), 'err'));
  const jest = g.entrants.includes(i.user.id);
  await Giveaway.updateOne({ _id: g._id, status: 'active' }, jest ? { $pull: { entrants: i.user.id } } : { $addToSet: { entrants: i.user.id } });
  odswiezKarte(i.guild, code);
  return i.reply(jest ? ODP('You have **left** the __giveaway__.', 'info') : ODP('You have **joined** the __giveaway__. Good luck!'));
}
// wspólna odpowiedź dla /giveaway start i Admin Panel (zły czas / liczba → powód zamiast błędu)
async function zKomendy(i, fn) {
  await i.deferReply({ flags: ui.EPH });
  try {
    const g = await fn();
    return await i.editReply(ui.forEdit(ODP(`**Giveaway started** on <#${g.channelId}>.`)));
  } catch (err) {
    if (!err.msg) throw err;
    return i.editReply(ui.forEdit(ODP(err.msg, 'err')));
  }
}

// co minutę: konkursy, którym minął czas (także te, które skończyły się, gdy bot był wyłączony)
async function tick(guild) {
  for (const g of await Giveaway.find({ guildId: guild.id, status: 'active', endAt: { $lte: new Date() } }, { code: 1 }).limit(5).lean()) await zakoncz(guild, g.code).catch((err) => console.error('⚠️ Konkurs:', err.message));
}

module.exports = { name: 'konkursy', prefix: 'gw', handle, tick, start, zakoncz, reroll, zKomendy, okno, ODP };
