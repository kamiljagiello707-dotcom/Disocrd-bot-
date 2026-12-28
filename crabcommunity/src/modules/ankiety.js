// 🦀 CrabCommunity︲ANKIETY (#ankiety): karta z pytaniem i menu do głosowania (głos można zmienić), wyniki na żywo i koniec liczony od daty w bazie.
// Nową ankietę dodaje moderacja: /ankieta albo Panel Administracji.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const { naGore } = require('./pings.js');
const { Poll } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const A = config.polls;
const TX = config.texts.polls;
const MIN = 60 * 1000;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const glosy = (n) => ui.odm(n, 'głos', 'głosy', 'głosów');
const razem = (p) => p.options.reduce((s, o) => s + o.votes.length, 0);

function karta(p) {
  const koniec = p.status === 'ended';
  const suma = razem(p);
  const max = Math.max(...p.options.map((o) => o.votes.length));
  const wiersz = (o) => ui.li(`**${ui.doslownie(o.label)}** - ${ui.code(glosy(o.votes.length))}${suma ? ` ${ui.code(`${Math.round((o.votes.length / suma) * 100)}%`)}` : ''}`, e(koniec && max && o.votes.length === max ? 'topka' : 'strzalki'));
  return ui.panel({
    title: koniec ? 'Wyniki Ankiety' : TX.title,
    blocks: [[ui.sekcja(e('ankieta'), ui.doslownie(p.question)), ...p.options.map(wiersz), '', ui.row(koniec ? 'Koniec Był' : 'Koniec', koniec ? ui.ts(p.endAt, 'f') : `${ui.ts(p.endAt, 'f')} (${ui.ts(p.endAt)})`, e('zegar'))].join('\n')],
    rows: [
      koniec ? null : ui.select(`an:glos:${p._id}`, TX.placeholder, p.options.map((o, n) => ({ label: o.label, value: String(n) }))),
      ui.buttons(ui.button(`an:ile:${p._id}`, `Oddano ${glosy(suma)}!`, e('osoby'), 'gray', true)),
    ],
    banner: 'polls',
    ...naGore(p.guildId, 'pingPolls'),
  });
}
async function odswiez(guild, p) {
  const ch = await guild.channels.fetch(p.channelId).catch(() => null);
  const msg = ch && p.messageId && (await ch.messages.fetch(p.messageId).catch(() => null));
  if (msg) await ui.edytuj(msg, karta(p)).catch((err) => console.error('⚠️ Ankieta:', err.message));
  return msg;
}
const czeka = new Set();
function odswiezZaChwile(guild, id) {
  if (czeka.has(id)) return;
  czeka.add(id);
  setTimeout(async () => {
    czeka.delete(id);
    const p = await Poll.findOne({ _id: id, status: 'open' }).lean().catch(() => null);
    if (p) await odswiez(guild, p);
  }, 2500).unref?.();
}

// → { p } albo { stop: dlaczego nie }
async function start(guild, { question, options, czas }, byId) {
  const pytanie = ui.tnij(ui.clean(question), 200);
  const lista = [...new Set(String(options || '').split('\n').map((x) => ui.tnij(ui.clean(x), 80)).filter(Boolean))];
  const ms = ui.czas(czas);
  if (!pytanie || lista.length < 2 || lista.length > A.maxOptions) return { stop: ui.fill(TX.bad, { max: ui.code(A.maxOptions) }) };
  if (!ms) return { stop: `**Czas** wpisz tak: ${ui.code('24h')} albo ${ui.code('3d')}.` };
  if (ms < A.minMinutes * MIN || ms > A.maxDays * 24 * 60 * MIN) return { stop: `**Ankieta** może trwać od ${ui.code(`${A.minMinutes} min`)} do ${ui.code(ui.odm(A.maxDays, 'dnia', 'dni', 'dni'))}.` };
  const id = ids.channelId(guild.id, 'polls');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) return { stop: config.texts.errors.notSetup };
  const p = await Poll.create({ guildId: guild.id, channelId: ch.id, userId: byId, question: pytanie, options: lista.map((label) => ({ label, votes: [] })), endAt: new Date(Date.now() + ms) });
  try {
    p.messageId = (await ch.send(karta(p.toObject()))).id;
    await p.save();
  } catch (err) {
    await Poll.deleteOne({ _id: p._id });
    throw err;
  }
  await log(guild, 'serwer', 'Nowa Ankieta', [ui.row('Pytanie', ui.code(pytanie), e('ankieta')), ui.row('Koniec', ui.ts(p.endAt, 'f'), e('zegar')), ui.row('Dodaje', `<@${byId}>`, e('osoba'))]);
  return { p };
}
async function zakoncz(guild, id) {
  const p = await Poll.findOneAndUpdate({ _id: id, guildId: guild.id, status: 'open' }, { status: 'ended', endAt: new Date() }, { returnDocument: 'after' }).lean();
  if (p) await odswiez(guild, p);
  return p;
}

