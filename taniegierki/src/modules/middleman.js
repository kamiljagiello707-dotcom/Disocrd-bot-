// 🎮 TanieGierki︲MIDDLEMAN: zamówienie MM (z kim, co, za ile, kto płaci prowizję) → ticket dla obu stron + ping Middlemanów,
// prowizja wg progów z configu, pasek etapów (MM klika „Następny Etap”), anulowanie, logi finansów. Kalkulator prowizji.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const tickets = require('./tickets.js');
const { MmDeal, Ticket } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const M = config.middleman;
const KTO_PLACI = { ja: 'Zamawiający', druga: 'Druga strona', pol: 'Po połowie' };

// prowizja w groszach
function prowizja(gr) {
  const zl = gr / 100;
  const prog = M.fees.find((f) => f.upTo === null || zl <= f.upTo);
  if (!prog) return 0;
  return prog.percent ? Math.ceil((gr * prog.percent) / 100) : Math.round(prog.fee * 100);
}
const progOpis = (f, i) => {
  const od = i ? M.fees[i - 1].upTo : 0;
  const zakres = f.upTo === null ? `Powyżej ${od} zł` : `${od ? `${od}-` : 'Do '}${f.upTo} zł`;
  return `> ${e('shield')} ${ui.sep()} **${zakres}** — ${ui.code(f.percent ? `${f.percent}%` : ui.kwota(f.fee))}`;
};

async function panelMiddleman(guild) {
  const zakonczone = await MmDeal.countDocuments({ guildId: guild.id, status: 'done' });
  return ui.panel({
    title: 'Middleman',
    blocks: [
      [
        ui.quote(`**Handlujesz** z kimś __spoza sklepu__? **Weź Middlemana** - trzyma towar i kasę, dopóki **obie strony** nie dostaną swojego!`, e('shield')),
        '',
        ...M.fees.map(progOpis),
        '',
        ...M.steps.map((s, n) => ui.li(`${ui.code(`${n + 1}.`)} ${s}`)),
        '',
        ui.row('Zakończone Transakcje', ui.code(zakonczone)),
        '',
        ui.cta('**Kliknij** przycisk __**poniżej**__ - druga strona musi być **na serwerze**.'),
      ].join('\n'),
    ],
    rows: [ui.buttons(ui.button('mm:zamow', 'Zamów Middlemana', e('handshake')), ui.button('mm:kalk', 'Oblicz Prowizję', e('money')))],
    banner: 'middleman',
    footer: 'Middleman',
  });
}
registry.register('middleman', panelMiddleman);

tickets.rejestrujTyp('mm', {
  label: 'Middleman',
  title: 'Transakcja Z Middlemanem',
  emoji: 'shield',
  chEmoji: '🛡️',
  category: 'tkMm',
  ping: ['mm'],
  kto: (member) => ids.isMM(member),
  powitanie: '**Middleman** zaraz przejmie ticket. **Nic nie wysyłajcie** sobie nawzajem - wszystko idzie __przez MM__!',
  bloki: async (t) => {
    const d = await MmDeal.findById(t.refId).lean();
    if (!d) return [];
    return [
      [
        ui.sekcja(e('handshake'), 'Przebieg Transakcji:'),
        ui.li(`**Strony:** <@${d.userA}> ${ui.code('×')} <@${d.userB}>`),
        ui.li(`**Wartość:** ${ui.code(ui.zl(d.valueGr))} ${ui.code(`prowizja ${ui.zl(d.feeGr)}`)}`),
        ui.li(`**Etap:** ${ui.code(`${d.step}/${M.steps.length}`)} ${ui.code(ui.pasek(d.step / M.steps.length, M.steps.length * 2))}`),
        ui.li(`**Teraz:** ${ui.code(d.status === 'cancelled' ? 'Anulowana' : d.step >= M.steps.length ? 'Zakończona' : M.steps[d.step])}`),
      ].join('\n'),
    ];
  },
  przyciski: async (t) => {
    const d = await MmDeal.findById(t.refId).lean();
    return d?.status === 'open' ? [ui.button('mm:krok', 'Następny Etap', e('ok')), ui.button('mm:anuluj', 'Anuluj Transakcję', e('no'))] : [];
  },
});

