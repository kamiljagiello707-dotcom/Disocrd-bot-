// 🛡️ SecurityMm™︲REKRUTACJA (#rekrutacja): panel ze stanowiskami (otwarte / zamknięte) → formularz pod stanowisko → prywatny ticket z podaniem.
// Jedna osoba = jedno otwarte podanie, a po odrzuceniu trzeba odczekać config.recruit.cooldownDays dni.
// Decyzja („Przyjmij Do Zespołu” / „Odrzuć Podanie”) jest w team.js. Stanowiska otwiera i zamyka administracja: Panel Admina → Rekrutacja.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const tickets = require('./tickets.js');
const pings = require('./pings.js');
const ustawienia = require('../services/ustawienia.js');
const { Ticket } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const R = config.recruit;
const TX = config.texts.recruit;
const DZIEN = 24 * 60 * 60 * 1000;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const stanowisko = (guildId, id) => ustawienia.stanowiska(guildId).find((p) => p.id === id);
// „🛡️︲Middleman - ✅︲Otwarta”
const status = (p) => `> ${ui.S(e(p.icon))}**${p.name}** - ${ui.S(e(p.open ? 'tak' : 'nie'))}**${p.open ? TX.open : TX.closed}**`;

registry.register('recruit', async (guild) => {
  const lista = ustawienia.stanowiska(guild.id);
  const otwarte = lista.filter((p) => p.open);
  return ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka({ body: TX.body, cta: otwarte.length ? TX.cta : TX.none }, 'kadra', lista.map((p) => (p.open && p.about ? `${status(p)}\n${ui.cta(p.about)}` : status(p))).join('\n'))],
    rows: [ui.select('rk:pick', otwarte.length ? TX.placeholder : TX.nonePlaceholder, otwarte.map((p) => ({ label: p.name, value: p.id, emoji: e(p.icon) })))],
    banner: 'recruit',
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
// bez stanowiska = kliknięcie w coś z poprzedniej wersji panelu
tickets.rejestrujTyp('rekrutacja', { pokaz: (i, p) => (p?.id ? i.showModal(ui.modal(`rk:form:${p.id}`, p.name, p.questions)) : i.reply(ODP(config.texts.errors.old, 'info'))) });

// ───────────── OTWARTE STANOWISKO → PING NA #rekrutacja ─────────────
// karta „Szukamy nowej osoby” znika razem z zamknięciem stanowiska, a panel wraca pod nią na dół
async function karty(guild, zmiany) {
  const id = ids.channelId(guild.id, 'recruit');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) return;
  const wyslane = { ...(ustawienia.wez(guild.id, 'recruitMsgs') || {}) };
  for (const p of zmiany) {
    const stara = wyslane[p.id] && (await ch.messages.fetch(wyslane[p.id]).catch(() => null));
    if (stara) await stara.delete().catch(() => {});
    delete wyslane[p.id];
  }
  const nowe = zmiany.filter((p) => p.open);
  if (nowe.length) {
    const nazwy = nowe.map((p) => ui.linia(e(p.icon), ui.fill(TX.ping, { name: p.name }))).join('\n');
    const msg = await ch.send(ui.panel({ title: TX.title, small: true, blocks: [nazwy], ...pings.naGore(guild.id, 'pingRecruit') })).catch((err) => console.error('⚠️ Rekrutacja:', err.message));
    if (msg) for (const p of nowe) wyslane[p.id] = msg.id;
    sticky.poWiadomosci(ch, 'recruit');
  }
  await ustawienia.ustaw(guild.id, 'recruitMsgs', wyslane);
}

// ───────────── PANEL ADMINA → REKRUTACJA: zaznaczone = otwarte ─────────────
function widokAdmina(guildId) {
  const lista = ustawienia.stanowiska(guildId);
  return ui.panel({
    title: TX.title,
    blocks: [[...lista.map(status), '', ui.cta('**Zaznacz** w menu __**poniżej**__ stanowiska, które mają być __otwarte__!')].join('\n')],
    rows: [ui.select('rk:set', 'Wybierz otwarte stanowiska...', lista.map((p) => ({ label: p.name, value: p.id, emoji: e(p.icon), default: p.open })), { min: 0, max: lista.length })],
    ephemeral: true,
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
      answers: [{ label: 'Stanowisko', value: p?.name, icon: 'kadra' }, ...(p?.questions || []).map((q) => ({ label: q.short || q.label, value: String(ui.wartosc(i, q.id) || '').slice(0, 1000), icon: q.icon }))],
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
      await karty(i.guild, zmiany);
      await log(i.guild, 'team', 'Zmiana Rekrutacji', [...zmiany.map((p) => ui.row(p.name, ui.code(p.open ? TX.open : TX.closed), e(p.icon))), ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user: i.user });
    }
    return i.editReply(ui.forEdit(widokAdmina(i.guildId)));
  }
  return null;
}

module.exports = { name: 'rekrutacja', prefix: 'rk', handle, widokAdmina };