async function widok(guild) {
  const lista = await Poll.find({ guildId: guild.id, status: 'open' }).sort({ endAt: 1 }).limit(25).lean();
  return ui.panel({
    title: 'Ankiety',
    blocks: [lista.length ? lista.slice(0, 10).map((p) => ui.li(`**${ui.doslownie(ui.tnij(p.question, 60))}** - ${ui.code(glosy(razem(p)))}, koniec ${ui.ts(p.endAt)}`)).join('\n') : ui.quote('**Nie ma** teraz żadnej __ankiety__.', e('info'))],
    rows: [lista.length ? ui.select('an:end', 'Zakończ Ankietę Teraz!', lista.map((p) => ({ label: ui.tnij(p.question, 90), value: String(p._id) }))) : null, ui.buttons(ui.button('an:new', 'Nowa Ankieta', e('plus')))],
    ephemeral: true,
  });
}
const okienko = () =>
  ui.modal('an:newM', 'Nowa Ankieta', [
    { id: 'question', label: 'Pytanie', placeholder: 'np. W co gramy w piątek?', max: 200 },
    { id: 'options', label: 'Odpowiedzi', description: 'Każda w nowej linii', style: 'paragraph', placeholder: 'Minecraft\nFortnite\nCS2', max: 900 },
    { id: 'czas', label: 'Jak Długo?', placeholder: 'np. 24h albo 3d', value: '24h', max: 12 },
  ]);

async function glosuj(i, id) {
  if (ids.maRole(i.member, ['blacklisted', 'scammer'])) return i.reply(ODP(config.texts.errors.blacklisted, 'err'));
  const n = Number(i.values[0]);
  const trwa = { _id: id, guildId: i.guildId, status: 'open', endAt: { $gt: new Date() }, [`options.${n}`]: { $exists: true } };
  // stary głos znika i nowy wpada w jednym zapisie – jedna osoba ma zawsze najwyżej jeden głos
  const p = await Poll.findOneAndUpdate(
    trwa,
    [{ $set: { options: { $map: { input: { $range: [0, { $size: '$options' }] }, as: 'n', in: { $let: { vars: { o: { $arrayElemAt: ['$options', '$$n'] } }, in: { label: '$$o.label', votes: { $concatArrays: [{ $setDifference: ['$$o.votes', [i.user.id]] }, { $cond: [{ $eq: ['$$n', n] }, [i.user.id], []] }] } } } } } } } }],
    { returnDocument: 'after', updatePipeline: true },
  ).lean();
  if (!p) return i.reply(ODP(TX.ended, 'info'));
  odswiezZaChwile(i.guild, id);
  return i.reply(ODP(ui.fill(TX.voted, { option: ui.doslownie(p.options[n].label) })));
}
async function handle(i) {
  const [, akcja, id] = i.customId.split(':');
  if (akcja === 'glos') return glosuj(i, id);
  if (!ids.isMod(i.member)) return i.reply(ODP(config.texts.errors.noMod, 'err'));
  if (akcja === 'new') return i.showModal(okienko());
  if (akcja === 'newM') {
    await i.deferReply({ flags: ui.EPH });
    const w = await start(i.guild, { question: ui.wartosc(i, 'question'), options: ui.wartosc(i, 'options'), czas: ui.wartosc(i, 'czas') }, i.user.id);
    return i.editReply(ui.forReply(w.stop ? ODP(w.stop, 'err') : ODP(ui.fill(TX.sent, { channel: `<#${w.p.channelId}>` }))));
  }
  if (akcja === 'end') {
    await i.deferUpdate();
    await zakoncz(i.guild, i.values[0]);
    return i.editReply(ui.forEdit(await widok(i.guild)));
  }
  return null;
}
async function tick(guild) {
  for (const p of await Poll.find({ guildId: guild.id, status: 'open', endAt: { $lte: new Date() } }, { _id: 1 }).limit(5).lean()) await zakoncz(guild, p._id);
}

module.exports = { name: 'ankiety', prefix: 'an', handle, tick, widok, okienko };
