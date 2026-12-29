// 🌴 BeachShop︲PROPOZYCJE (#propozycje): panel zawsze na dole → okienko → karta z głosami 👍 / 👎 (jedna osoba = jeden głos, można go zmienić albo cofnąć).
// Administracja klika „Decyzja”: karta pokazuje odpowiedź, głosowanie się kończy, a autor dostaje PV.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const { Proposal, Counter } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const TX = config.texts.proposals;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const DECYZJE = { accepted: ['Przyjęta', 'tak'], rejected: ['Odrzucona', 'nie'] };

registry.register('proposals', async (guild) => {
  const ile = (status) => Proposal.countDocuments({ guildId: guild.id, ...(status ? { status } : {}) });
  const [razem, przyjete, czekaja] = await Promise.all([ile(), ile('accepted'), ile('open')]);
  const wiersze = [
    ui.row('Głosuje', 'cały __serwer__', e('osoby')),
    razem ? ui.row('Wszystkie', ui.code(razem), e('zarowka')) : null,
    przyjete ? ui.row('Przyjęte', ui.code(przyjete), e('tak')) : null,
    czekaja ? ui.row('Czekają Na Głosy', ui.code(czekaja), e('kciuk')) : null,
  ];
  return ui.panel({ title: TX.title, blocks: ui.uklad(TX, 'zarowka', { tytul: TX.info, wiersze }), rows: [ui.buttons(ui.button('pp:new', TX.button, e('olowek')))], banner: 'proposals', footer: TX.title });
});

function karta(p, user) {
  const koniec = DECYZJE[p.status];
  const glos = (id, n, ikona) => ui.button(`pp:${id}`, String(n), e(ikona), 'gray', Boolean(koniec));
  return ui.panel({
    title: `Propozycja #${p.number}`,
    blocks: [
      { text: [ui.row('Autor', `<@${p.userId}>`, e('osoba')), ui.row('Propozycja', ui.gruby(p.text), e('zarowka'))].join('\n'), thumbnail: user?.displayAvatarURL({ size: 256 }) },
      ...(koniec ? ['sep', [ui.row('Decyzja', ui.code(koniec[0]), e(koniec[1])), p.answer ? ui.row('Odpowiedź', ui.code(p.answer), e('czat')) : null].filter(Boolean).join('\n')] : []),
    ],
    rows: [ui.buttons(glos('up', p.up.length, 'kciuk'), glos('down', p.down.length, 'kciuk_dol'), koniec ? null : ui.button('pp:decide', 'Decyzja', e('ustawienia')))],
    footer: TX.title,
  });
}

