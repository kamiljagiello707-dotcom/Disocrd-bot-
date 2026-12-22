// 💧 FastBuy™︲REPORT A SCAMMER: okienko (kto, dane kontaktowe, kwota, opis, dowody) → ticket z sekcją „Scammer Information”
// → weryfikator: Confirm Scammer (wpis na #scammers + ping Scam Alerts) albo Reject Report. Zgłaszający dostaje odpowiedź na PV.
// Telefon, konto i linki widzi tylko obsługa – publicznie idzie nick, powód i (za zgodą weryfikatora) dowody.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const proofy = require('../services/proofy.js');
const listy = require('../services/lists.js');
const identity = require('../services/identity.js');
const tickets = require('./tickets.js');
const { ScamReport, Ticket } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);

const okienko = (kogo = '') =>
  ui.modal('sc:form', 'Report A Scammer', [
    { id: 'who', label: "Scammer's Discord ID Or Username", placeholder: 'e.g. 123456789012345678 or @colaq', value: kogo, max: 100 },
    { id: 'contacts', label: 'Phone, Bank Account Or Links (Optional)', placeholder: 'e.g. +48 123 456 789, vinted.pl/member/1', required: false, max: 300 },
    { id: 'amount', label: 'How Much Did You Lose? (Optional)', placeholder: `e.g. 50 ${config.currency}`, required: false, max: 40 },
    { id: 'description', label: 'What Happened?', style: 'paragraph', placeholder: 'Please describe the situation in detail', max: 1000 },
    { id: 'proofs', label: 'Evidence', type: 'file', maxValues: 10 },
  ]);

tickets.rejestrujTyp('report', {
  pokaz: (i, pre) => i.showModal(okienko(pre.who)),
  bloki: async (t, guild) => {
    const r = t.refId && (await ScamReport.findById(t.refId).lean());
    if (!r) return [];
    const user = r.suspectId ? await guild.client.users.fetch(r.suspectId).catch(() => null) : null;
    const znane = await listy.historia(guild, { id: r.suspectId, keys: r.keys, refId: r._id });
    return [
      {
        text: [
          ui.sekcja(e('pirate'), 'Scammer Information:'),
          ui.row('Person', listy.osoba({ userId: r.suspectId, tag: user?.username || r.suspectTag })),
          r.suspectId ? ui.row('User ID', ui.code(r.suspectId)) : null,
          user ? ui.row('Account Created', ui.ts(user.createdTimestamp / 1000, 'D')) : null,
          r.contacts ? ui.row('Contact Details', ui.code(r.contacts)) : null,
          r.amount ? ui.row('Amount Lost', ui.code(r.amount)) : null,
          ui.row('Description', ui.code(ui.tnij(r.description, 800))),
          r.proofs.length ? ui.row('Evidence', proofy.linki(r.proofs)) : null,
        ].filter(Boolean).join('\n'),
        thumbnail: user?.displayAvatarURL({ size: 256 }) || undefined,
      },
      ...(znane.length ? [[ui.sekcja(e('list'), 'Our Records:'), ...znane].join('\n')] : []),
    ];
  },
  przyciski: async (t) => {
    const r = t.refId && (await ScamReport.findById(t.refId, { status: 1 }).lean());
    return r?.status === 'open' ? [ui.button('sc:ok', 'Confirm Scammer', e('ok')), ui.button('sc:no', 'Reject Report', e('no'))] : [];
  },
  // ticket zamknięty bez decyzji → zgłoszenie nie wisi w „Open Reports”
  poZamknieciu: (t) => ScamReport.updateOne({ _id: t.refId, status: 'open' }, { status: 'rejected', reason: 'Ticket closed' }),
});

async function zlozony(i) {
  const v = (id) => ui.clean(ui.wartosc(i, id));
  const who = v('who');
  const w = await tickets.zalozZFormularza(i, 'report', async () => {
    const { id, user } = await identity.znajdzWTekscie(i.guild, who);
    if (id === i.user.id) return { stop: 'You **cannot report** __yourself__.' };
    const proofs = await proofy.zapisz(i.guild, 'Scam Report Evidence', [ui.row('Reported By', kto(i.user)), ui.row('Person', listy.osoba({ userId: id, tag: user?.username || who }))], ui.pliki(i, 'proofs'), { user: i.user });
    const r = await ScamReport.create({
      guildId: i.guildId, code: ui.losowyKod(8).toUpperCase(), reporterId: i.user.id, suspectId: id, suspectTag: user?.username || who, contacts: v('contacts'),
      keys: identity.kluczeOsoby({ id, tag: user?.username, tekst: [who, v('contacts')].join(',') }), description: v('description'), amount: v('amount'), proofs,
    });
    return { refId: String(r._id), cofnij: () => ScamReport.deleteOne({ _id: r._id }) };
  });
  if (!w) return null;
  return log(i.guild, 'checki', 'Scam Report Submitted', [ui.row('Reported By', kto(i.user)), ui.row('Person', ui.code(who)), ui.row('Ticket', `<#${w.channel.id}>`)], { user: i.user });
}

