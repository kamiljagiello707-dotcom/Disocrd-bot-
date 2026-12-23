// 💧 Anatrade™︲REKRUTACJA (#rekrutacja): panel ze stanowiskami (otwarte / zamknięte) → formularz pod stanowisko → prywatny ticket z podaniem.
// Jedna osoba = jedno otwarte podanie, a po odrzuceniu trzeba odczekać config.recruit.cooldownDays dni.
// Decyzja („Przyjmij Do Zespołu” / „Odrzuć Podanie”) jest w team.js. Stanowiska otwiera i zamyka administracja: Panel Admina → Rekrutacja.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const tickets = require('./tickets.js');
const ustawienia = require('../services/ustawienia.js');
const { Ticket } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const R = config.recruit;
const TX = config.texts.recruit;
const DZIEN = 24 * 60 * 60 * 1000;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const stanowisko = (guildId, id) => ustawienia.stanowiska(guildId).find((p) => p.id === id);
// „💵︲Sprzedawca - ✔︲Otwarta”
const status = (p) => `> ${ui.S(e(p.icon))}**${p.name}** - ${ui.S(e(p.open ? 'tak' : 'nie'))}**${p.open ? TX.open : TX.closed}**`;

registry.register('recruit', async (guild) => {
  const lista = ustawienia.stanowiska(guild.id);
  const otwarte = lista.filter((p) => p.open);
  return ui.staly({
    title: TX.title,
    blocks: [
      [
        ui.quote(TX.body, e('machanie')),
        ui.quote(TX.body2, e('ticket')),
        '',
        ...lista.flatMap((p) => [status(p), p.open && p.about ? ui.cta(p.about, e('strzalka')) : null]),
        '',
        ...(otwarte.length ? [ui.cta(TX.warn, e('uwaga')), ui.cta(TX.cta)] : [ui.cta(TX.none)]),
      ].filter((x) => x !== null).join('\n'),
    ],
    rows: [ui.select('rk:pick', otwarte.length ? TX.placeholder : TX.nonePlaceholder, otwarte.map((p) => ({ label: p.name, value: p.id, emoji: e(p.icon) })))],
    banner: 'rekrutacja',
    footer: 'Rekrutacja',
  });
});

// czemu ta osoba nie może teraz wysłać podania → tekst albo null
async function odmowa(i, p) {
  if (!p?.open) return TX.off;
  if (ids.maRole(i.member, [p.role])) return `**Masz** już rangę ${ui.code(p.name)}.`;
  const moje = { guildId: i.guildId, userId: i.user.id, type: 'rekrutacja' };
  const otwarte = await Ticket.findOne({ ...moje, status: 'open' }, { channelId: 1 }).lean();
  if (otwarte) return ui.fill(TX.has, { channel: `<#${otwarte.channelId}>` });
  const ost = await Ticket.findOne({ ...moje, status: 'closed', closeReason: 'Podanie Odrzucone' }, { closedAt: 1 }).sort({ closedAt: -1 }).lean();
  const od = ost ? ost.closedAt.getTime() + R.cooldownDays * DZIEN : 0;
  return od > Date.now() ? ui.fill(TX.wait, { when: ui.ts(od / 1000) }) : null;
}

// bez stanowiska = „Rekrutacja” wybrana w menu ticketów z poprzedniej wersji bota
tickets.rejestrujTyp('rekrutacja', { pokaz: (i, p) => (p.id ? i.showModal(ui.modal(`rk:form:${p.id}`, p.name, p.questions)) : i.reply(ODP(config.texts.errors.old, 'info'))) });

// ───────────── PANEL ADMINA → REKRUTACJA: zaznaczone = otwarte ─────────────
function widokAdmina(guildId) {
  const lista = ustawienia.stanowiska(guildId);
  return ui.panel({
    title: 'Rekrutacja',
    blocks: [[...lista.map(status), '', ui.cta('**Zaznacz** w menu __**poniżej**__ stanowiska, które mają być __otwarte__!')].join('\n')],
    rows: [ui.select('rk:set', 'Wybierz otwarte stanowiska...', lista.map((p) => ({ label: p.name, value: p.id, emoji: e(p.icon), default: p.open })), { min: 0, max: lista.length })],
    ephemeral: true,
    footer: 'Panel Admina',
  });
}

async function handle(i) {
  const [, akcja, id] = i.customId.split(':');
  if (akcja === 'pick') {
    const p = stanowisko(i.guildId, i.values[0]);
    const stop = await odmowa(i, p);
    await (stop ? i.reply(ODP(stop, 'err')) : tickets.pokazFormularz(i, 'rekrutacja', p));
    return registry.reset(i, 'recruit');
  }
  if (akcja === 'form') {
    const p = stanowisko(i.guildId, id);
    return tickets.zalozZFormularza(i, 'rekrutacja', async () => ({
      stop: await odmowa(i, p), // w trakcie pisania ktoś mógł zamknąć stanowisko
      answers: [{ label: 'Stanowisko', value: p?.name }, ...(p?.questions || []).map((q) => ({ label: q.short || q.label, value: String(ui.wartosc(i, q.id) || '').slice(0, 1000) }))],
    }));
  }
  if (akcja === 'set') {
    if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
    await i.deferUpdate();
    const przed = ustawienia.stanowiska(i.guildId);
    await ustawienia.ustaw(i.guildId, 'recruit', Object.fromEntries(przed.map((p) => [p.id, i.values.includes(p.id)])));
    const zmiany = ustawienia.stanowiska(i.guildId).filter((p, n) => p.open !== przed[n].open);
    if (zmiany.length) {
      await registry.refresh(i.guild, 'recruit');
      await log(i.guild, 'team', 'Zmiana Rekrutacji', [...zmiany.map((p) => ui.row(p.name, ui.code(p.open ? TX.open : TX.closed), e(p.icon))), ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user: i.user });
    }
    return i.editReply(ui.forEdit(widokAdmina(i.guildId)));
  }
  return null;
}

module.exports = { name: 'rekrutacja', prefix: 'rk', handle, widokAdmina };
