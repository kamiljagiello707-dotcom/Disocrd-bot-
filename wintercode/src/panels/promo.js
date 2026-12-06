// ❄️ WinterCode︲PROMOCJE – Właściciel / Zarząd ustawia rabat % na kanale „dodaj promocję” (wszystko, kategoria
// albo jedna paczka, start od razu albo później). Ceny w cenniku i otwartych ticketach przeliczają się same,
// ogłoszenie leci na #promocje, a po końcu zmienia się na „zakończona”. Start i koniec pilnuje zapisana data (też po restarcie).
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, StringSelectMenuBuilder } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.promos;
const C = () => config.promos || {};
const D = () => db.load('promos');
const zapisz = () => db.save('promos');

const ce = (k) => {
  const v = ui.e(k);
  return /^<a?:\w+:\d+>$/.test(v) ? v : null;
};
const linia = (k, tekst) => (ce(k) ? ui.quote(ce(k), tekst) : `> ${tekst}`);
const szara = (k, tekst) => (ce(k) ? `> -# ${ce(k)}${ui.sep()}${tekst}` : `> -# ${tekst}`);
const wiersz = (etykieta, wartosc, k = ui.ikonaWiersza(etykieta)) => `> ${ce(k) ? `${ce(k)}${ui.sep()}` : ''}**${etykieta}:** ${wartosc}`;
const ph = (tekst) => `»${ui.sep()}${tekst}`;
const procTxt = (r) => ui.code(`-${r.proc}%`);
const nazwaTxt = (r) => `**${ui.clean(r.nazwa)}**`;

// ───────────── która promka działa na paczkę (cennik i tickety pytają tutaj) ─────────────
const trwa = (r, t = ui.now()) => !r.ended && r.startAt <= t && r.endAt > t;
const aktywne = () => D().list.filter((r) => trwa(r));
const zaplanowane = () => D().list.filter((r) => !r.ended && r.startAt > ui.now());
const pasuje = (r, p) => r.cel === 'all' || r.cel === `kat:${p.kat}` || r.cel === `prod:${p.id}`;
// najlepsza (największy rabat) promka na tę paczkę albo null
function promoDla(p) {
  if (!p) return null;
  const r = aktywne()
    .filter((x) => pasuje(x, p))
    .sort((a, b) => b.proc - a.proc)[0];
  return r ? { id: r.id, nazwa: r.nazwa, proc: r.proc, endAt: r.endAt } : null;
}
// „Boty Discord”, „Wszystko”, „Bot Shop”
function celTxt(cel) {
  if (cel === 'all') return T().all;
  if (cel.startsWith('kat:')) return config.pricing.categories.find((k) => k.id === cel.slice(4))?.label || cel.slice(4);
  return config.products.find((p) => p.id === cel.slice(5))?.name || cel.slice(5);
}
// gdzie promka obowiązuje – paczki z configu
const paczkiDla = (r) => config.products.filter((p) => pasuje(r, p));
const cykle = () => (D().cykle || []).filter((c) => c.active !== false);

