// 🎮 TanieGierki︲ZGŁOŚ OSZUSTA: formularz (kto, co się stało, kwota, dowody) → ticket „Oszust” dla zespołu
// z przyciskami Przyjmij (→ osoba ląduje na black liście z kartą) / Odrzuć. Zgłaszający dostaje odpowiedź na PV.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const tickets = require('./tickets.js');
const { ScamReport, Ticket } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;

async function panelOszustow(guild) {
  const przyjete = await ScamReport.countDocuments({ guildId: guild.id, status: 'accepted' });
  return ui.panel({
    title: 'Zgłoś Oszusta',
    blocks: [
      [
        ui.quote(`**Ktoś Cię oszukał** przy handlu? **Zgłoś go** - sprawdzimy dowody i wrzucimy go na __Black Listę__, żeby **nikt więcej** się nie nabrał!`, e('shield')),
        '',
        ui.row('Przyjęte Zgłoszenia', ui.code(przyjete)),
        '',
        ui.cta(`**Kliknij** przycisk __**poniżej**__ - przygotuj **ID oszusta** i **screeny**. Fałszywe zgłoszenie = __ostrzeżenie__!`),
      ].join('\n'),
    ],
    rows: ui.stack(ui.button('os:zglos', 'Kliknij, aby zgłosić oszusta!', e('warn'))),
    banner: 'oszusci',
    footer: 'Zgłoś Oszusta',
  });
}
registry.register('scam', panelOszustow);

tickets.rejestrujTyp('oszust', {
  label: 'Zgłoszenie Oszusta',
  title: 'Zgłoszenie Oszusta',
  emoji: 'warn',
  chEmoji: '🚨',
  category: 'tkOszust',
  powitanie: '**Wrzuć tutaj** wszystkie __screeny i dowody__ - zespół **sprawdzi** zgłoszenie i da znać!',
  bloki: async (t) => {
    const r = await ScamReport.findById(t.refId).lean();
    return r ? [[ui.sekcja(e('shield'), 'Status Zgłoszenia:'), ui.li(`**Status:** ${ui.code({ open: 'Sprawdzamy', accepted: 'Przyjęte - na Black Liście', rejected: 'Odrzucone' }[r.status])}`)].join('\n')] : [];
  },
  przyciski: async (t) => {
    const r = await ScamReport.findById(t.refId).lean();
    return r?.status === 'open' ? [ui.button('os:ok', 'Przyjmij Zgłoszenie', e('ok')), ui.button('os:nie', 'Odrzuć Zgłoszenie', e('no'))] : [];
  },
});

