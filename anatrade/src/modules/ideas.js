// 💧 Anatrade™︲PROPOZYCJE (#propozycje): przycisk → okienko (tytuł i opis) → karta z głosami za i przeciw. Panel zawsze wraca na dół kanału.
// Jedna osoba = jeden głos (drugie kliknięcie go cofa). Decyzję podejmuje administracja: Panel Admina → Propozycje – autor dostaje PV.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const { Idea, Counter } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const TX = config.texts.ideas;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);
const STATUS = { accepted: 'Przyjęta', rejected: 'Odrzucona' };
const ROZPATRZONA = 'Ta propozycja jest już **rozpatrzona**.';

registry.register('ideas', async () =>
  ui.staly({ title: TX.title, blocks: [ui.zaczepka(TX, 'pomysl')], rows: [ui.buttons(ui.button('pr:new', TX.button, e('olowek')))], banner: 'ideas', footer: 'Propozycje' }),
);

// rows: własne przyciski (podgląd dla administracji)
async function karta(client, p, { rows, ephemeral = false } = {}) {
  const user = await client.users.fetch(p.userId).catch(() => null);
  const po = p.status !== 'open';
  const dane = [ui.row('Autor', `<@${p.userId}>`, e('osoba')), ui.row('Tytuł', ui.code(p.title), e('pomysl')), ui.row('Opis', ui.code(p.text), e('czat'))].join('\n');
  const decyzja = [ui.row('Status', ui.code(STATUS[p.status]), e(p.status === 'accepted' ? 'tak' : 'nie')), p.answer ? ui.row('Odpowiedź', ui.code(p.answer), e('olowek')) : null].filter(Boolean).join('\n');
  return ui.panel({
    title: 'Propozycja',
    blocks: [{ text: dane, thumbnail: user?.displayAvatarURL({ size: 256 }) }, ...(po ? ['sep', decyzja] : [])],
    rows: rows || [ui.buttons(ui.button(`pr:yes:${p._id}`, `Za ${p.yes.length}`, e('kciuk'), 'gray', po), ui.button(`pr:no:${p._id}`, `Przeciw ${p.no.length}`, e('kciuk_dol'), 'gray', po))],
    color: { accepted: ui.KOLORY.ok, rejected: ui.KOLORY.err }[p.status],
    banner: 'ideas',
    footer: `Propozycja #${p.number}`,
    ephemeral,
  });
}

// ───────────── NOWA PROPOZYCJA ─────────────
async function nowa(i) {
  const ost = ids.isAdmin(i.member) ? null : await Idea.findOne({ guildId: i.guildId, userId: i.user.id }, { createdAt: 1 }).sort({ createdAt: -1 }).lean();
  const od = ost ? ost.createdAt.getTime() + config.ideas.cooldownH * 60 * 60 * 1000 : 0;
  if (od > Date.now()) return i.reply(ODP(ui.fill(config.texts.errors.cooldown, { when: ui.ts(od / 1000) }), 'err'));
  return i.showModal(
    ui.modal('pr:form', 'Dodaj Propozycję', [
      { id: 'title', label: 'Tytuł', placeholder: 'np. Kaska na nowym trybie', min: 3, max: 80 },
      { id: 'text', label: 'Opis', style: 'paragraph', placeholder: 'np. dużo osób tam gra, a nikt jeszcze nie sprzedaje', min: 10, max: 900 },
    ]),
  );
}
async function dodaj(i) {
  const id = ids.channelId(i.guildId, 'ideas');
  const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
  if (!ch) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
  const title = ui.clean(ui.wartosc(i, 'title'));
  const text = ui.clean(ui.wartosc(i, 'text'));
  if (!title || !text) return i.reply(ODP('**Uzupełnij** tytuł i __opis__.', 'err'));
  await i.deferReply({ flags: ui.EPH });
  const p = await Idea.create({ guildId: i.guildId, number: await Counter.nastepny(`${i.guildId}:idea`), userId: i.user.id, title, text, channelId: ch.id });
  const msg = await ch.send(await karta(i.client, p)).catch(async (err) => {
    await Idea.deleteOne({ _id: p._id });
    throw err;
  });
  await Idea.updateOne({ _id: p._id }, { messageId: msg.id });
  sticky.poWiadomosci(ch, 'ideas', 1500);
  registry.refreshSoon(i.guild, 'admin');
  await log(i.guild, 'ogolne', `Propozycja #${p.number}`, [ui.row('Autor', kto(i.user), e('osoba')), ui.row('Tytuł', ui.code(title), e('pomysl')), ui.row('Wiadomość', msg.url, e('link'))], { user: i.user });
  return i.editReply(ui.forEdit(ODP('**Dzięki** za pomysł! Teraz __głosują__ inni.')));
}

// ───────────── GŁOSY ─────────────
async function glos(i, id, za) {
  const [moje, drugie] = za ? ['yes', 'no'] : ['no', 'yes'];
  const filtr = { _id: id, guildId: i.guildId, status: 'open' };
  if (await Idea.exists({ ...filtr, userId: i.user.id })) return i.reply(ODP('Na **swoją** propozycję __nie zagłosujesz__.', 'err'));
  const cofniety = await Idea.findOneAndUpdate({ ...filtr, [moje]: i.user.id }, { $pull: { [moje]: i.user.id } }, { new: true }).lean();
  const p = cofniety || (await Idea.findOneAndUpdate(filtr, { $addToSet: { [moje]: i.user.id }, $pull: { [drugie]: i.user.id } }, { new: true }).lean());
  return p ? i.update(ui.forEdit(await karta(i.client, p))) : i.reply(ODP(ROZPATRZONA, 'info'));
}