// ───────────── ogłoszenie (#promocje) ─────────────
function buildOgloszenie(r) {
  const koniec = Boolean(r.ended);
  const guziki = [
    ids.channelUrl(r.guildId, 'pricing') ? ui.linkButton(ids.channelUrl(r.guildId, 'pricing'), T().seePricing, ce('price')) : null,
    !koniec && ids.channelUrl(r.guildId, 'tickets') ? ui.linkButton(ids.channelUrl(r.guildId, 'tickets'), T().openTicket, ce('ticket')) : null,
  ].filter(Boolean);
  return ui.panel({
    title: T().title,
    blocks: [
      [
        linia(koniec ? 'time' : 'gift', ui.fill(koniec ? T().endedP1 : T().p1, { nazwa: nazwaTxt(r) })),
        '',
        wiersz('Rabat', procTxt(r), 'price'),
        wiersz('Dotyczy', ui.code(celTxt(r.cel)), 'cart'),
        wiersz('Start', ui.ts(r.startAt, 'f'), 'calendar'),
        wiersz(koniec ? 'Zakończona' : 'Koniec', ui.ts(r.endAt, koniec ? 'f' : 'R'), 'time'),
      ].join('\n'),
    ],
    rows: guziki.length ? [ui.buttons(...guziki)] : [],
    banner: 'promocja',
    footer: T().title,
  });
}
async function wyslijOgloszenie(client, r, { ping = false } = {}) {
  const id = ids.channelId('promos');
  const ch = id && (await client.channels.fetch(id).catch(() => null));
  if (!ch) return null;
  const p = buildOgloszenie(r);
  const stara = r.messageId && r.channelId === ch.id && (await ch.messages.fetch(r.messageId).catch(() => null));
  if (stara) return stara.edit({ ...p, attachments: [] }).catch((e) => console.error('⚠️ Promocja (ogłoszenie):', e.message));
  if (r.ended) return null; // zakończonej, której ogłoszenia już nie ma, nie wrzucamy od nowa
  const msg = await ch.send(p).catch((e) => console.error('⚠️ Promocja (ogłoszenie):', e.message));
  if (!msg) return null;
  Object.assign(r, { messageId: msg.id, channelId: ch.id });
  zapisz();
  const cel = !ping ? null : C().ping === 'everyone' ? '@everyone' : C().ping && ids.roleId(C().ping) ? `<@&${ids.roleId(C().ping)}>` : null;
  if (cel) {
    const pm = await ch.send({ content: cel, allowedMentions: cel === '@everyone' ? { parse: ['everyone'] } : { roles: [ids.roleId(C().ping)] } }).catch(() => null);
    if (pm && C().pingDelete) setTimeout(() => pm.delete().catch(() => {}), C().pingDelete * 1000).unref?.();
  }
  return msg;
}
async function odswiezKarty(client) {
  for (const r of aktywne()) await wyslijOgloszenie(client, r).catch(() => {});
}

// ───────────── panel ekipy (kanał „dodaj promocję”) ─────────────
function buildAdminPanel() {
  const akt = aktywne();
  const plan = zaplanowane();
  return ui.panel({
    title: T().adminTitle,
    blocks: [
      [
        linia('gift', ui.fill(T().adminP1, { kanal: ids.channelMention('promos') })),
        '',
        wiersz('Aktywne Promocje', ui.code(akt.length), 'gift'),
        wiersz('Zaplanowane', ui.code(plan.length), 'calendar'),
        wiersz('Zakończone', ui.code(D().list.filter((r) => r.ended).length), 'list'),
        wiersz('Cykliczne', ui.code(cykle().length), 'refresh'),
        '',
        szara('arrow', T().adminCta),
      ].join('\n'),
    ],
    rows: [
      ui.select('pm:menu', ph(T().placeholder), [
        { label: T().opt.add, value: 'add', emoji: ce('plus') },
        { label: T().opt.cyc, value: 'cyc', emoji: ce('calendar') },
        { label: T().opt.end, value: 'end', emoji: ce('minus') },
        { label: T().opt.cycStop, value: 'cycstop', emoji: ce('lock') },
      ]),
    ],
    footer: T().adminTitle,
  });
}
registry.register('promoAdmin', () => buildAdminPanel());

function okienko(cykliczny = false) {
  const tekst = (id, label, { wymagane = true, max = 40, placeholder } = {}) => {
    const i = new TextInputBuilder().setCustomId(id).setStyle(TextInputStyle.Short).setRequired(wymagane).setMaxLength(max);
    if (placeholder) i.setPlaceholder(placeholder);
    return new LabelBuilder().setLabel(label).setTextInputComponent(i);
  };
  const opcje = [
    { label: T().all, value: 'all', emoji: ce('cart'), default: true },
    ...config.pricing.categories.map((k) => ({ label: k.label, value: `kat:${k.id}`, emoji: ce(k.emoji) })),
    ...config.products.filter((p) => p.price !== null && p.price !== undefined).map((p) => ({ label: p.name, value: `prod:${p.id}`, emoji: ce(p.emoji) })),
  ]
    .slice(0, 25)
    .map((o) => {
      const v = { label: ui.tnij(`${ui.sep().trim()}${o.label}`, 100), value: o.value };
      const em = ui.parseEmoji(o.emoji);
      if (em) v.emoji = em;
      if (o.default) v.default = true;
      return v;
    });
  return new ModalBuilder()
    .setCustomId(cykliczny ? 'pm:cycsave' : 'pm:save')
    .setTitle(cykliczny ? T().cycModal : T().modalTitle)
    .addLabelComponents(
      tekst('nazwa', 'Nazwa promocji', { placeholder: cykliczny ? 'np. Weekendowa promka' : 'np. Promka na start' }),
      tekst('proc', 'Rabat w %', { max: 2, placeholder: 'np. 20' }),
      new LabelBuilder().setLabel('Na co?').setStringSelectMenuComponent(new StringSelectMenuBuilder().setCustomId('cel').addOptions(opcje)),
      tekst('czas', cykliczny ? 'Ile trwa jedna promka?' : 'Ile trwa?', { max: 20, placeholder: cykliczny ? 'np. 2d albo 24h' : 'np. 3d, 12h albo 1d 12h' }),
      cykliczny
        ? tekst('co', 'Co ile wraca?', { max: 20, placeholder: 'np. 7d (co tydzień)' })
        : tekst('start', 'Start (puste = od razu)', { wymagane: false, max: 20, placeholder: 'np. 2h albo 1d' }),
    );
}

