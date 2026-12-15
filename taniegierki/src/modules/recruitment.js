// 🎮 TanieGierki︲REKRUTACJA: panel ze stanowiskami w pigułkach (otwiera/zamyka admin) → „Złóż Podanie” (stanowisko z listy +
// pytania) → ticket rekrutacji z głosowaniem zespołu (Za / Przeciw) i decyzją: Przyjmij (ranga sama, sprzedawca od razu z limitem)
// albo Odrzuć z powodem (PV + przerwa przed kolejnym podaniem).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const tickets = require('./tickets.js');
const { Application, Guild, Ticket } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const R = config.recruitment;
const DZIEN = 24 * 60 * 60 * 1000;
const stanowisko = (id) => R.positions.find((p) => p.id === id);
const otwarte = async (guildId) => {
  const zamkniete = (await Guild.findOne({ guildId }, { recruitmentClosed: 1 }).lean())?.recruitmentClosed || [];
  return R.positions.filter((p) => !zamkniete.includes(p.id));
};

async function panelRekrutacji(guild) {
  const lista = await otwarte(guild.id);
  return ui.panel({
    title: 'Rekrutacja',
    blocks: [
      [
        ui.quote(`**Chcesz dołączyć** do zespołu ${ui.marka()}? **Ogarniasz** gierki i __lubisz pomagać__? Szukamy właśnie **Ciebie**!`, e('pencil')),
        ui.quote(`**Szukamy:** ${lista.length ? lista.map((p) => ui.code(p.name)).join(' . ') : ui.code('Rekrutacja zamknięta')}`),
        '',
        ui.cta(lista.length ? `**Kliknij** przycisk __**poniżej**__ - odpowiedz szczerze, a __administracja__ odpisze w tickecie.` : '**Zajrzyj** tu __później__ - stanowiska otwierają się co jakiś czas!'),
      ].join('\n'),
    ],
    rows: ui.stack(ui.button('rk:apply', 'Kliknij, aby złożyć podanie!', e('pencil'), 'gray', !lista.length)),
    banner: 'rekrutacja',
    footer: 'Rekrutacja',
  });
}
registry.register('recruitment', panelRekrutacji);

tickets.rejestrujTyp('rekrutacja', {
  label: 'Rekrutacja',
  title: 'Podanie Do Zespołu',
  emoji: 'pencil',
  chEmoji: '💼',
  category: 'tkRekrutacja',
  ping: ['admin'],
  kto: (member) => ids.isAdmin(member),
  powitanie: '**Dzięki** za podanie! __Administracja__ przejrzy je i **odezwie się tutaj** - możesz dopisać coś o sobie.',
  bloki: async (t) => {
    const a = await Application.findById(t.refId).lean();
    if (!a) return [];
    return [
      [
        ui.sekcja(e('chart'), 'Głosowanie Zespołu:'),
        ui.li(`**Za:** ${ui.code(a.votesYes.length)} ${ui.code('Przeciw:')} ${ui.code(a.votesNo.length)}`),
        ui.li(`**Status:** ${ui.code({ pending: 'Czeka na decyzję', accepted: 'Przyjęty', rejected: 'Odrzucony' }[a.status])}`),
      ].join('\n'),
    ];
  },
  przyciski: async (t) => {
    const a = await Application.findById(t.refId).lean();
    if (a?.status !== 'pending') return [];
    return [
      ui.buttons(ui.button('rk:za', 'Za', e('like')), ui.button('rk:przeciw', 'Przeciw', e('dislike'))),
      ui.buttons(ui.button('rk:przyjmij', 'Przyjmij Do Zespołu', e('heart')), ui.button('rk:odrzuc', 'Odrzuć', e('no'))),
    ];
  },
});

