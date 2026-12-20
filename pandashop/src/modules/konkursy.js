// 🐼 PandaShop︲KONKURSY (/konkurs start • zakoncz • reroll albo Panel Admina): karta na #konkursy z przyciskiem „Dołącz”,
// licznik uczestników odświeża się sam, koniec liczony z daty w bazie (działa po restarcie). Zwycięzcy dostają nagrodę
// do odebrania na tickecie (gdy konkurs jest o kasę) + PV, a karta zmienia się na „Zakończony”.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const kasa = require('../services/kasa.js');
const nagrody = require('../services/nagrody.js');
const { Konkurs } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const G = config.giveaway;
const MIN = 60 * 1000;
const odswiezanie = new Map(); // code → timer (kilka kliknięć = jedna edycja karty)

// ───────────── KARTA ─────────────
function karta(k) {
  const koniec = k.status === 'ended';
  const dane = [
    ui.row('Nagroda', ui.code(k.prize)),
    ui.row('Zwycięzców', ui.code(k.winners)),
    ui.row('Uczestników', ui.code(k.entrants.length)),
    ui.row(koniec ? 'Zakończony' : 'Koniec', `${ui.ts(k.endAt)} ${ui.code(ui.dzienPL(k.endAt))}`),
    ui.row('Organizator', `<@${k.createdBy}>`),
    koniec ? ui.row('Zwycięzcy', k.winnerIds.length ? k.winnerIds.map((id) => `<@${id}>`).join(' ') : ui.code('Brak')) : null,
  ]
    .filter(Boolean)
    .join('\n');
  return ui.panel({
    title: koniec ? 'Konkurs Zakończony' : 'Konkurs',
    blocks: [
      [
        ui.quote(koniec ? '**Konkurs zakończony!** Dzięki, że __wbiliście__ - **kolejny** już niedługo!' : '**Wbijaj** do konkursu jednym __kliknięciem__ - im więcej osób, tym **większa zabawa**!', e('party')),
        '',
        dane,
        '',
        ui.cta(koniec ? `**Wygrałeś?** Odbierz nagrodę na __tickecie__ **Odbierz Nagrodę**!` : '**Kliknij** przycisk __**poniżej**__, żeby dołączyć - kliknij **jeszcze raz**, żeby się wypisać!'),
      ].join('\n'),
    ],
    rows: koniec ? [] : [ui.buttons(ui.button(`ks:dolacz:${k.code}`, 'Dołącz Do Konkursu', e('party')), ui.button(`ks:info:${k.code}`, 'Moje Szanse', e('chart')))],
    banner: 'konkurs',
    footer: `Konkurs ${k.code}`,
    mentions: { users: koniec ? k.winnerIds : [] },
  });
}

async function wiadomosc(guild, k) {
  const ch = await guild.channels.fetch(k.channelId).catch(() => null);
  const msg = ch && k.messageId ? await ch.messages.fetch(k.messageId).catch(() => null) : null;
  return { ch, msg };
}

function odswiezKarte(guild, code, ms = 3000) {
  if (odswiezanie.has(code)) return;
  odswiezanie.set(
    code,
    setTimeout(async () => {
      odswiezanie.delete(code);
      const k = await Konkurs.findOne({ guildId: guild.id, code }).lean();
      if (!k) return;
      const { msg } = await wiadomosc(guild, k);
      if (msg) await msg.edit(ui.forEdit(karta(k))).catch(() => {});
    }, ms),
  );
}