// ───────────── DECYZJA (Panel Admina → Propozycje) ─────────────
async function widokAdmina(guildId) {
  const lista = await Idea.find({ guildId, status: 'open' }).sort({ createdAt: 1 }).limit(100).lean();
  if (!lista.length) return ODP('**Nie ma** teraz propozycji do __rozpatrzenia__.', 'info', 'Propozycje');
  lista.sort((a, b) => b.yes.length - b.no.length - (a.yes.length - a.no.length)); // najpierw te, które podobają się najbardziej
  return ui.panel({
    title: 'Propozycje',
    blocks: [ui.zaczepka({ body: `**Czeka** tu ${ui.code(ui.odm(lista.length, 'propozycja', 'propozycje', 'propozycji'))}.`, cta: '**Wybierz** propozycję, którą chcesz __rozpatrzyć__, poniżej!' }, 'pomysl')],
    rows: [ui.select('pr:pick', 'Wybierz propozycję...', lista.slice(0, 25).map((p) => ({ label: `${ui.tnij(p.title, 70)} (za ${p.yes.length}, przeciw ${p.no.length})`, value: String(p._id), plain: true })))],
    ephemeral: true,
    footer: 'Panel Admina',
  });
}
async function decyzja(i, id, status) {
  const answer = ui.clean(ui.wartosc(i, 'answer'));
  const p = await Idea.findOneAndUpdate({ _id: id, guildId: i.guildId, status: 'open' }, { status, answer, decidedBy: i.user.id }, { new: true }).lean();
  if (!p) return i.reply(ODP(ROZPATRZONA, 'info'));
  await i.deferUpdate();
  const ch = p.channelId && (await i.guild.channels.fetch(p.channelId).catch(() => null));
  const msg = ch && p.messageId && (await ch.messages.fetch(p.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(await karta(i.client, p))).catch((err) => console.error('⚠️ Karta propozycji:', err.message));
  const tytul = `Propozycja ${STATUS[status]}`;
  const wiersze = [ui.row('Tytuł', ui.code(p.title), e('pomysl')), answer ? ui.row('Odpowiedź', ui.code(answer), e('olowek')) : null];
  const autor = await i.client.users.fetch(p.userId).catch(() => null);
  await autor?.send(ui.panel({ title: tytul, small: true, blocks: [wiersze.filter(Boolean).join('\n')], rows: msg ? [ui.buttons(ui.linkButton(msg.url, 'Zobacz Propozycję', e('pomysl')))] : [], footer: 'Propozycje' })).catch(() => {});
  registry.refreshSoon(i.guild, 'admin');
  await log(i.guild, 'ogolne', tytul, [ui.row('Autor', autor ? kto(autor) : `<@${p.userId}>`, e('osoba')), ...wiersze, ui.row('Decyzja', `<@${i.user.id}>`, e('korona'))], { user: autor });
  await i.editReply(ui.forEdit(await widokAdmina(i.guildId)));
  return i.followUp(ODP(`**Propozycja** jest już __${STATUS[status].toLowerCase()}__.`));
}

async function handle(i) {
  const [, akcja, id] = i.customId.split(':');
  if (akcja === 'new') return nowa(i);
  if (akcja === 'form') return dodaj(i);
  if (akcja === 'yes' || akcja === 'no') return glos(i, id, akcja === 'yes');
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'pick') {
    const p = await Idea.findOne({ _id: i.values[0], guildId: i.guildId, status: 'open' }).lean();
    if (!p) return i.update(ui.forEdit(ODP(ROZPATRZONA, 'info')));
    return i.update(ui.forEdit(await karta(i.client, p, { ephemeral: true, rows: [ui.buttons(ui.button(`pr:ok:${p._id}`, 'Przyjmij', e('tak')), ui.button(`pr:bad:${p._id}`, 'Odrzuć', e('nie')))] })));
  }
  if (akcja === 'ok' || akcja === 'bad') return i.showModal(ui.modal(`pr:${akcja}M:${id}`, akcja === 'ok' ? 'Przyjmij Propozycję' : 'Odrzuć Propozycję', [{ id: 'answer', label: 'Odpowiedź (Opcjonalnie)', style: 'paragraph', placeholder: akcja === 'ok' ? 'np. wchodzi w przyszłym tygodniu' : 'np. za mało osób tam gra', required: false, max: 300 }]));
  if (akcja === 'okM' || akcja === 'badM') return decyzja(i, id, akcja === 'okM' ? 'accepted' : 'rejected');
  return null;
}

// ktoś pisze na kanale → panel wraca na dół; usunięta karta → propozycja znika z listy administracji
async function messageCreate(msg) {
  if (msg.guild && !msg.author?.bot && msg.channelId === ids.channelId(msg.guild.id, 'ideas')) sticky.poWiadomosci(msg.channel, 'ideas');
}
async function messageDelete(msg) {
  if (msg.guild && msg.channelId === ids.channelId(msg.guild.id, 'ideas')) await Idea.deleteOne({ guildId: msg.guild.id, messageId: msg.id, status: 'open' });
}

module.exports = { name: 'propozycje', prefix: 'pr', handle, widokAdmina, events: { messageCreate, messageDelete } };
