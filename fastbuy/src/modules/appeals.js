// 💧 FastBuy™︲APPEALS: osoba z listy (Blacklist / Scammers) widzi tylko #appeals – składa odwołanie, a administracja decyduje w tickecie:
// Accept Appeal (znika z list, wraca dostęp) albo Reject Appeal (kolejne odwołanie dopiero po X dniach).
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const proofy = require('../services/proofy.js');
const listy = require('../services/lists.js');
const tickets = require('./tickets.js');
const { ListEntry, Request, Ticket } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const DZIEN = 24 * 60 * 60 * 1000;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);
const wpisyOsoby = (guildId, userId) => ListEntry.find({ guildId, userId }).lean();

registry.register('appeals', async () => {
  const tx = config.texts.appeals;
  return ui.panel({ title: tx.title, blocks: [ui.zaczepka(tx, 'compass')], rows: [ui.buttons(ui.button('ap:new', tx.button, e('compass')))], banner: 'appeal', footer: 'Appeals' });
});

tickets.rejestrujTyp('appeal', {
  sprawdz: async (i) => {
    if (!(await wpisyOsoby(i.guildId, i.user.id)).length) return 'Your account has **no** __restrictions__.';
    const ost = await Request.findOne({ guildId: i.guildId, userId: i.user.id, kind: 'appeal' }).sort({ createdAt: -1 }).lean();
    if (ost?.status === 'open') return 'Your appeal is **already** being __reviewed__.';
    const od = ost?.status === 'rejected' ? ost.decidedAt.getTime() + config.appeals.cooldownDays * DZIEN : 0;
    return od > Date.now() ? `Your last appeal was **rejected**. You can submit another one ${ui.ts(od / 1000)}.` : null;
  },
  pokaz: (i) =>
    i.showModal(
      ui.modal('ap:form', 'Submit An Appeal', [
        { id: 'text', label: 'Why Should We Remove The Restriction?', style: 'paragraph', placeholder: 'Please describe your situation in detail', max: 1000 },
        { id: 'proofs', label: 'Evidence (Optional)', type: 'file', required: false, maxValues: 10 },
      ]),
    ),
  bloki: async (t, guild) => {
    const wpisy = await wpisyOsoby(guild.id, t.userId);
    return wpisy.map((w) => [ui.sekcja(e(listy.LISTY[w.kind].ikona), `${listy.LISTY[w.kind].nazwa}:`), ui.row('Reason', ui.code(w.reason)), ui.row('Added', ui.ts(w.createdAt, 'D')), ui.row('Added By', `<@${w.addedBy}>`), w.proofs.length ? ui.row('Evidence', proofy.linki(w.proofs)) : null].filter(Boolean).join('\n'));
  },
  przyciski: async (t) => ((await Request.exists({ _id: t.refId, status: 'open' })) ? [ui.button('ap:ok', 'Accept Appeal', e('ok')), ui.button('ap:no', 'Reject Appeal', e('no'))] : []),
  // zamknięte bez decyzji → można złożyć jeszcze raz
  poZamknieciu: (t) => Request.deleteOne({ _id: t.refId, status: 'open' }),
});

async function zlozone(i) {
  const w = await tickets.zalozZFormularza(i, 'appeal', async () => {
    const wpisy = await wpisyOsoby(i.guildId, i.user.id);
    const proofs = await proofy.zapisz(i.guild, 'Appeal Evidence', [ui.row('Person', kto(i.user))], ui.pliki(i, 'proofs'), { user: i.user });
    const r = await Request.create({ guildId: i.guildId, kind: 'appeal', userId: i.user.id, lists: wpisy.map((x) => x.kind) });
    return { answers: [{ label: 'Appeal', value: ui.wartosc(i, 'text') }], proofs, refId: String(r._id), cofnij: () => Request.deleteOne({ _id: r._id }) };
  });
  return w && log(i.guild, 'kary', 'Appeal Submitted', [ui.row('Person', kto(i.user)), ui.row('Ticket', `<#${w.channel.id}>`)], { user: i.user });
}

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (akcja === 'new') return tickets.pokazFormularz(i, 'appeal');
  if (akcja === 'form') return zlozone(i);

  const t = await Ticket.findOne({ channelId: i.channelId, status: 'open', type: 'appeal' });
  const r = t && (await Request.findById(t.refId));
  if (!r) return i.reply(ODP('This ticket is **already closed**.', 'err'));
  if (!tickets.obsluga(i.member, t) || i.user.id === t.userId) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
  if (r.status !== 'open') return i.reply(ODP('This appeal has **already been reviewed**.', 'err'));
  if (tickets.cudzy(i.member, t)) return i.reply(ODP(`This ticket is **handled** by <@${t.claimedBy}>.`, 'err', 'Ticket Claimed'));
  if (akcja === 'no') return i.showModal(ui.modal('ap:noM', 'Reject Appeal', [{ id: 'reason', label: 'Reason', style: 'paragraph', placeholder: 'e.g. The evidence is insufficient', max: 300 }]));
  if (akcja !== 'ok' && akcja !== 'noM') return null;

  const przyjete = akcja === 'ok';
  const reason = przyjete ? '' : ui.clean(ui.wartosc(i, 'reason'));
  await i.deferReply({ flags: ui.EPH });
  r.set({ status: przyjete ? 'accepted' : 'rejected', decidedBy: i.user.id, decidedAt: new Date(), reason });
  await r.save();
  if (przyjete) for (const w of await wpisyOsoby(i.guildId, t.userId)) await listy.usun(i.guild, w, { byId: i.user.id, powod: 'Appeal accepted', cicho: true });
  await tickets.odswiezPodsumowanie(i.guild, t);
  const tresc = przyjete ? '**Your appeal** has been __accepted__. Your access has been **restored**.' : '**Your appeal** has been __rejected__.';
  const wiersz = reason ? ui.row('Reason', ui.code(reason)) : null;
  await i.channel.send(ui.info([ui.zaczepka({ body: tresc }, przyjete ? 'ok' : 'no', wiersz)], { title: 'Appeal', footer: 'Appeal', top: `<@${t.userId}>`, mentions: { users: [t.userId] } }));
  const u = await i.client.users.fetch(t.userId).catch(() => null);
  if (u) await u.send(ui.panel({ title: 'Appeal', small: true, blocks: [ui.zaczepka({ body: tresc }, przyjete ? 'ok' : 'no', wiersz)], footer: 'Appeal' })).catch(() => {});
  await log(i.guild, 'kary', przyjete ? 'Appeal Accepted' : 'Appeal Rejected', [ui.row('Person', `<@${t.userId}> ${ui.code(t.userTag)}`), reason ? ui.row('Reason', ui.code(reason)) : null, ui.row('Decision By', `<@${i.user.id}>`), ui.row('Ticket ID', ui.code(t.code))]);
  await i.editReply(ui.forEdit(ODP(przyjete ? '**Appeal accepted.** The restriction has been __removed__.' : '**Appeal rejected.**', 'ok', 'Appeal')));
  return tickets.zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: przyjete ? 'Appeal accepted' : `Appeal rejected: ${reason}`, delaySec: 60 });
}

module.exports = { name: 'odwołania', prefix: 'ap', handle };