// ───────────── START ─────────────
async function start(guild, { prize, ms, winners = 1, kasaIle = 0, channelId, by }) {
  if (ms < G.minMinutes * MIN) throw Object.assign(new Error('czas'), { msg: `Konkurs musi trwać **min.** ${ui.code(`${G.minMinutes} min`)}.` });
  if (ms > G.maxDays * 24 * 60 * MIN) throw Object.assign(new Error('czas'), { msg: `Konkurs może trwać **max** ${ui.code(`${G.maxDays} dni`)}.` });
  const chId = channelId || ids.channelId(guild.id, 'giveaways');
  const ch = chId && (await guild.channels.fetch(chId).catch(() => null));
  if (!ch?.isTextBased?.()) throw Object.assign(new Error('kanal'), { msg: 'Nie ma kanału **#konkursy** - wpisz __/setup__ albo wskaż kanał.' });
  let k;
  for (let n = 0; n < 5 && !k; n += 1) {
    try {
      k = await Konkurs.create({ guildId: guild.id, code: ui.losowyKod(6).toUpperCase().replace(/[^A-Z0-9]/g, '9'), prize, kasa: kasaIle, winners: Math.min(G.maxWinners, Math.max(1, winners)), endAt: new Date(Date.now() + ms), channelId: ch.id, createdBy: by });
    } catch (err) {
      if (err.code !== 11000) throw err;
    }
  }
  const msg = await ch.send(karta(k.toObject()));
  k.messageId = msg.id;
  await k.save();
  await log(guild, 'ogolne', 'Nowy Konkurs', [ui.row('Nagroda', ui.code(prize)), ui.row('Zwycięzców', ui.code(k.winners)), ui.row('Koniec', ui.ts(k.endAt, 'f')), ui.row('Kanał', `<#${ch.id}>`), ui.row('Organizator', `<@${by}>`)]);
  return k;
}

// losowanie: tylko osoby, które są na serwerze i nie są na black liście / wśród oszustów
async function losujZ(guild, pula, ile) {
  const { czyNaLiscie } = require('./blacklist.js');
  const lista = [...pula];
  const out = [];
  while (lista.length && out.length < ile) {
    const id = lista.splice(Math.floor(Math.random() * lista.length), 1)[0];
    if (!(await guild.members.fetch(id).catch(() => null))) continue;
    if (await czyNaLiscie(guild.id, id)) continue;
    out.push(id);
  }
  return out;
}

// nagrody dla zwycięzców: kasa → nagroda do odebrania na tickecie + PV
async function nagrodz(guild, k, zwyciezcy) {
  for (const id of zwyciezcy) {
    const user = await guild.client.users.fetch(id).catch(() => null);
    const n = k.kasa > 0 ? await nagrody.daj(guild, { userId: id, source: 'konkurs', label: `Konkurs: ${k.prize}`.slice(0, 120), kasa: k.kasa }) : null;
    if (user)
      await user
        .send(ui.panel({ title: 'Wygrałeś Konkurs', small: true, blocks: [[ui.quote(`**Gratulacje!** Wygrałeś __${k.prize}__ w konkursie na ${ui.marka()}!`, e('party')), '', n ? nagrody.jakOdebrac(guild.id, n) : ui.cta('**Odbierz** nagrodę na __tickecie__ - napisz, że wygrałeś konkurs!')].join('\n')], footer: 'Konkurs' }))
        .catch(() => {});
  }
}

async function zakoncz(guild, code) {
  const k = await Konkurs.findOneAndUpdate({ guildId: guild.id, code, status: 'active' }, { $set: { status: 'ended', endAt: new Date() } }, { new: true });
  if (!k) return null;
  const zwyciezcy = await losujZ(guild, k.entrants, k.winners);
  k.winnerIds = zwyciezcy;
  await k.save();
  const { ch, msg } = await wiadomosc(guild, k);
  if (msg) await msg.edit(ui.forEdit(karta(k.toObject()))).catch(() => {});
  if (ch) {
    const tekst = zwyciezcy.length ? `**Mamy zwycięzców!** Gratulacje dla ${zwyciezcy.map((id) => `<@${id}>`).join(' ')} - __odbierzcie nagrodę__ na tickecie!` : 'Nikt się nie zapisał... Następnym razem **wbijajcie**!';
    await ch.send(ui.info([ui.quote(tekst, e('party')), '', ui.row('Nagroda', ui.code(k.prize))], { footer: `Konkurs ${k.code}`, mentions: { users: zwyciezcy } })).catch(() => {});
  }
  await nagrodz(guild, k, zwyciezcy);
  await log(guild, 'ogolne', 'Konkurs Zakończony', [ui.row('Nagroda', ui.code(k.prize)), ui.row('Uczestników', ui.code(k.entrants.length)), ui.row('Zwycięzcy', zwyciezcy.length ? zwyciezcy.map((id) => `<@${id}>`).join(' ') : ui.code('Brak'))]);
  return k;
}

