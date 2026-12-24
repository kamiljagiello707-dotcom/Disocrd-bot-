// 🛡️ SecurityMm™︲OCHRONA:
//   podszywanie się – ktoś ma nick łudząco podobny do osoby z zespołu (wejście albo zmiana nicku) → alert na #logi-bezpieczeństwa z „Zbanuj” i „Ignoruj”,
//   transakcje      – na tickecie przed wpłatą ktoś wkleja numer konta, BLIK, PayPal albo portfel → bot przypomina, że dane podaje tylko on.
//                     Kod (BLIK, Paysafecard) na czacie znika od razu, bo wpisuje się go w okienku, które widzi tylko middleman.
// Jedno i drugie wyłączysz w config.security.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const tickets = require('./tickets.js');
const moderacja = require('../services/moderacja.js');
const { doKogo } = require('../services/podobne.js');
const { Deal } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const OCHRONA = config.security;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);

// ───────────── PODSZYWANIE SIĘ ─────────────
const znane = new Map(); // `${guildId}:${userId}` → nick, o którym zespół już wie (jeden nick = jeden alert)
const wiersze = (user, nick, wzorId) => [ui.row('Osoba', kto(user), e('osoba')), nick ? ui.row('Nick', ui.code(nick), e('olowek')) : null, ui.row('Podobny Do', `<@${wzorId}>`, e('kadra')), ui.row('Konto Od', ui.ts(user.createdTimestamp / 1000, 'D'), e('kalendarz'))];
async function sprawdzNick(member) {
  if (!OCHRONA.impersonation || member.user.bot || ids.isTeam(member)) return;
  const klucz = `${member.guild.id}:${member.id}`;
  const wzor = doKogo(member.guild, member);
  if (!wzor) {
    znane.delete(klucz);
    return;
  }
  const nick = member.nickname || member.user.globalName || member.user.username;
  if (znane.get(klucz) === nick) return;
  znane.set(klucz, nick);
  await log(member.guild, 'bezpieczenstwo', 'Możliwe Podszywanie', wiersze(member.user, nick, wzor.id), {
    user: member.user,
    color: ui.KOLORY.err,
    rows: [ui.buttons(ui.button(`zb:ban:${member.id}:${wzor.id}`, 'Zbanuj', e('mlotek'), 'red'), ui.button(`zb:ok:${member.id}:${wzor.id}`, 'Ignoruj', e('nie')))],
    ping: { roles: ['mod', 'admin'].map((k) => ids.roleId(member.guild.id, k)).filter(Boolean) },
  });
}
const guildMemberUpdate = (stary, nowy) => (stary.partial || stary.nickname !== nowy.nickname ? sprawdzNick(nowy) : null);
// zmiana nazwy konta albo nazwy wyświetlanej (Discord zgłasza ją raz, a nie osobno dla serwera)
async function userUpdate(stary, nowy) {
  if (!stary.partial && stary.username === nowy.username && stary.globalName === nowy.globalName) return;
  for (const g of nowy.client.guilds.cache.values()) {
    const m = g.members.cache.get(nowy.id);
    if (m) await sprawdzNick(m);
  }
}

// alert po decyzji: przyciski znikają, zostaje kto i co postanowił
async function poDecyzji(i, uid, wzorId, decyzja, color) {
  const user = await i.client.users.fetch(uid).catch(() => null);
  const linie = user ? wiersze(user, null, wzorId) : [ui.row('Osoba', `<@${uid}>`, e('osoba'))];
  return i.message.edit(ui.forEdit(ui.panel({ title: 'Możliwe Podszywanie', small: true, blocks: [[...linie, ui.row('Decyzja', `${ui.code(decyzja)} <@${i.user.id}>`, e('korona'))].filter(Boolean).join('\n')], color }))).catch(() => {});
}
async function handle(i) {
  const [, akcja, uid, wzorId] = i.customId.split(':');
  if (!ids.isMod(i.member)) return i.reply(ODP(config.texts.errors.noMod, 'err'));
  if (akcja === 'ok') {
    await i.deferUpdate();
    return poDecyzji(i, uid, wzorId, 'Zignorowane', ui.KOLORY.info);
  }
  if (akcja === 'ban') return i.showModal(ui.modal(`zb:banM:${uid}:${wzorId}`, 'Ban', [{ id: 'reason', label: 'Powód', value: 'Podszywanie się pod zespół', max: 300 }]));
  if (akcja !== 'banM') return null;
  await i.deferReply({ flags: ui.EPH });
  const user = await i.client.users.fetch(uid).catch(() => null);
  const w = user ? await moderacja.wykonaj(i.guild, i.member, { rodzaj: 'ban', user, powod: ui.clean(ui.wartosc(i, 'reason')) || 'Podszywanie się pod zespół', wiadomosci: true }) : { blad: '**Nie ma** już takiego __konta__.' };
  if (w.blad) return i.editReply(ui.forEdit(ODP(w.blad, 'err')));
  await poDecyzji(i, uid, wzorId, w.opis, ui.KOLORY.ok);
  return i.editReply(ui.forEdit(ODP(`<@${uid}>: ${ui.code(w.opis)}`)));
}