// ───────────── start / koniec → cennik, tickety, ogłoszenie ─────────────
async function przelicz(client, r) {
  await registry.refresh(client, 'pricing');
  const tickets = require('./tickets.js'); // późny require – tickety same pytają cennik o promkę
  for (const p of paczkiDla(r)) await tickets.przeliczCeny(client, p.id).catch((e) => console.error('⚠️ Promocja (tickety):', e.message));
  await registry.refresh(client, 'promoAdmin');
}
async function wystartuj(client, r) {
  r.started = true;
  zapisz();
  await wyslijOgloszenie(client, r, { ping: true });
  await przelicz(client, r);
  return log(client.guilds.cache.get(r.guildId), 'Promocja Wystartowała', [
    ui.row(ui.e('gift'), 'Promocja', ui.code(r.nazwa)),
    ui.row(ui.e('price'), 'Rabat', procTxt(r)),
    ui.row(ui.e('cart'), 'Dotyczy', ui.code(celTxt(r.cel))),
    ui.row(ui.e('time'), 'Koniec', ui.ts(r.endAt, 'f')),
  ]).catch(() => {});
}
async function zakoncz(client, r, { przez = null } = {}) {
  const odwolana = !r.started && r.startAt > ui.now();
  r.ended = true;
  r.cancelled = odwolana;
  r.endAt = Math.min(r.endAt, ui.now());
  zapisz();
  if (r.messageId) await wyslijOgloszenie(client, r);
  await przelicz(client, r);
  return log(client.guilds.cache.get(r.guildId), odwolana ? 'Promocja Odwołana' : 'Promocja Zakończona', [
    ui.row(ui.e('gift'), 'Promocja', ui.code(r.nazwa)),
    ui.row(ui.e('price'), 'Rabat', procTxt(r)),
    ui.row(ui.e('support'), 'Zakończył', przez ? `<@${przez}>` : ui.code('bot (czas minął)')),
  ]).catch(() => {});
}

// ───────────── nowa promka (z okienka albo z cyklu) ─────────────
async function nowaPromocja(client, { guildId, nazwa, proc, cel, sek, za = 0, by, cykl = null }) {
  const d = D();
  d.counter = (d.counter || 0) + 1;
  const start = ui.now() + za;
  const r = { id: `R${d.counter}`, guildId, nazwa, proc, cel, startAt: start, endAt: start + sek, by, started: false, ended: false, channelId: null, messageId: null, cykl };
  d.list = [...d.list, r].slice(-100);
  zapisz();
  await log(client.guilds.cache.get(guildId), cykl ? 'Nowa Promocja (Cykliczna)' : 'Nowa Promocja', [
    ui.row(ui.e('gift'), 'Promocja', ui.code(nazwa)),
    ui.row(ui.e('price'), 'Rabat', procTxt(r)),
    ui.row(ui.e('cart'), 'Dotyczy', ui.code(celTxt(cel))),
    ui.row(ui.e('calendar'), 'Start', ui.ts(r.startAt, 'f')),
    ui.row(ui.e('time'), 'Koniec', ui.ts(r.endAt, 'f')),
    ui.row(ui.e('support'), 'Dodał', `<@${by}>`),
  ]).catch(() => {});
  if (za) await registry.refresh(client, 'promoAdmin');
  else await wystartuj(client, r);
  zaplanuj(client);
  return r;
}
// cykle: o czasie rusza kolejna promka (po restarcie nadrabia jedną, nie wszystkie zaległe)
async function startujCykle(client) {
  const d = D();
  for (const c of cykle().filter((x) => x.next <= ui.now())) {
    while (c.next <= ui.now()) c.next += c.coIle;
    zapisz();
    if (d.list.some((r) => r.cykl === c.id && !r.ended)) continue; // poprzednia jeszcze trwa
    await nowaPromocja(client, { guildId: c.guildId, nazwa: c.nazwa, proc: c.proc, cel: c.cel, sek: c.czas, by: c.by, cykl: c.id }).catch((e) => console.error('⚠️ Promocja cykliczna:', e.message));
  }
}