async function drugaStrona(guild, tekst) {
  const id = tekst.replace(/[<@!>]/g, '').trim();
  if (ids.SNOWFLAKE.test(id)) return guild.members.fetch(id).catch(() => null);
  const lista = await guild.members.search({ query: id.slice(0, 32), limit: 5 }).catch(() => null);
  return lista?.find((m) => [m.user.username, m.displayName].some((n) => n?.toLowerCase() === id.toLowerCase())) || (lista?.size === 1 ? lista.first() : null);
}

async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (akcja === 'kalk') return i.showModal(ui.modal('mm:kalkM', 'Prowizja Middlemana', [{ id: 'kwota', label: 'Wartość transakcji (zł)', placeholder: 'np. 150', max: 10 }]));
  if (akcja === 'kalkM') {
    const gr = ui.grosze(ui.wartosc(i, 'kwota'));
    if (!gr) return i.reply(ui.notice('Ups - wartość wpisz jak __150__ albo __149.99__.', 'err'));
    const f = prowizja(gr);
    return i.reply(ui.panel({ title: 'Prowizja Middlemana', blocks: [[ui.row('Wartość', ui.code(ui.zl(gr))), ui.row('Prowizja MM', ui.code(ui.zl(f))), ui.row('Po Połowie', ui.code(`${ui.zl(Math.ceil(f / 2))} na osobę`))].join('\n')], ephemeral: true, footer: 'Middleman' }));
  }
  if (akcja === 'zamow') {
    const { czyNaLiscie } = require('./blacklist.js');
    if (await czyNaLiscie(i.guildId, i.user.id)) return i.reply(ui.notice(config.texts.errors.blacklisted, 'err'));
    if (!ids.categoryId(i.guildId, 'tkMm')) return i.reply(ui.notice(config.texts.errors.notSetup, 'err'));
    return i.showModal(
      ui.modal('mm:zamowM', 'Zamów Middlemana', [
        { id: 'kto', label: 'Druga strona (ID albo nick)', placeholder: 'np. 123456789012345678', max: 40 },
        { id: 'co', label: 'Co wymieniacie?', style: 'paragraph', placeholder: 'np. Konto Fortnite za 120 zł BLIK', max: 300 },
        { id: 'wartosc', label: 'Wartość transakcji (zł)', placeholder: 'np. 120', max: 10 },
        { id: 'placi', label: 'Kto płaci prowizję?', type: 'select', options: Object.entries(KTO_PLACI).map(([value, label]) => ({ label, value, emoji: e('money') })) },
      ]),
    );
  }
  if (akcja === 'zamowM') {
    const gr = ui.grosze(ui.wartosc(i, 'wartosc'));
    if (!gr) return i.reply(ui.notice('Ups - wartość wpisz jak __120__.', 'err'));
    await i.deferReply({ flags: ui.EPH });
    const b = await drugaStrona(i.guild, ui.wartosc(i, 'kto'));
    if (!b || b.user.bot) return i.editReply(ui.forEdit(ui.notice('Nie znalazłem **drugiej strony** na serwerze - podaj jej __ID__ (PPM → Kopiuj ID).', 'err')));
    if (b.id === i.user.id) return i.editReply(ui.forEdit(ui.notice('Nie handlujesz **sam ze sobą** 😄', 'err')));
    const { czyNaLiscie } = require('./blacklist.js');
    if (await czyNaLiscie(i.guildId, b.id)) return i.editReply(ui.forEdit(ui.notice(`<@${b.id}> jest na **__Black Liście__** - **nie handluj** z tą osobą!`, 'err')));
    const fee = prowizja(gr);
    const placi = ui.wartosc(i, 'placi') || 'ja';
    const d = await MmDeal.create({ guildId: i.guildId, code: ui.losowyKod(8).toUpperCase(), userA: i.user.id, userB: b.id, what: ui.wartosc(i, 'co'), valueGr: gr, feeGr: fee });
    const { channel, ticket } = await tickets.utworz(i.guild, i.user, 'mm', {
      refId: String(d._id),
      members: [b.id],
      answers: [
        { label: 'ID Transakcji', value: d.code },
        { label: 'Druga Strona', value: `${b.user.username} (${b.id})` },
        { label: 'Co wymieniacie?', value: d.what },
        { label: 'Kto Płaci Prowizję', value: KTO_PLACI[placi] },
      ],
    });
    await MmDeal.updateOne({ _id: d._id }, { channelId: channel.id });
    await channel.send(ui.info([ui.quote(`<@${b.id}> **zostałeś dodany** do transakcji z <@${i.user.id}> - __poczekajcie__ na Middlemana!`, e('handshake'))], { top: `<@${b.id}>`, mentions: { users: [b.id] }, footer: 'Middleman' }));
    await log(i.guild, 'tickety', 'Nowa Transakcja MM', [ui.row('Strony', `<@${i.user.id}> × <@${b.id}>`), ui.row('Wartość', ui.code(ui.zl(gr))), ui.row('Prowizja', ui.code(ui.zl(fee))), ui.row('Ticket', ui.code(ticket.code))], { user: i.user });
    return i.editReply(ui.forEdit(ui.notice(`**Gotowe!** Transakcja czeka __tutaj__ <#${channel.id}>`, 'ok', 'Middleman')));
  }
  // przyciski w tickecie
  const t = await Ticket.findOne({ channelId: i.channelId, status: 'open', type: 'mm' });
  const d = t && (await MmDeal.findById(t.refId));
  if (!t || !d) return i.reply(ui.notice('Tej transakcji **już nie ma**.', 'err'));
  if (!ids.isMM(i.member)) return i.reply(ui.notice('To tylko dla **__Middlemana__**!', 'err'));
  if (d.status !== 'open') return i.reply(ui.notice('Ta transakcja jest **już zamknięta**.', 'err'));
  if (akcja === 'krok') {
    if (t.claimedBy && t.claimedBy !== i.user.id && !ids.isAdmin(i.member)) return i.reply(ui.notice(`Transakcję prowadzi <@${t.claimedBy}>!`, 'err'));
    if (!t.claimedBy) {
      t.claimedBy = i.user.id;
      t.lastStaffAt = new Date();
      await t.save();
    }
    const opis = M.steps[d.step];
    d.step += 1;
    d.mmId = i.user.id;
    if (d.step >= M.steps.length) d.status = 'done';
    await d.save();
    await i.deferUpdate();
    await tickets.odswiezPodsumowanie(i.guild, t);
    await i.channel.send(ui.info([ui.quote(`**Etap ${d.step}/${M.steps.length}:** ${opis}`, e('ok'))], { footer: 'Middleman' }));
    if (d.status === 'done') {
      await i.channel.send(ui.info([ui.quote(`**Transakcja zakończona!** Dzięki za skorzystanie z __Middlemana__ ${ui.marka()}!`, e('party')), ui.cta('Ticket **zamknie się sam** za chwilę - zostawcie __LC__!')], { footer: 'Middleman' }));
      await log(i.guild, 'finanse', 'Transakcja MM Zakończona', [ui.row('Strony', `<@${d.userA}> × <@${d.userB}>`), ui.row('Wartość', ui.code(ui.zl(d.valueGr))), ui.row('Prowizja', ui.code(ui.zl(d.feeGr))), ui.row('Middleman', `<@${i.user.id}>`)]);
      registry.refreshSoon(i.guild, 'middleman');
      return tickets.zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: 'Transakcja MM zakończona', delaySec: 10 * 60 });
    }
    return null;
  }
  if (akcja === 'anuluj') return i.showModal(ui.modal('mm:anulujM', 'Anuluj Transakcję', [{ id: 'powod', label: 'Powód', style: 'paragraph', max: 300 }]));
  if (akcja === 'anulujM') {
    const powod = ui.wartosc(i, 'powod');
    d.status = 'cancelled';
    await d.save();
    await i.reply(ui.notice('**Anulowano.**', 'ok'));
    await tickets.odswiezPodsumowanie(i.guild, t);
    await log(i.guild, 'finanse', 'Transakcja MM Anulowana', [ui.row('Strony', `<@${d.userA}> × <@${d.userB}>`), ui.row('Powód', ui.code(powod)), ui.row('Middleman', `<@${i.user.id}>`)]);
    return tickets.zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: `Transakcja anulowana: ${powod}`, delaySec: 60 });
  }
  return null;
}

module.exports = { name: 'middleman', prefix: 'mm', handle, prowizja };