// ───────────── OCHRONA TRANSAKCJI ─────────────
const CISZA = 10 * 60 * 1000; // jedno ostrzeżenie na ticket co 10 min
const ostatnio = new Map();
// co ktoś wkleił: kolejność ma znaczenie (numer konta ma w sobie 16 cyfr, a kod Paysafecard – 9)
const WZORY = [
  { co: 'Numer Konta', test: (s) => /(?<!\d)(?:PL\s?)?(?:\d[\s-]?){25}\d(?!\d)/i.test(s) },
  { co: 'Kod Paysafecard', kod: true, test: (s) => /(?<!\d)(?:\d{4}[\s-]?){3}\d{4}(?!\d)/.test(s) },
  { co: 'Kod BLIK', kod: true, test: (s) => /blik|kod/i.test(s) && /(?<!\d|\d[\s-])\d{3}[\s-]?\d{3}(?![\s-]?\d)/.test(s) },
  { co: 'Numer Telefonu', test: (s) => /blik|przelew|wp[łl]a|wy[śs]lij|przelej|numer|telefon/i.test(s) && /(?<!\d)(?:\+?48[\s-]?)?\d{3}[\s-]?\d{3}[\s-]?\d{3}(?!\d)/.test(s) },
  { co: 'PayPal', test: (s) => /paypal\.me\/|paypal\.com\/paypalme/i.test(s) },
  { co: 'Portfel Krypto', test: (s) => /\b(?:(?:bc1|ltc1)[a-z0-9]{20,}|0x[a-f0-9]{40})\b/i.test(s) || /\b(?:[13LM][1-9A-HJ-NP-Za-km-z]{26,33}|T[1-9A-HJ-NP-Za-km-z]{33})\b/.test(s) },
];
async function messageCreate(msg) {
  if (!OCHRONA.dealGuard || !msg.guild || msg.author.bot || !msg.content) return;
  const o = tickets.otwarte.get(msg.channelId);
  if (!o || !tickets.typ(o.type).deal || !o.klienci.includes(msg.author.id)) return;
  const w = WZORY.find((x) => x.test(msg.content));
  if (!w) return;
  const d = await Deal.findOne({ guildId: msg.guild.id, channelId: msg.channelId, stage: { $in: Deal.AKTYWNE } }).lean();
  // po wpłacie numery (np. do wypłaty) nikomu nie zaszkodzą, ale kod na czacie może przechwycić druga strona zawsze
  if (!d || (!w.kod && (!Deal.PRZED.includes(d.stage) || d.paidClaimAt))) return;
  if (w.kod) await msg.delete().catch(() => {});
  if (!w.kod && Date.now() - (ostatnio.get(msg.channelId) || 0) < CISZA) return;
  ostatnio.set(msg.channelId, Date.now());
  const strony = [d.buyerId, d.sellerId].filter(Boolean);
  const komu = w.kod ? [msg.author.id] : strony;
  await msg.channel.send(
    ui.info([ui.quote(w.kod ? '**Kod** zniknął z czatu. Wpisuje się go wyłącznie w __okienku bota__, które widzi **middleman**.' : '**Nie wysyłaj** środków na dane z __czatu__. Dane do wpłaty podaje **wyłącznie bot** na karcie transakcji.', e('tarcza'))], { title: 'Ochrona Transakcji', top: komu.map((x) => `<@${x}>`).join(' '), mentions: { users: komu } }),
  );
  await log(msg.guild, 'bezpieczenstwo', 'Ochrona Transakcji', [ui.row('Osoba', kto(msg.author), e('osoba')), ui.row('Na Czacie', ui.code(w.co), e('uwaga')), ui.row('ID Transakcji', ui.code(d.code), e('hashtag')), ui.row('Ticket', `<#${msg.channelId}>`, e('ticket'))], { user: msg.author });
}
async function channelDelete(ch) {
  ostatnio.delete(ch.id);
}

module.exports = { name: 'ochrona', prefix: 'zb', handle, events: { guildMemberAdd: sprawdzNick, guildMemberUpdate, userUpdate, messageCreate, channelDelete }, WZORY };