let klient = null;
let timer = null;
function zaplanuj(client) {
  if (client) klient = client;
  clearTimeout(timer);
  const t = ui.now();
  const daty = D()
    .list.filter((r) => !r.ended)
    .flatMap((r) => [r.startAt > t || !r.started ? r.startAt : null, r.endAt])
    .concat(cykle().map((c) => c.next))
    .filter((x) => x !== null)
    .sort((a, b) => a - b);
  if (!klient || !daty.length) return;
  const ms = Math.min(Math.max(0, (daty[0] - t) * 1000 + 500), 2 ** 31 - 1);
  timer = setTimeout(() => tick(klient).catch((e) => console.error('⚠️ Promocje:', e.message)), ms);
  timer.unref?.();
}
async function tick(client) {
  klient = client;
  const t = ui.now();
  for (const r of D().list.filter((x) => !x.ended)) {
    if (r.endAt <= t) await zakoncz(client, r).catch((e) => console.error('⚠️ Promocja (koniec):', e.message));
    else if (!r.started && r.startAt <= t) await wystartuj(client, r).catch((e) => console.error('⚠️ Promocja (start):', e.message));
  }
  await startujCykle(client);
  zaplanuj(client);
}

// ───────────── obsługa pm:* ─────────────
const mozeUstawiac = (m) => ids.isAdmin(m) || (C().roles || ['owner', 'admin']).some((k) => ids.roleId(k) && m?.roles?.cache?.has(ids.roleId(k)));
async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (!mozeUstawiac(interaction.member)) return interaction.reply(ui.notice(T().noPerm, 'err'));
  const d = D();

  if (akcja === 'menu') {
    const v = interaction.values[0];
    const lista = d.list.filter((r) => !r.ended);
    if (v === 'add') await interaction.showModal(okienko());
    else if (v === 'cyc') await interaction.showModal(okienko(true));
    else if (v === 'cycstop')
      await interaction.reply(
        cykle().length
          ? { ...ui.maly(linia('lock', T().pickCyc), { rows: [ui.select('pm:cycpick', ph(T().pickPlaceholder), cykle().slice(0, 25).map((c) => ({ label: ui.tnij(`${c.nazwa} -${c.proc}% (co ${ui.dlugosc(c.coIle)})`, 100), value: c.id })))] }), flags: ui.EPH }
          : ui.notice(T().noCyc, 'info'),
      );
    else if (v === 'end')
      await interaction.reply(
        lista.length
          ? {
              ...ui.maly(linia('minus', T().pickEnd), {
                rows: [ui.select('pm:pick', ph(T().pickPlaceholder), [...lista].reverse().slice(0, 25).map((r) => ({ label: `${r.nazwa} -${r.proc}% (${trwa(r) ? 'trwa' : 'zaplanowana'})`, value: r.id })))],
              }),
              flags: ui.EPH,
            }
          : ui.notice(T().none, 'info'),
      );
    return registry.reset(interaction, 'promoAdmin');
  }

  if (akcja === 'cycpick') {
    const c = (d.cykle || []).find((x) => x.id === interaction.values[0]);
    if (!c) return interaction.update(ui.forEdit(ui.notice(T().noCyc, 'info')));
    d.cykle = d.cykle.filter((x) => x.id !== c.id);
    zapisz();
    zaplanuj(interaction.client);
    await interaction.update(ui.forEdit(ui.notice(ui.fill(T().cycStopped, { nazwa: nazwaTxt(c) }), 'ok')));
    await registry.refresh(interaction.client, 'promoAdmin');
    return log(interaction.guild, 'Promocja Cykliczna Zatrzymana', [ui.row(ui.e('gift'), 'Promocja', ui.code(c.nazwa)), ui.row(ui.e('support'), 'Zatrzymał', `<@${interaction.user.id}>`)]).catch(() => {});
  }

  if (akcja === 'pick') {
    const r = d.list.find((x) => x.id === interaction.values[0]);
    if (!r || r.ended) return interaction.update(ui.forEdit(ui.notice(T().none, 'info')));
    await interaction.deferUpdate();
    const odwolana = !r.started && r.startAt > ui.now();
    await zakoncz(interaction.client, r, { przez: interaction.user.id });
    zaplanuj(interaction.client);
    return interaction.editReply(ui.forEdit(ui.notice(ui.fill(odwolana ? T().cancelled : T().endedOk, { nazwa: nazwaTxt(r) }), 'ok')));
  }

  if (akcja === 'save' || akcja === 'cycsave') {
    const cykliczny = akcja === 'cycsave';
    const nazwa = String(interaction.fields.getTextInputValue('nazwa') || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    const proc = Number(String(interaction.fields.getTextInputValue('proc') || '').replace('%', '').trim());
    const cel = interaction.fields.getStringSelectValues('cel')?.[0] || 'all';
    const sek = ui.czasZ(interaction.fields.getTextInputValue('czas'));
    const startTxt = cykliczny ? '' : String(interaction.fields.getTextInputValue('start') || '').trim();
    const za = startTxt ? ui.czasZ(startTxt) : 0;
    const coIle = cykliczny ? ui.czasZ(interaction.fields.getTextInputValue('co')) : null;
    const maxP = C().maxPercent || 90;
    const maxDni = C().maxDays || 60;
    if (!Number.isInteger(proc) || proc < 1 || proc > maxP) return interaction.reply(ui.notice(ui.fill(T().badPercent, { max: maxP }), 'err'));
    if (!sek || sek < 60 || sek > maxDni * 86400) return interaction.reply(ui.notice(ui.fill(T().badTime, { max: maxDni }), 'err'));
    if (za === null || za > maxDni * 86400) return interaction.reply(ui.notice(T().badStart, 'err'));
    if (cykliczny && (!coIle || coIle <= sek || coIle > maxDni * 86400)) return interaction.reply(ui.notice(ui.fill(T().cycBadEvery, { max: maxDni }), 'err'));
    await interaction.deferReply({ flags: ui.EPH });
    let cykl = null;
    if (cykliczny) {
      d.cykleCounter = (d.cykleCounter || 0) + 1;
      cykl = { id: `C${d.cykleCounter}`, guildId: interaction.guildId, nazwa, proc, cel, czas: sek, coIle, by: interaction.user.id, next: ui.now() + coIle, active: true, createdAt: ui.now() };
      d.cykle = [...(d.cykle || []), cykl].slice(-25);
      zapisz();
    }
    const r = await nowaPromocja(interaction.client, { guildId: interaction.guildId, nazwa, proc, cel, sek, za, by: interaction.user.id, cykl: cykl?.id || null });
    if (cykliczny) return interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().cycCreated, { nazwa: nazwaTxt(r), proc: procTxt(r), co: ui.code(ui.dlugosc(coIle)) }), 'ok')));
    if (za) return interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().planned, { nazwa: nazwaTxt(r), kiedy: ui.ts(r.startAt, 'R') }), 'ok')));
    return interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().created, { nazwa: nazwaTxt(r), proc: procTxt(r), kanal: ids.channelMention('pricing') }), 'ok')));
  }
  return null;
}

module.exports = { promoDla, aktywne, zaplanowane, celTxt, buildOgloszenie, buildAdminPanel, wystartuj, zakoncz, nowaPromocja, startujCykle, tick, zaplanuj, odswiezKarty, handle };