async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (akcja === 'zglos') {
    if (!ids.categoryId(i.guildId, 'tkOszust')) return i.reply(ui.notice(config.texts.errors.notSetup, 'err'));
    return i.showModal(
      ui.modal('os:zglosM', 'Zgłoś Oszusta', [
        { id: 'kto', label: 'ID albo nick oszusta', placeholder: 'np. 123456789012345678 / nick', max: 60 },
        { id: 'co', label: 'Co się stało?', style: 'paragraph', placeholder: 'Opisz dokładnie, jak Cię oszukał...', max: 1000 },
        { id: 'kwota', label: 'Na ile Cię oszukał? (zł)', placeholder: 'np. 50', required: false, max: 10 },
        { id: 'dowod', label: 'Dowody (link do screenów)', placeholder: 'https://... (albo wrzucisz je w tickecie)', required: false, max: 400 },
      ]),
    );
  }
  if (akcja === 'zglosM') {
    const kto = ui.wartosc(i, 'kto');
    const suspectId = /^\d{17,20}$/.test(kto.replace(/[<@!>]/g, '')) ? kto.replace(/[<@!>]/g, '') : null;
    if (suspectId === i.user.id) return i.reply(ui.notice('Nie możesz zgłosić **samego siebie**!', 'err'));
    await i.deferReply({ flags: ui.EPH });
    const code = ui.losowyKod(8).toUpperCase();
    const r = await ScamReport.create({ guildId: i.guildId, code, reporterId: i.user.id, suspectId, suspectTag: suspectId ? '' : kto, description: ui.wartosc(i, 'co'), amountGr: ui.grosze(ui.wartosc(i, 'kwota')) || 0, proof: ui.wartosc(i, 'dowod') });
    const { channel } = await tickets.utworz(i.guild, i.user, 'oszust', {
      refId: String(r._id),
      answers: [
        { label: 'ID Zgłoszenia', value: code },
        { label: 'Oszust', value: suspectId ? `${suspectId}` : kto },
        { label: 'Co się stało?', value: r.description },
        { label: 'Kwota', value: r.amountGr ? ui.zl(r.amountGr) : 'Nie podano' },
        { label: 'Dowody', value: r.proof || 'W tickecie' },
      ],
    });
    await log(i.guild, 'kary', 'Zgłoszenie Oszusta', [ui.row('Zgłasza', `<@${i.user.id}>`), ui.row('Oszust', suspectId ? `<@${suspectId}>` : ui.code(kto)), ui.row('Ticket', `<#${channel.id}>`)], { user: i.user });
    return i.editReply(ui.forEdit(ui.notice(`**Zgłoszenie przyjęte!** Wrzuć dowody __tutaj__ <#${channel.id}>`, 'ok', 'Zgłoś Oszusta')));
  }
  // decyzja zespołu
  const t = await Ticket.findOne({ channelId: i.channelId, status: 'open', type: 'oszust' });
  const r = t && (await ScamReport.findById(t.refId));
  if (!t || !r) return i.reply(ui.notice('Tego zgłoszenia **już nie ma**.', 'err'));
  if (!ids.isStaff(i.member)) return i.reply(ui.notice(config.texts.errors.noStaff, 'err'));
  if (r.status !== 'open') return i.reply(ui.notice('To zgłoszenie **jest już rozpatrzone**.', 'err'));
  if (akcja === 'ok') {
    if (!r.suspectId) return i.showModal(ui.modal('os:okM', 'Przyjmij Zgłoszenie', [{ id: 'id', label: 'ID oszusta (do Black Listy)', placeholder: '123456789012345678', min: 17, max: 20 }]));
    return przyjmij(i, t, r, r.suspectId);
  }
  if (akcja === 'okM') {
    const id = ui.wartosc(i, 'id').replace(/\D/g, '');
    if (!ids.SNOWFLAKE.test(id)) return i.reply(ui.notice('To **nie wygląda** na ID!', 'err'));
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
  await require('./blacklist.js').dodaj(i.guild, { userId: suspectId, tag: r.suspectTag, reason: `Oszustwo (zgłoszenie ${r.code})${r.amountGr ? ` na ${ui.zl(r.amountGr)}` : ''}`, proof: r.proof || `Ticket ${t.code}`, addedBy: i.user.id, source: 'oszust' });
  await tickets.odswiezPodsumowanie(i.guild, t);
  registry.refreshSoon(i.guild, 'scam');
  const u = await i.client.users.fetch(r.reporterId).catch(() => null);
  if (u) await u.send(ui.panel({ title: 'Zgłoszenie Oszusta', small: true, blocks: [ui.quote(`**Dzięki!** Zgłoszenie ${ui.code(r.code)} __przyjęte__ - oszust jest na **Black Liście**.`, e('ok'))], footer: 'Zgłoś Oszusta' })).catch(() => {});
  await log(i.guild, 'kary', 'Zgłoszenie Przyjęte', [ui.row('ID', ui.code(r.code)), ui.row('Oszust', `<@${suspectId}>`), ui.row('Decyzja', `<@${i.user.id}>`)]);
  if (i.isModalSubmit()) await i.editReply(ui.forEdit(ui.notice('**Przyjęte** - oszust na black liście.', 'ok')));
  return tickets.zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: 'Zgłoszenie przyjęte - oszust na Black Liście', delaySec: 60 });
}

module.exports = { name: 'oszusci', prefix: 'os', handle };
