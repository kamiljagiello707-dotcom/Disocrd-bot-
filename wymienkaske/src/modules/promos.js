// 🌊 Wymień Kaskę︲PROMOCJE (/promocja): % = o tyle niższa prowizja, przy jednej walucie albo przy wszystkich.
// Start: prowizje, kalkulator i nowe tickety liczą od razu po nowemu, a na #promocje leci ogłoszenie z pingiem. Koniec: wszystko wraca samo,
// a ogłoszenie zmienia się na „Promocja Zakończona”. Start i koniec liczą się od dat w bazie, więc działają też po restarcie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const ustawienia = require('../services/ustawienia.js');
const { naGore } = require('./pings.js');
const { Promo } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const P = config.promos;
const WSZYSTKO = 'Wszystkie Waluty';
const MIN = 60 * 1000;
const DZIEN = 24 * 60 * MIN;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);

// ───────────── aktywne promocje (pamięć na 30 s, żeby nie pytać bazy przy każdym przeliczeniu) ─────────────
const pamiec = new Map();
async function aktywne(guildId) {
  const teraz = Date.now();
  let p = pamiec.get(guildId);
  if (!p || teraz - p.at > 30000 || teraz < p.at) {
    p = { at: teraz, lista: await Promo.find({ guildId, status: 'active' }).lean() };
    pamiec.set(guildId, p);
  }
  return p.lista.filter((x) => x.endAt.getTime() > teraz);
}
// najlepsza promocja, gdy klient wysyła tę walutę (kilka naraz się nie sumuje)
const dla = async (guildId, key) => (await aktywne(guildId)).filter((x) => !x.target || x.target === key).sort((a, b) => b.pct - a.pct)[0] || null;

// ───────────── ogłoszenie ─────────────
const zysk = (p) => ui.code(`-${p.pct}%`);
async function karta(guild, p) {
  const waluta = p.target ? ustawienia.waluta(p.target) : null;
  const koniec = p.status === 'ended';
  const url = ids.channelUrl(guild.id, 'fees');
  const wiersze = [ui.row('Prowizja Niższa O', `${ui.code(`${p.pct}%`)} przy ${ui.code(waluta?.name || WSZYSTKO)}`, e(waluta?.emoji || 'procent'))];
  return ui.panel({
    title: koniec ? 'Promocja Zakończona' : 'Promocja',
    blocks: [
      koniec
        ? ui.zaczepka({ body: '**Ta promocja** już __odpłynęła__. Do **następnej**!' }, 'zegar', ...wiersze)
        : ui.zaczepka({ body: '**Prowizje** właśnie __poszły w dół__! **Wymienisz** coś, zanim promocja **__odpłynie__**?', cta: url ? '**Kliknij** przycisk **__poniżej__** i sprawdź nowe __prowizje__!' : null }, 'megafon', ...wiersze, ui.row('Koniec', ui.ts(p.endAt), e('zegar'))),
    ],
    rows: !koniec && url ? [ui.buttons(ui.linkButton(url, config.texts.fees.title, e('procent')))] : [],
    banner: 'promos',
    footer: 'Promocje',
    ...(koniec ? {} : naGore(guild.id, 'pingPromo')),
  });
}
async function odswiezKarte(guild, p) {
  const ch = p.channelId && (await guild.channels.fetch(p.channelId).catch(() => null));
  const msg = ch && p.messageId && (await ch.messages.fetch(p.messageId).catch(() => null));
  if (msg) await ui.edytuj(msg, await karta(guild, p)).catch((err) => console.error('⚠️ Ogłoszenie promocji:', err.message));
}
const nazwaCelu = (key) => (key ? ustawienia.nazwaWaluty(key) : WSZYSTKO);
const odswiezPanele = (guild) => require('./prowizje.js').odswiez(guild);
const wierszeLogu = (p, byId) => [
  ui.row('Waluta', ui.code(nazwaCelu(p.target)), e('wymiana')), ui.row('Promocja', zysk(p), e('procent')), ui.row('Start', ui.ts(p.startAt, 'f'), e('kalendarz')), ui.row('Koniec', ui.ts(p.endAt, 'f'), e('zegar')),
  byId ? ui.row('Zmienia', `<@${byId}>`, e('korona')) : null,
];