async function przyjmij(i, t, a, limitGr) {
  const p = stanowisko(a.position);
  const member = await i.guild.members.fetch(a.userId).catch(() => null);
  if (!member) return i.reply(ui.notice('Tej osoby **nie ma już** na serwerze.', 'err'));
  if (i.isModalSubmit()) await i.deferReply({ flags: ui.EPH });
  else await i.deferUpdate();
  if (p.role === 'seller') await require('../services/sellers.js').dodaj(i.guild, member, limitGr, i.user.id);
  else {
    const rola = ids.roleId(i.guildId, p.role);
    if (rola) await member.roles.add(rola, 'Rekrutacja').catch(() => {});
  }
  a.set({ status: 'accepted', decidedBy: i.user.id });
  await a.save();
  await tickets.odswiezPodsumowanie(i.guild, t);
  await i.channel.send(ui.info([ui.quote(`**Witamy w zespole!** <@${a.userId}> dołącza jako ${ui.code(p.name)}${limitGr ? ` z limitem ${ui.code(ui.zl(limitGr))}` : ''}!`, e('party'))], { top: `<@${a.userId}>`, mentions: { users: [a.userId] }, footer: 'Rekrutacja' }));
  await member.send(ui.panel({ title: 'Rekrutacja', small: true, blocks: [ui.quote(`**Gratulacje!** Zostałeś przyjęty na ${ui.code(p.name)} w ${ui.marka()}!`, e('party')), ui.cta(`Zajrzyj na ${ids.channelMention(i.guildId, 'staffChat', 'chat zespołu')} - __witamy na pokładzie__!`)], footer: 'Rekrutacja' })).catch(() => {});
  await log(i.guild, 'ogolne', 'Przyjęty Do Zespołu', [ui.row('Osoba', kto(member.user)), ui.row('Stanowisko', ui.code(p.name)), ui.row('Głosy', ui.code(`${a.votesYes.length} za • ${a.votesNo.length} przeciw`)), ui.row('Decyzja', `<@${i.user.id}>`)], { user: member.user });
  if (i.isModalSubmit()) await i.editReply(ui.forEdit(ui.notice('**Przyjęto!**', 'ok')));
  return tickets.zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: `Przyjęty: ${p.name}`, delaySec: 10 * 60 });
}