async function nowa(i) {
  const id = ids.channelId(i.guildId, 'proposals');
  const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
  if (!ch) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
  const text = ui.clean(ui.wartosc(i, 'text'));
  if (text.length < 5) return i.reply(ODP('**Napisz** trochę __więcej__.', 'err'));
  await i.deferReply({ flags: ui.EPH });
  const number = await Counter.nastepny(`${i.guildId}:proposal`);
  const p = await Proposal.create({ guildId: i.guildId, number, userId: i.user.id, text, channelId: ch.id });
  const msg = await ch.send(karta(p, i.user));
  await Proposal.updateOne({ _id: p._id }, { messageId: msg.id });
  sticky.poWiadomosci(ch, 'proposals', 1500);
  await log(i.guild, 'serwer', `Propozycja #${number}`, [ui.row('Autor', kto(i.user), e('osoba')), ui.row('Propozycja', ui.code(text), e('zarowka')), ui.row('Wiadomość', msg.url, e('link'))], { user: i.user });
  return i.editReply(ui.forReply(ODP('**Dzięki!** Twoja __propozycja__ już zbiera **głosy**.')));
}
async function odmowa(i) {
  if (ids.maRole(i.member, ['blacklisted', 'scammer'])) return config.texts.errors.blacklisted;
  const ost = await Proposal.findOne({ guildId: i.guildId, userId: i.user.id }).sort({ createdAt: -1 }).lean();
  const od = ost ? ost.createdAt.getTime() + config.proposals.cooldownMin * 60 * 1000 : 0;
  return od > Date.now() && !ids.isAdmin(i.member) ? ui.fill(config.texts.errors.cooldown, { when: ui.ts(od / 1000) }) : null;
}
// ten sam głos drugi raz = cofnięty (jedno zapytanie, więc dwa kliknięcia naraz niczego nie zepsują)
async function glosuj(i, p, strona) {
  const druga = strona === 'up' ? 'down' : 'up';
  const byl = p[strona].includes(i.user.id);
  const nowy = await Proposal.findOneAndUpdate({ _id: p._id, status: 'open' }, byl ? { $pull: { [strona]: i.user.id } } : { $addToSet: { [strona]: i.user.id }, $pull: { [druga]: i.user.id } }, { returnDocument: 'after' }).lean();
  if (!nowy) return i.reply(ODP('**Głosowanie** jest już __zakończone__.', 'info'));
  return i.update(ui.forEdit(karta(nowy, await i.client.users.fetch(p.userId).catch(() => null))));
}
async function decyzja(i, p) {
  const status = DECYZJE[ui.wartosc(i, 'status')] ? ui.wartosc(i, 'status') : 'accepted';
  const nowy = await Proposal.findOneAndUpdate({ _id: p._id, status: 'open' }, { status, answer: ui.clean(ui.wartosc(i, 'answer')), decidedBy: i.user.id }, { returnDocument: 'after' }).lean();
  if (!nowy) return i.reply(ODP('**Decyzja** już __zapadła__.', 'info'));
  const autor = await i.client.users.fetch(p.userId).catch(() => null);
  await i.update(ui.forEdit(karta(nowy, autor)));
  const [nazwa, ikona] = DECYZJE[status];
  const wiersze = [ui.row('Propozycja', ui.code(ui.tnij(p.text, 300)), e('zarowka')), ui.row('Decyzja', ui.code(nazwa), e(ikona)), nowy.answer ? ui.row('Odpowiedź', ui.code(nowy.answer), e('czat')) : null].filter(Boolean);
  await autor?.send(ui.panel({ title: 'Decyzja W Sprawie Propozycji', blocks: [wiersze.join('\n')], footer: TX.title })).catch(() => {});
  return log(i.guild, 'serwer', `Propozycja #${p.number}`, [...wiersze, ui.row('Decyduje', `<@${i.user.id}>`, e('korona'))], { user: i.user });
}

async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (akcja === 'new' || akcja === 'newM') {
    const stop = await odmowa(i);
    if (stop) return i.reply(ODP(stop, 'err'));
    return akcja === 'newM' ? nowa(i) : i.showModal(ui.modal('pp:newM', 'Twoja Propozycja', [{ id: 'text', label: 'Co Dodać Albo Zmienić?', style: 'paragraph', placeholder: 'np. dodajcie klucze do Minecrafta', min: 5, max: 600 }]));
  }
  const p = await Proposal.findOne({ guildId: i.guildId, messageId: i.message?.id }).lean();
  if (!p) return i.reply(ODP(config.texts.errors.old, 'info'));
  if (akcja === 'up' || akcja === 'down') return ids.maRole(i.member, ['blacklisted', 'scammer']) ? i.reply(ODP(config.texts.errors.blacklisted, 'err')) : glosuj(i, p, akcja);
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'decideM') return decyzja(i, p);
  if (akcja !== 'decide') return null;
  return i.showModal(ui.modal('pp:decideM', `Propozycja #${p.number}`, [
    { id: 'status', label: 'Decyzja', type: 'select', options: Object.entries(DECYZJE).map(([value, [label, ikona]], n) => ({ value, label, emoji: e(ikona), default: !n })) },
    { id: 'answer', label: 'Odpowiedź (Opcjonalnie)', placeholder: 'np. dodamy w tym tygodniu', required: false, max: 300 },
  ]));
}
async function messageCreate(msg) {
  if (msg.guild && !msg.author?.bot && msg.channelId === ids.channelId(msg.guild.id, 'proposals')) sticky.poWiadomosci(msg.channel, 'proposals');
}
async function messageDelete(msg) {
  if (msg.guild && msg.channelId === ids.channelId(msg.guild.id, 'proposals')) await Proposal.deleteOne({ guildId: msg.guild.id, messageId: msg.id });
}

module.exports = { name: 'propozycje', prefix: 'pp', handle, events: { messageCreate, messageDelete } };