// ───────────── start i koniec (atomowo po statusie – tick i kliknięcie nie zrobią tego dwa razy) ─────────────
async function wystartuj(guild, id) {
  const p = await Promo.findOneAndUpdate({ _id: id, status: 'scheduled' }, { status: 'active' }, { new: true }).lean();
  if (!p) return null;
  pamiec.delete(guild.id);
  odswiezPanele(guild);
  const kanal = ids.channelId(guild.id, 'promos');
  const ch = kanal && (await guild.channels.fetch(kanal).catch(() => null));
  const msg = ch && (await ch.send(await karta(guild, p)).catch((err) => console.error('⚠️ Ogłoszenie promocji:', err.message)));
  if (msg) await Promo.updateOne({ _id: p._id }, { channelId: ch.id, messageId: msg.id });
  await log(guild, 'serwer', 'Promocja Wystartowała', wierszeLogu(p, p.createdBy));
  return p;
}
async function zakoncz(guild, id, byId = null) {
  const przed = await Promo.findOneAndUpdate({ _id: id, status: { $in: ['scheduled', 'active'] } }, { status: 'ended', endedBy: byId }).lean();
  if (!przed) return null;
  pamiec.delete(guild.id);
  const p = { ...przed, status: 'ended' };
  if (przed.status === 'active') {
    odswiezPanele(guild);
    await odswiezKarte(guild, p);
  }
  await log(guild, 'serwer', 'Promocja Zakończona', wierszeLogu(p, byId));
  return p;
}
// nowa promocja → { p } albo { stop }
async function dodaj(guild, { pct, target, zaMs = 0, trwaMs }, byId) {
  if (!(Number.isInteger(pct) && pct >= 1 && pct <= P.maxPct)) return { stop: `**Procent** wpisz jako liczbę od ${ui.code(1)} do ${ui.code(P.maxPct)}.` };
  if (!trwaMs) return { stop: `**Czas** wpisz tak: ${ui.code('24h')} albo ${ui.code('3d')}.` };
  if (trwaMs < P.minMinutes * MIN || trwaMs > P.maxDays * DZIEN) return { stop: `**Promocja** może trwać od ${ui.code(`${P.minMinutes} min`)} do ${ui.code(ui.odm(P.maxDays, 'dnia', 'dni', 'dni'))}.` };
  if (zaMs > P.maxDays * DZIEN) return { stop: `**Start** może być najdalej za ${ui.code(ui.odm(P.maxDays, 'dzień', 'dni', 'dni'))}.` };
  if (target && !ustawienia.waluta(target)) return { stop: '**Tej waluty** już __nie ma__.' };
  // te same godziny przy tej samej walucie = jedna promocja (nie sumują się, więc druga nic by nie dała)
  const startAt = new Date(Date.now() + zaMs);
  const endAt = new Date(startAt.getTime() + trwaMs);
  if (await Promo.exists({ guildId: guild.id, target: target || '', status: { $ne: 'ended' }, startAt: { $lt: endAt }, endAt: { $gt: startAt } })) return { stop: 'W tym czasie jest tu już **inna** __promocja__.' };
  const p = await Promo.create({ guildId: guild.id, code: ui.kodDuzy(6), pct, target: target || '', startAt, endAt, createdBy: byId });
  if (!zaMs) await wystartuj(guild, p._id);
  else await log(guild, 'serwer', 'Promocja Zaplanowana', wierszeLogu(p, byId));
  return { p };
}