// reroll: nowi zwycięzcy spośród tych, którzy jeszcze nie wygrali
async function reroll(guild, code, ile = 1) {
  const k = await Konkurs.findOne({ guildId: guild.id, code, status: 'ended' });
  if (!k) return null;
  const nowi = await losujZ(guild, k.entrants.filter((id) => !k.winnerIds.includes(id)), Math.max(1, ile));
  if (!nowi.length) return { k, nowi };
  k.winnerIds.push(...nowi);
  await k.save();
  const { ch, msg } = await wiadomosc(guild, k);
  if (msg) await msg.edit(ui.forEdit(karta(k.toObject()))).catch(() => {});
  if (ch) await ch.send(ui.info([ui.quote(`**Reroll!** Nowy zwycięzca: ${nowi.map((id) => `<@${id}>`).join(' ')} - __gratulacje__!`, e('party')), '', ui.row('Nagroda', ui.code(k.prize))], { footer: `Konkurs ${k.code}`, mentions: { users: nowi } })).catch(() => {});
  await nagrodz(guild, k, nowi);
  await log(guild, 'ogolne', 'Konkurs - Reroll', [ui.row('Nagroda', ui.code(k.prize)), ui.row('Nowi', nowi.map((id) => `<@${id}>`).join(' '))]);
  return { k, nowi };
}

// ───────────── PRZYCISKI ─────────────
async function handle(i) {
  const [, akcja, code] = i.customId.split(':');
  const k = await Konkurs.findOne({ guildId: i.guildId, code }).lean();
  if (!k) return i.reply(ui.notice('Tego konkursu **już nie ma**.', 'err'));
  if (akcja === 'info') {
    const jest = k.entrants.includes(i.user.id);
    const szansa = jest ? Math.min(100, (k.winners / k.entrants.length) * 100) : 0;
    return i.reply(ui.notice(jest ? `**Jesteś w grze!** Twoja szansa: ${ui.code(`${szansa.toFixed(szansa < 10 ? 1 : 0)}%`)} (${ui.code(k.entrants.length)} osób).` : '**Nie bierzesz** jeszcze udziału - kliknij __Dołącz Do Konkursu__!', 'info', 'Konkurs'));
  }
  if (akcja !== 'dolacz') return null;
  if (k.status !== 'active' || k.endAt <= new Date()) return i.reply(ui.notice('Ten konkurs **już się skończył**!', 'err'));
  if (await require('./blacklist.js').czyNaLiscie(i.guildId, i.user.id)) return i.reply(ui.notice(config.texts.errors.blacklisted, 'err'));
  const wypisz = k.entrants.includes(i.user.id);
  await Konkurs.updateOne({ _id: k._id, status: 'active' }, wypisz ? { $pull: { entrants: i.user.id } } : { $addToSet: { entrants: i.user.id } });
  odswiezKarte(i.guild, code);
  return i.reply(ui.notice(wypisz ? '**Wypisałeś się** z konkursu. Zmienisz zdanie? Kliknij __jeszcze raz__!' : '**Jesteś w grze!** Trzymamy kciuki!', wypisz ? 'info' : 'ok', 'Konkurs'));
}

// co minutę: konkursy, którym minął czas (także te, które skończyły się, gdy bot był wyłączony)
async function tick(guild) {
  const lista = await Konkurs.find({ guildId: guild.id, status: 'active', endAt: { $lte: new Date() } }, { code: 1 }).limit(5).lean();
  for (const k of lista) await zakoncz(guild, k.code).catch((err) => console.error('⚠️ Konkurs:', err.message));
}

const opisKasy = (ile) => (ile ? kasa.pelna(ile) : '');

module.exports = { name: 'konkursy', prefix: 'ks', handle, tick, start, zakoncz, reroll, opisKasy };
