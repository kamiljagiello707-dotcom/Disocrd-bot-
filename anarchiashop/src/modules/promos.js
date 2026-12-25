// ⚔️ AnarchiaShop︲PROMOCJE (/promocja): % = tyle więcej kaski za tę samą cenę, na jednym trybie albo na wszystkich.
// Start: cenniki i nowe tickety liczą od razu po nowemu, a na #promocje leci ogłoszenie z pingiem. Koniec: wszystko wraca samo,
// a ogłoszenie zmienia się na „Promocja Zakończona”. Start i koniec liczą się od dat w bazie, więc działają też po restarcie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const cennik = require('./cennik.js');
const { naGore } = require('./pings.js');
const { Promo } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const P = config.promos;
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
// najlepsza promocja na ten cennik (kilka naraz się nie sumuje)
const dla = async (guildId, key) => (await aktywne(guildId)).filter((x) => !x.target || x.target === key).sort((a, b) => b.pct - a.pct)[0] || null;

// ───────────── ogłoszenie ─────────────
const zysk = (p) => ui.code(`+${p.pct}% Kaski`);
async function karta(guild, p) {
  const tryb = p.target ? await cennik.jeden(guild.id, p.target) : null;
  const koniec = p.status === 'ended';
  const url = ids.channelUrl(guild.id, 'tickets');
  const wiersze = [tryb ? ui.row('Tryb', ui.code(tryb.name), e(tryb.icon)) : null, ui.row('Zyskujesz', zysk(p), e('procent'))];
  return ui.panel({
    title: koniec ? 'Promocja Zakończona' : 'Promocja',
    blocks: [
      koniec
        ? ui.zaczepka({ body: '**Ta promocja** już się __skończyła__. Do **następnej**!' }, 'zegar', ...wiersze)
        : ui.zaczepka({ body: '**Więcej** kaski za te same __złotówki__? **Tylko teraz** i tylko u **__nas__**!', cta: url ? '**Kliknij** przycisk **__poniżej__** i **wbijaj** po swoje!' : null }, 'megafon', ...wiersze, ui.row('Koniec', ui.ts(p.endAt), e('zegar'))),
    ],
    rows: !koniec && url ? [ui.buttons(ui.linkButton(url, 'Stwórz Ticketa', e('ticket')))] : [],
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
const nazwaTrybu = async (guildId, key) => (key ? (await cennik.jeden(guildId, key))?.name || key : 'Wszystkie Tryby');
const wierszeLogu = async (guild, p, byId) => [
  ui.row('Tryb', ui.code(await nazwaTrybu(guild.id, p.target)), e('metka')), ui.row('Promocja', zysk(p), e('procent')), ui.row('Start', ui.ts(p.startAt, 'f'), e('kalendarz')), ui.row('Koniec', ui.ts(p.endAt, 'f'), e('zegar')),
  byId ? ui.row('Zmienia', `<@${byId}>`, e('korona')) : null,
];

// ───────────── start i koniec (atomowo po statusie – tick i kliknięcie nie zrobią tego dwa razy) ─────────────
async function wystartuj(guild, id) {
  const p = await Promo.findOneAndUpdate({ _id: id, status: 'scheduled' }, { status: 'active' }, { new: true }).lean();
  if (!p) return null;
  pamiec.delete(guild.id);
  await cennik.odswiezPanele(guild, p.target);
  const kanal = ids.channelId(guild.id, 'promos');
  const ch = kanal && (await guild.channels.fetch(kanal).catch(() => null));
  const msg = ch && (await ch.send(await karta(guild, p)).catch((err) => console.error('⚠️ Ogłoszenie promocji:', err.message)));
  if (msg) await Promo.updateOne({ _id: p._id }, { channelId: ch.id, messageId: msg.id });
  await log(guild, 'serwer', 'Promocja Wystartowała', await wierszeLogu(guild, p, p.createdBy));
  return p;
}
async function zakoncz(guild, id, byId = null) {
  const przed = await Promo.findOneAndUpdate({ _id: id, status: { $in: ['scheduled', 'active'] } }, { status: 'ended', endedBy: byId }).lean();
  if (!przed) return null;
  pamiec.delete(guild.id);
  const p = { ...przed, status: 'ended' };
  if (przed.status === 'active') {
    await cennik.odswiezPanele(guild, p.target);
    await odswiezKarte(guild, p);
  }
  await log(guild, 'serwer', 'Promocja Zakończona', await wierszeLogu(guild, p, byId));
  return p;
}
// nowa promocja → { p } albo { stop }
async function dodaj(guild, { pct, target, zaMs = 0, trwaMs }, byId) {
  if (!(Number.isInteger(pct) && pct >= 1 && pct <= P.maxPct)) return { stop: `**Procent** wpisz jako liczbę od ${ui.code(1)} do ${ui.code(P.maxPct)}.` };
  if (!trwaMs) return { stop: `**Czas** wpisz tak: ${ui.code('24h')} albo ${ui.code('3d')}.` };
  if (trwaMs < P.minMinutes * MIN || trwaMs > P.maxDays * DZIEN) return { stop: `**Promocja** może trwać od ${ui.code(`${P.minMinutes} min`)} do ${ui.code(ui.odm(P.maxDays, 'dnia', 'dni', 'dni'))}.` };
  if (zaMs > P.maxDays * DZIEN) return { stop: `**Start** może być najdalej za ${ui.code(ui.odm(P.maxDays, 'dzień', 'dni', 'dni'))}.` };
  if (target && !(await cennik.jeden(guild.id, target))) return { stop: '**Tego trybu** już __nie ma__ w cenniku.' };
  if (!(await cennik.lista(guild.id)).length) return { stop: '**Nie ma** żadnego __cennika__.' };
  // te same godziny na tym samym trybie = jedna promocja (nie sumują się, więc druga nic by nie dała)
  const startAt = new Date(Date.now() + zaMs);
  const endAt = new Date(startAt.getTime() + trwaMs);
  if (await Promo.exists({ guildId: guild.id, target: target || '', status: { $ne: 'ended' }, startAt: { $lt: endAt }, endAt: { $gt: startAt } })) return { stop: 'Na ten tryb jest już **inna** __promocja__ w tym czasie.' };
  const p = await Promo.create({ guildId: guild.id, code: ui.kodDuzy(6), pct, target: target || '', startAt, endAt, createdBy: byId });
  if (!zaMs) await wystartuj(guild, p._id);
  else await log(guild, 'serwer', 'Promocja Zaplanowana', await wierszeLogu(guild, p, byId));
  return { p };
}

// ───────────── /promocja: co trwa, nowa promocja, zakończenie ─────────────
async function widok(guild) {
  const lista = await Promo.find({ guildId: guild.id, status: { $ne: 'ended' } }).sort({ startAt: 1 }).limit(25).lean();
  const wiersze = await Promise.all(lista.map(async (p) => ({ p, nazwa: await nazwaTrybu(guild.id, p.target) })));
  return ui.panel({
    title: 'Promocje',
    blocks: [wiersze.length ? wiersze.map(({ p, nazwa }) => ui.li(`${zysk(p)} ${ui.code(nazwa)} - ${p.status === 'active' ? `koniec ${ui.ts(p.endAt)}` : `start ${ui.ts(p.startAt)}`}`)).join('\n') : ui.quote('**Nie ma** teraz żadnej __promocji__.', e('info'))],
    rows: [wiersze.length ? ui.select('pm:end', 'Wybierz promocję do zakończenia...', wiersze.map(({ p, nazwa }) => ({ label: `+${p.pct}% ${nazwa}`, value: p.code }))) : null, ui.buttons(ui.button('pm:new', 'Nowa Promocja', e('plus')))],
    ephemeral: true,
    footer: 'Promocje',
  });
}
async function okienko(guildId) {
  const cenniki = await cennik.lista(guildId);
  return ui.modal('pm:newM', 'Nowa Promocja', [
    { id: 'target', label: 'Na Jakim Trybie?', type: 'select', options: [{ label: 'Wszystkie Tryby', value: '*', emoji: e('metka'), default: true }, ...cenniki.map((p) => ({ label: p.name, value: p.key, emoji: e(p.icon) }))] },
    { id: 'pct', label: 'Ile % Kaski Więcej?', placeholder: 'np. 20', max: 3 },
    { id: 'czas', label: 'Jak Długo?', placeholder: 'np. 24h albo 3d', max: 12 },
    { id: 'start', label: 'Start Za (Opcjonalnie)', placeholder: 'puste = od razu, np. 2h', required: false, max: 12 },
  ]);
}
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
  if (akcja === 'new') return i.showModal(await okienko(i.guildId));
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
