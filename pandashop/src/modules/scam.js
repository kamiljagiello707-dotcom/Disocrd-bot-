// 🐼 PandaShop︲ZGŁOŚ OSZUSTA (przycisk na panelu #oszusci): okienko (kto, co się stało, na ile, screeny) → ticket „Zgłoszenie”
// z przyciskami Przyjmij (→ karta na #oszusci + ranga Oszust, dowody idą razem) / Odrzuć. Zgłaszający dostaje odpowiedź na PV.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const tickets = require('./tickets.js');
const proofy = require('../services/proofy.js');
const { ScamReport, Ticket } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const STATUS = { open: 'Sprawdzamy', accepted: 'Przyjęte - dodany do oszustów', rejected: 'Odrzucone' };

tickets.rejestrujTyp('oszust', {
  label: 'Zgłoszenie Oszusta',
  title: 'Zgłoszenie Oszusta',
  emoji: 'warn',
  chEmoji: '🚨',
  category: 'tkOszust',
  powitanie: '**Dorzuć tutaj** resztę __screenów i nagrań__ - zespół **sprawdzi** zgłoszenie i da Ci znać!',
  bloki: async (t) => {
    const r = await ScamReport.findById(t.refId).lean();
    if (!r) return [];
    return [[ui.sekcja(e('shield'), 'Status Zgłoszenia:'), ui.li(`**Status:** ${ui.code(STATUS[r.status])}`), r.proofs?.length ? ui.li(`**Dowody:** ${proofy.linki(r.proofs)}`) : null].filter(Boolean).join('\n')];
  },
  przyciski: async (t) => {
    const r = await ScamReport.findById(t.refId).lean();
    return r?.status === 'open' ? [ui.button('os:ok', 'Przyjmij Zgłoszenie', e('ok')), ui.button('os:nie', 'Odrzuć Zgłoszenie', e('no'))] : [];
  },
});

const czysteId = (txt) => {
  const id = String(txt || '').replace(/[<@!>\s]/g, '');
  return ids.SNOWFLAKE.test(id) ? id : null;
};

// okienko zgłoszenia (przycisk na #oszusci albo „Zgłoś Oszusta” w menu ticketów)
async function pokazZgloszenie(i) {
  const blokada = await tickets.blokada(i, 'oszust');
  if (blokada) return i.reply(ui.notice(blokada, 'err'));
  return i.showModal(
      ui.modal('os:zglosM', 'Zgłoś Oszusta', [
        { id: 'kto', label: 'ID albo nick oszusta', placeholder: 'np. 123456789012345678 / nick', max: 60 },
        { id: 'co', label: 'Co się stało?', style: 'paragraph', placeholder: 'Opisz dokładnie, jak Cię oszukał...', max: 1000 },
        { id: 'kwota', label: 'Na ile Cię oszukał?', placeholder: 'np. 50 zł / 600k$ / 2 elytry', required: false, max: 40 },
        { id: 'dowody', label: 'Screeny / nagrania', type: 'file', maxValues: 10, required: false },
      ]),
    );
}