async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (akcja === 'apply') {
    const { czyNaLiscie } = require('./blacklist.js');
    if (await czyNaLiscie(i.guildId, i.user.id)) return i.reply(ui.notice(config.texts.errors.blacklisted, 'err'));
    const czeka = await Application.findOne({ guildId: i.guildId, userId: i.user.id, status: 'pending' }).lean();
    if (czeka) return i.reply(ui.notice(`**Już masz** podanie w trakcie${czeka.channelId ? ` 👉 <#${czeka.channelId}>` : ''} - __poczekaj__ na decyzję!`, 'err'));
    const ost = await Application.findOne({ guildId: i.guildId, userId: i.user.id, status: 'rejected' }).sort({ updatedAt: -1 }).lean();
    if (ost && ost.updatedAt.getTime() + R.cooldownDays * DZIEN > Date.now()) return i.reply(ui.notice(ui.fill(config.texts.errors.cooldown, { kiedy: ui.ts((ost.updatedAt.getTime() + R.cooldownDays * DZIEN) / 1000) }), 'err'));
    const lista = (await otwarte(i.guildId)).filter((p) => !(ids.roleId(i.guildId, p.role) && i.member.roles.cache.has(ids.roleId(i.guildId, p.role))));
    if (!lista.length) return i.reply(ui.notice('**Brak wolnych** stanowisk dla Ciebie - zajrzyj __później__!', 'info', 'Rekrutacja'));
    if (!ids.categoryId(i.guildId, 'tkRekrutacja')) return i.reply(ui.notice(config.texts.errors.notSetup, 'err'));
    return i.showModal(
      ui.modal('rk:podanieM', 'Podanie Do Zespołu', [
        { id: 'stanowisko', label: 'Na jakie stanowisko?', type: 'select', options: lista.map((p) => ({ label: p.name, value: p.id, emoji: e(p.emoji) })) },
        ...R.questions.slice(0, 4),
      ]),
    );
  }
  if (akcja === 'podanieM') {
    const p = stanowisko(ui.wartosc(i, 'stanowisko'));
    if (!p || !(await otwarte(i.guildId)).some((x) => x.id === p.id)) return i.reply(ui.notice('To stanowisko jest **już zamknięte**!', 'err'));
    await i.deferReply({ flags: ui.EPH });
    const answers = R.questions.slice(0, 4).map((q) => ({ label: q.label, value: ui.wartosc(i, q.id) }));
    const a = await Application.create({ guildId: i.guildId, code: ui.losowyKod(8).toUpperCase(), userId: i.user.id, position: p.id, answers });
    const { channel } = await tickets.utworz(i.guild, i.user, 'rekrutacja', { refId: String(a._id), answers: [{ label: 'Stanowisko', value: p.name }, ...answers] });
    await Application.updateOne({ _id: a._id }, { channelId: channel.id });
    await log(i.guild, 'ogolne', 'Nowe Podanie', [ui.row('Osoba', kto(i.user)), ui.row('Stanowisko', ui.code(p.name)), ui.row('Ticket', `<#${channel.id}>`)], { user: i.user });
    return i.editReply(ui.forEdit(ui.notice(`**Podanie wysłane!** Czekaj na odpowiedź __tutaj__ <#${channel.id}>`, 'ok', 'Rekrutacja')));
  }
  // przyciski w tickecie rekrutacji
  const t = await Ticket.findOne({ channelId: i.channelId, status: 'open', type: 'rekrutacja' });
  const a = t && (await Application.findById(t.refId));
  if (!t || !a) return i.reply(ui.notice('Tego podania **już nie ma**.', 'err'));
  if (a.status !== 'pending') return i.reply(ui.notice('To podanie jest **już rozpatrzone**.', 'err'));
  if (akcja === 'za' || akcja === 'przeciw') {
    if (!ids.isStaff(i.member) || i.user.id === a.userId) return i.reply(ui.notice(config.texts.errors.noStaff, 'err'));
    const [dodaj, zabierz] = akcja === 'za' ? ['votesYes', 'votesNo'] : ['votesNo', 'votesYes'];
    const juz = a[dodaj].includes(i.user.id);
    a[dodaj] = juz ? a[dodaj].filter((x) => x !== i.user.id) : [...a[dodaj], i.user.id];
    a[zabierz] = a[zabierz].filter((x) => x !== i.user.id);
    await a.save();
    await tickets.odswiezPodsumowanie(i.guild, t);
    return i.reply(ui.notice(juz ? '**Głos cofnięty.**' : `**Zagłosowałeś** ${akcja === 'za' ? '__za__' : '__przeciw__'}!`, 'ok', 'Głosowanie'));
  }
  if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'przyjmij') {
    if (stanowisko(a.position)?.role === 'seller') return i.showModal(ui.modal('rk:przyjmijM', 'Przyjmij Sprzedawcę', [{ id: 'limit', label: 'Limit sprzedawcy (zł)', placeholder: 'np. 30', max: 6 }]));
    return przyjmij(i, t, a, 0);
  }
  if (akcja === 'przyjmijM') {
    const gr = ui.grosze(ui.wartosc(i, 'limit'));
    if (!gr || gr < 100) return i.reply(ui.notice('Ups - limit wpisz jak __30__.', 'err'));
    return przyjmij(i, t, a, gr);
  }
  if (akcja === 'odrzuc') return i.showModal(ui.modal('rk:odrzucM', 'Odrzuć Podanie', [{ id: 'powod', label: 'Powód (klient go zobaczy)', style: 'paragraph', max: 300 }]));
  if (akcja === 'odrzucM') {
    const powod = ui.wartosc(i, 'powod');
    a.set({ status: 'rejected', decidedBy: i.user.id, reason: powod });
    await a.save();
    await i.reply(ui.notice('**Odrzucono** - osoba dostała info na PV.', 'ok'));
    await tickets.odswiezPodsumowanie(i.guild, t);
    const u = await i.client.users.fetch(a.userId).catch(() => null);
    if (u) await u.send(ui.panel({ title: 'Rekrutacja', small: true, blocks: [ui.quote(`Tym razem **się nie udało** - Twoje podanie na ${ui.code(stanowisko(a.position)?.name || a.position)} zostało __odrzucone__.`, e('no')), ui.cta(`**Powód:** ${ui.code(powod)} • nowe podanie za ${ui.code(`${R.cooldownDays} dni`)}`)], footer: 'Rekrutacja' })).catch(() => {});
    await log(i.guild, 'ogolne', 'Podanie Odrzucone', [ui.row('Osoba', `<@${a.userId}>`), ui.row('Powód', ui.code(powod)), ui.row('Decyzja', `<@${i.user.id}>`)]);
    return tickets.zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: `Podanie odrzucone: ${powod}`, delaySec: 60 });
  }
  return null;
}

module.exports = { name: 'rekrutacja', prefix: 'rk', handle };