// wspólny koniec: status, wiadomość na tickecie, PV, log, zamknięcie
async function decyzja(i, t, r, { status, reason, tresc, ikona }) {
  r.set({ status, reason, decidedBy: i.user.id });
  await r.save();
  await tickets.odswiezPodsumowanie(i.guild, t);
  await i.channel.send(ui.info([ui.quote(tresc, e(ikona)), '', ui.row('Reason', ui.code(reason))], { title: 'Scam Report', footer: 'Scam Report', top: `<@${t.userId}>`, mentions: { users: [t.userId] } }));
  const u = await i.client.users.fetch(r.reporterId).catch(() => null);
  if (u) await u.send(ui.panel({ title: 'Scam Report', small: true, blocks: [ui.zaczepka({ body: tresc }, ikona, ui.row('Person', ui.code(r.suspectTag || r.suspectId)), ui.row('Reason', ui.code(reason)))], footer: 'Scam Report' })).catch(() => {});
  await log(i.guild, 'checki', status === 'accepted' ? 'Scam Report Confirmed' : 'Scam Report Rejected', [ui.row('Person', listy.osoba({ userId: r.suspectId, tag: r.suspectTag })), ui.row('Reason', ui.code(reason)), ui.row('Reported By', `<@${r.reporterId}>`), ui.row('Decision By', `<@${i.user.id}>`), ui.row('Ticket ID', ui.code(t.code))]);
  return tickets.zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: status === 'accepted' ? 'Report confirmed' : `Report rejected: ${reason}`, delaySec: 60 });
}

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (akcja === 'new') return tickets.pokazFormularz(i, 'report');
  if (akcja === 'form') return zlozony(i);

  // decyzje – tylko weryfikator
  if (!ids.isVerifier(i.member)) return i.reply(ODP(config.texts.errors.noVerifier, 'err'));
  const t = await Ticket.findOne({ channelId: i.channelId, status: 'open', type: 'report' });
  const r = t?.refId && (await ScamReport.findById(t.refId));
  if (!r) return i.reply(ODP('This ticket is **already closed**.', 'err'));
  if (r.status !== 'open') return i.reply(ODP('This report has **already been reviewed**.', 'err'));
  if (r.reporterId === i.user.id) return i.reply(ODP('You cannot review your **own** report.', 'err'));
  if (tickets.cudzy(i.member, t)) return i.reply(ODP(`This ticket is **handled** by <@${t.claimedBy}>.`, 'err', 'Ticket Claimed'));

  if (akcja === 'ok')
    return i.showModal(
      ui.modal('sc:okM', 'Confirm Scammer', [
        { id: 'who', label: "Scammer's Discord ID Or Username", value: r.suspectId || r.suspectTag, max: 100 },
        { id: 'reason', label: 'Reason (Public)', style: 'paragraph', placeholder: 'e.g. Took the payment and blocked the buyer', max: 400 },
        { id: 'evidence', label: "Show The Reporter's Evidence Publicly?", type: 'select', options: [{ label: 'Yes', value: 'yes', default: true }, { label: 'No', value: 'no' }] },
      ]),
    );
  if (akcja === 'no') return i.showModal(ui.modal('sc:noM', 'Reject Report', [{ id: 'reason', label: 'Reason', style: 'paragraph', placeholder: 'e.g. The evidence is insufficient', max: 300 }]));

  const reason = ui.clean(ui.wartosc(i, 'reason'));
  if (akcja === 'okM') {
    await i.deferReply({ flags: ui.EPH });
    const who = ui.clean(ui.wartosc(i, 'who'));
    const { id, user } = await identity.znajdzWTekscie(i.guild, who);
    const zakaz = await listy.nieWolno(i.guild, id);
    if (zakaz) return i.editReply(ui.forEdit(ODP(zakaz, 'err')));
    const tag = user?.username || identity.publicznie(who);
    r.set({ suspectId: id, suspectTag: user?.username || who });
    await listy.dodaj(i.guild, 'scammer', { userId: id, tag, tekst: [who, r.contacts].join(','), reason, proofs: ui.wartosc(i, 'evidence') === 'no' ? [] : r.proofs, byId: i.user.id, source: 'report', refId: String(r._id) });
    await i.editReply(ui.forEdit(ODP('**Report confirmed.** The person is now on the __scammers list__.', 'ok', 'Scam Report')));
    return decyzja(i, t, r, { status: 'accepted', reason, ikona: 'ok', tresc: '**Your report** has been __confirmed__. The person is now on our **scammers list**.' });
  }
  if (akcja === 'noM') {
    await i.reply(ODP('**Report rejected.**', 'ok', 'Scam Report'));
    return decyzja(i, t, r, { status: 'rejected', reason, ikona: 'no', tresc: '**Your report** has been __rejected__.' });
  }
  return null;
}

module.exports = { name: 'zgłoszenia', prefix: 'sc', handle };