async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (akcja === 'zglos') return pokazZgloszenie(i);
  if (akcja === 'zglosM') {
    const kto = ui.wartosc(i, 'kto');
    const suspectId = czysteId(kto);
    if (suspectId === i.user.id) return i.reply(ui.notice('Nie możesz zgłosić **samego siebie**!', 'err'));
    await i.deferReply({ flags: ui.EPH });
    const code = ui.losowyKod(8).toUpperCase();
    const proofs = await proofy.zapisz(i.guild, 'Dowody - Zgłoszenie Oszusta', [ui.row('ID Zgłoszenia', ui.code(code)), ui.row('Zgłasza', `<@${i.user.id}>`), ui.row('Oszust', suspectId ? `<@${suspectId}>` : ui.code(kto))], ui.pliki(i, 'dowody'), { user: i.user });
    const r = await ScamReport.create({ guildId: i.guildId, code, reporterId: i.user.id, suspectId, suspectTag: suspectId ? '' : kto, description: ui.wartosc(i, 'co'), amountText: ui.wartosc(i, 'kwota'), proofs });
    let channel;
    try {
      ({ channel } = await tickets.utworz(i.guild, i.user, 'oszust', {
        refId: String(r._id),
        answers: [
          { label: 'ID Zgłoszenia', value: code },
          { label: 'Oszust', value: suspectId || kto },
          { label: 'Co się stało?', value: r.description },
          { label: 'Na Ile Oszukał', value: r.amountText || 'Nie podano' },
          { label: 'Dowody', value: proofs.length ? `${proofs.length} plików` : 'W tickecie' },
        ],
      }));
    } catch (err) {
      await ScamReport.deleteOne({ _id: r._id });
      throw err;
    }
    await log(i.guild, 'kary', 'Zgłoszenie Oszusta', [ui.row('Zgłasza', `<@${i.user.id}>`), ui.row('Oszust', suspectId ? `<@${suspectId}>` : ui.code(kto)), ui.row('Ticket', `<#${channel.id}>`)], { user: i.user });
    return i.editReply(ui.forEdit(ui.notice(`**Zgłoszenie przyjęte!** Czekamy na Ciebie __tutaj__ <#${channel.id}>`, 'ok', 'Zgłoś Oszusta')));
  }
  // decyzja zespołu
  const t = await Ticket.findOne({ channelId: i.channelId, status: 'open', type: 'oszust' });
  const r = t && (await ScamReport.findById(t.refId));
  if (!t || !r) return i.reply(ui.notice('Tego zgłoszenia **już nie ma**.', 'err'));
  if (!ids.isStaff(i.member)) return i.reply(ui.notice(config.texts.errors.noStaff, 'err'));
  if (r.status !== 'open') return i.reply(ui.notice('To zgłoszenie **jest już rozpatrzone**.', 'err'));
  if (akcja === 'ok') {
    if (!r.suspectId) return i.showModal(ui.modal('os:okM', 'Przyjmij Zgłoszenie', [{ id: 'id', label: 'ID oszusta', placeholder: '123456789012345678', min: 17, max: 20 }]));
    return przyjmij(i, t, r, r.suspectId);
  }
  if (akcja === 'okM') {
    const id = czysteId(ui.wartosc(i, 'id'));
    if (!id) return i.reply(ui.notice('To **nie wygląda** na ID!', 'err'));
    return przyjmij(i, t, r, id);
  }
  if (akcja === 'nie') return i.showModal(ui.modal('os:nieM', 'Odrzuć Zgłoszenie', [{ id: 'powod', label: 'Powód odrzucenia', style: 'paragraph', max: 300 }]));
  if (akcja === 'nieM') {
    const powod = ui.wartosc(i, 'powod');
    r.set({ status: 'rejected', decidedBy: i.user.id });
    await r.save();
    await i.reply(ui.notice('**Odrzucono** - zgłaszający dostał info na PV.', 'ok'));
    await tickets.odswiezPodsumowanie(i.guild, t);
    const u = await i.client.users.fetch(r.reporterId).catch(() => null);
    if (u) await u.send(ui.panel({ title: 'Zgłoszenie Oszusta', small: true, blocks: [ui.quote(`Twoje zgłoszenie ${ui.code(r.code)} zostało __odrzucone__.`, e('no')), ui.cta(`**Powód:** ${ui.code(powod)}`)], footer: 'Zgłoś Oszusta' })).catch(() => {});
    await log(i.guild, 'kary', 'Zgłoszenie Odrzucone', [ui.row('ID', ui.code(r.code)), ui.row('Powód', ui.code(powod)), ui.row('Decyzja', `<@${i.user.id}>`)]);
    return tickets.zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: `Zgłoszenie odrzucone: ${powod}`, delaySec: 30 });
  }
  return null;
}

async function przyjmij(i, t, r, suspectId) {
  if (i.isModalSubmit()) await i.deferReply({ flags: ui.EPH });
  else await i.deferUpdate();
  r.set({ status: 'accepted', decidedBy: i.user.id, suspectId });
  await r.save();
  const user = await i.client.users.fetch(suspectId).catch(() => null);
  await require('./blacklist.js').dodaj(i.guild, {
    kind: 'oszust',
    userId: suspectId,
    tag: user?.username || r.suspectTag,
    reason: `${r.description}`.slice(0, 300) + (r.amountText ? ` (na ${r.amountText})` : ''),
    gotowe: r.proofs || [],
    addedBy: i.user.id,
    addedByTag: i.user.username,
    source: 'zgloszenie',
  });
  await tickets.odswiezPodsumowanie(i.guild, t);
  registry.refreshSoon(i.guild, 'scam');
  const u = await i.client.users.fetch(r.reporterId).catch(() => null);
  if (u) await u.send(ui.panel({ title: 'Zgłoszenie Oszusta', small: true, blocks: [ui.quote(`**Dzięki!** Zgłoszenie ${ui.code(r.code)} __przyjęte__ - oszust ląduje na **liście oszustów**.`, e('ok'))], footer: 'Zgłoś Oszusta' })).catch(() => {});
  await log(i.guild, 'kary', 'Zgłoszenie Przyjęte', [ui.row('ID', ui.code(r.code)), ui.row('Oszust', `<@${suspectId}>`), ui.row('Decyzja', `<@${i.user.id}>`)]);
  if (i.isModalSubmit()) await i.editReply(ui.forEdit(ui.notice('**Przyjęte** - oszust dodany.', 'ok')));
  return tickets.zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: 'Zgłoszenie przyjęte - oszust dodany', delaySec: 60 });
}

module.exports = { name: 'oszusci', prefix: 'os', handle, pokazZgloszenie };