// ───────────── /promocja: co trwa, nowa promocja, zakończenie ─────────────
async function widok(guild) {
  const lista = await Promo.find({ guildId: guild.id, status: { $ne: 'ended' } }).sort({ startAt: 1 }).limit(25).lean();
  const wiersze = lista.map((p) => ({ p, nazwa: nazwaCelu(p.target) }));
  return ui.panel({
    title: 'Promocje',
    blocks: [wiersze.length ? wiersze.map(({ p, nazwa }) => ui.li(`${zysk(p)} ${ui.code(nazwa)} - ${p.status === 'active' ? `koniec ${ui.ts(p.endAt)}` : `start ${ui.ts(p.startAt)}`}`)).join('\n') : ui.quote('**Nie ma** teraz żadnej __promocji__.', e('info'))],
    rows: [wiersze.length ? ui.select('pm:end', 'Wybierz promocję do zakończenia...', wiersze.map(({ p, nazwa }) => ({ label: `-${p.pct}% ${nazwa}`, value: p.code }))) : null, ui.buttons(ui.button('pm:new', 'Nowa Promocja', e('plus')))],
    ephemeral: true,
    footer: 'Promocje',
  });
}
const okienko = (guildId) =>
  ui.modal('pm:newM', 'Nowa Promocja', [
    { id: 'target', label: 'Przy Jakiej Walucie?', description: 'Tej, którą wysyła klient', type: 'select', options: [{ label: WSZYSTKO, value: '*', emoji: e('wymiana'), default: true }, ...ustawienia.wlaczone(guildId).map((w) => ({ label: w.name, value: w.id, emoji: e(w.emoji) }))] },
    { id: 'pct', label: 'O Ile % Niższa Prowizja?', placeholder: 'np. 20 (100 = bez prowizji)', max: 3 },
    { id: 'czas', label: 'Jak Długo?', placeholder: 'np. 24h albo 3d', max: 12 },
    { id: 'start', label: 'Start Za (Opcjonalnie)', placeholder: 'puste = od razu, np. 2h', required: false, max: 12 },
  ]);
// teksty z okienka → liczby → promocja → odpowiedź
async function zWpisu(guild, { pct, target, czas, start }, byId) {
  const zaMs = start ? ui.czas(start) : 0;
  if (start && !zaMs) return ODP(`**Start** wpisz tak: ${ui.code('30m')} albo ${ui.code('2h')}.`, 'err');
  const w = await dodaj(guild, { pct: Number(String(pct).replace('%', '').trim()), target: target === '*' ? '' : target, zaMs, trwaMs: ui.czas(czas) }, byId);
  if (w.stop) return ODP(w.stop, 'err');
  return ODP(zaMs ? `**Promocja** wystartuje ${ui.ts(w.p.startAt)}.` : `**Promocja** już __działa__! Koniec ${ui.ts(w.p.endAt)}.`);
}

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'new') return i.showModal(okienko(i.guildId));
  if (akcja === 'newM') {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await zWpisu(i.guild, { pct: ui.wartosc(i, 'pct'), target: ui.wartosc(i, 'target'), czas: ui.wartosc(i, 'czas'), start: ui.wartosc(i, 'start') }, i.user.id)));
  }
  if (akcja === 'end') {
    await i.deferUpdate();
    const p = await Promo.findOne({ guildId: i.guildId, code: i.values[0] }).lean();
    const w = p && (await zakoncz(i.guild, p._id, i.user.id));
    await i.editReply(ui.forEdit(await widok(i.guild)));
    return i.followUp(w ? ODP('**Promocja** jest już __zakończona__.') : ODP('Ta promocja **już się** __skończyła__.', 'info'));
  }
  return null;
}

async function tick(guild) {
  const teraz = new Date();
  // bot spał, a promocja zdążyła się skończyć → zamykamy ją bez ogłoszenia
  for (const p of await Promo.find({ guildId: guild.id, status: { $ne: 'ended' }, endAt: { $lte: teraz } }).lean()) await zakoncz(guild, p._id);
  for (const p of await Promo.find({ guildId: guild.id, status: 'scheduled', startAt: { $lte: teraz } }).lean()) await wystartuj(guild, p._id);
}

module.exports = { name: 'promocje', prefix: 'pm', handle, tick, dla, widok };
