// ❄️ WinterCode︲REKRUTACJA – panel na kanale „rekrutacja”: wybór stanowiska (Developer, Pomocnik, Grafik…) → podanie w okienku
// (pytania pod stanowisko) → prywatny ticket z Zarządem: podsumowanie z odpowiedziami + Przyjmij Do Zespołu / Odrzuć Podanie,
// a na kanale „podania” karta z linkiem do ticketu. Przyjęcie = ranga stanowiska + PV + nowa nazwa ticketu, odrzucenie = powód na PV.
// Stanowiska otwierasz i zamykasz w „Ustawienia Bota”. Wszystko w data/recruitment.json – działa po restarcie.
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const settings = require('../settings.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.recruitment;
const C = () => settings.get('recruitment'); // config.js + zmiany z panelu „Ustawienia Bota”
const R = () => db.load('recruitment');
const zapisz = () => db.save('recruitment');
const tickety = () => require('./tickets.js'); // późny require – tickety pytają rekrutację o wygląd podsumowania

// tylko własna emotka (<:wc_x:id>) – zwykłego emoji nie wstawiamy wcale
const ce = (k) => {
  const v = ui.e(k);
  return /^<a?:\w+:\d+>$/.test(v) ? v : null;
};
const linia = (k, tekst) => (ce(k) ? ui.quote(ce(k), tekst) : `> ${tekst}`);
const wiersz = (etykieta, wartosc, k) => `> ${ce(k) ? `${ce(k)}${ui.sep()}` : ''}**${etykieta}:** ${wartosc}`;
const bezPyt = (l) => String(l).replace(/\s*\([^)]*\)\s*$/, '').replace(/\?$/, '');

const pozycje = () => config.recruitment.positions;
const pozycja = (id) => pozycje().find((p) => p.id === id) || null;
const otwarte = () => pozycje().filter((p) => (C().open || []).includes(p.id));
const pytania = (p) => (p?.questions || []).slice(0, 5); // Discord: max 5 pól w okienku
const zarzad = (m) => ids.isAdmin(m) || ['owner', 'admin'].some((k) => ids.roleId(k) && m?.roles?.cache?.has(ids.roleId(k)));
const STATUS_IKONA = { pending: 'time', accepted: 'ok', rejected: 'no' };
const ticketOtwarty = (a) => Boolean(a.ticketId && !a.ticketClosed && db.load('tickets').open[a.ticketId]);

// ───────────── panel ─────────────
function buildPanel() {
  const lista = otwarte();
  return ui.panel({
    title: T().title,
    blocks: [
      [
        linia('users', ui.fill(T().p1, { marka: ui.marka() })),
        wiersz(T().looking, lista.length ? ui.pigulki(lista.map((p) => p.name)) : ui.code(T().none), 'search'),
        '',
        ui.cta(T().cta),
      ].join('\n'),
    ],
    rows: [ui.select('rk:pick', `»${ui.sep()}${T().placeholder}`, lista.map((p) => ({ label: p.name, value: p.id, emoji: ce(p.emoji) })))],
    banner: 'rekrutacja',
    footer: T().title,
  });
}
registry.register('recruitment', () => buildPanel());

// ───────────── podsumowanie w tickecie rekrutacji (przypięte) ─────────────
function odpowiedzi(a, p) {
  const linie = [];
  const bloki = [];
  for (const q of pytania(p)) {
    const v = a.answers?.[q.id];
    if (!v) continue;
    if (q.style === 'paragraph') bloki.push(`${ui.quote(ui.e('pencil'), `**${bezPyt(q.label)}:**`)}\n\`\`\`\n${String(v).replace(/```/g, 'ˋˋˋ').slice(0, 900)}\n\`\`\``);
    else linie.push(ui.listRow(bezPyt(q.label), ui.code(String(v).replace(/\n+/g, ' ').slice(0, 200)), 'chat'));
  }
  return { linie, bloki };
}
function buildTicket(t) {
  const a = R().apps[t.app] || { n: '?', pos: '', answers: {}, status: 'pending' };
  const p = pozycja(a.pos);
  const kandydat = [
    ui.sekcja(ui.e('user'), 'Informacje O Kandydacie:'),
    ui.listRow('Ping', `<@${t.ownerId}>`),
    ui.listRow('TAG', ui.code(t.ownerTag)),
    ui.listRow('ID Użytkownika', ui.code(t.ownerId)),
    a.created ? ui.listRow('Konto Od', ui.ts(a.created, 'R'), 'calendar') : null,
  ]
    .filter(Boolean)
    .join('\n');
  const o = odpowiedzi(a, p);
  const info = [
    ui.sekcja(ui.e('info'), 'Podanie Do Zespołu:'),
    ui.listRow('ID Ticketa', ui.code(t.id)),
    ui.listRow('Numer Podania', ui.code(`#${a.n}`), 'list'),
    ui.listRow('Stanowisko', ui.code(p?.name || a.pos), p?.emoji || 'users'),
    ...o.linie,
    ui.listRow('Status', ui.code(T().status[a.status] || a.status), STATUS_IKONA[a.status]),
    a.by ? ui.listRow('Zdecydował', `<@${a.by}>`, 'shield') : null,
    a.reason ? ui.listRow('Powód', ui.code(a.reason)) : null,
  ].filter(Boolean);
  const czeka = a.status === 'pending';
  return ui.panel({
    title: T().summaryTitle,
    blocks: [ui.quote(ui.e('wave'), `**Siema** <@${t.ownerId}>! ${T().intro}`), { text: kandydat, thumbnail: t.avatar }, 'sep', [info.join('\n'), ...o.bloki].join('\n')],
    rows: ui.stos(
      ui.button('tk:close', 'Zamknij Ticketa', ui.e('no')),
      ui.button('tk:set', 'Ustawienia Ticketa', ui.e('settings')),
      czeka ? ui.button(`rk:acc:${a.n}`, T().accept, ui.e('heart')) : null,
      czeka ? ui.button(`rk:rej:${a.n}`, T().reject, ui.e('minus')) : null,
    ),
    banner: 'rekrutacja',
    footer: T().summaryTitle,
  });
}

// ───────────── karta na kanale „podania” (dla ekipy) ─────────────
function buildKarta(a) {
  const p = pozycja(a.pos);
  const otwarty = ticketOtwarty(a);
  const krotkie = pytania(p)
    .filter((q) => q.style !== 'paragraph' && a.answers?.[q.id])
    .map((q) => wiersz(bezPyt(q.label), ui.code(String(a.answers[q.id]).replace(/\n+/g, ' ').slice(0, 120)), 'chat'));
  const dane = [
    wiersz('Kandydat', `<@${a.userId}> ${ui.code(a.tag)}`, 'user'),
    wiersz('Stanowisko', ui.code(p?.name || a.pos), p?.emoji || 'users'),
    ...krotkie,
    wiersz('Status', ui.code(T().status[a.status] || a.status), STATUS_IKONA[a.status]),
    a.by ? wiersz('Zdecydował', `<@${a.by}>`, 'shield') : null,
    a.reason ? wiersz('Powód', ui.code(a.reason), 'info') : null,
    wiersz('Ticket', otwarty ? `<#${a.ticketId}>` : ui.code('zamknięty'), 'ticket'),
  ].filter(Boolean);
  const guziki = [
    a.status === 'pending' ? ui.button(`rk:acc:${a.n}`, T().accept, ce('heart')) : null,
    a.status === 'pending' ? ui.button(`rk:rej:${a.n}`, T().reject, ce('minus')) : null,
    otwarty && a.guildId ? ui.linkButton(`https://discord.com/channels/${a.guildId}/${a.ticketId}`, T().openTicket, ce('lock')) : null,
  ].filter(Boolean);
  return ui.panel({
    title: `${T().cardTitle} #${a.n}`,
    blocks: [{ text: dane.join('\n'), thumbnail: a.avatar }],
    rows: guziki.length ? [ui.buttons(...guziki)] : [],
    footer: T().title,
  });
}
async function odswiezKarte(client, a) {
  if (!a?.cardChannelId || !a.cardMsgId) return;
  const ch = await client.channels.fetch(a.cardChannelId).catch(() => null);
  const msg = ch && (await ch.messages.fetch(a.cardMsgId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(buildKarta(a))).catch((e) => console.error('⚠️ Karta podania:', e.message));
}

// ───────────── okienka ─────────────
function okienko(p) {
  const m = new ModalBuilder().setCustomId(`rk:send:${p.id}`).setTitle(ui.tnij(ui.fill(T().modalTitle, { stanowisko: p.name }), 45));
  for (const q of pytania(p)) {
    const i = new TextInputBuilder()
      .setCustomId(q.id)
      .setStyle(q.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
      .setRequired(q.required !== false)
      .setMaxLength(q.max || 200);
    if (q.placeholder) i.setPlaceholder(ui.tnij(q.placeholder, 100));
    m.addLabelComponents(new LabelBuilder().setLabel(ui.tnij(q.label, 45)).setTextInputComponent(i));
  }
  return m;
}
const okienkoOdrzuc = (a) =>
  new ModalBuilder()
    .setCustomId(`rk:rejm:${a.n}`)
    .setTitle(`${T().reject} #${a.n}`)
    .addLabelComponents(
      new LabelBuilder()
        .setLabel(T().reasonLabel)
        .setTextInputComponent(new TextInputBuilder().setCustomId('powod').setStyle(TextInputStyle.Paragraph).setRequired(false).setMaxLength(300).setPlaceholder(T().reasonPlaceholder)),
    );

// czy osoba może złożyć podanie (inne w trakcie, odstęp między podaniami)
function blokada(userId) {
  const r = R();
  if (Object.values(r.apps).some((a) => a.userId === userId && a.status === 'pending' && !a.ticketClosed)) return T().pending;
  const za = (r.last[userId] || 0) + (C().cooldownDays || 0) * 86400;
  if (ui.now() < za) return ui.fill(T().cooldown, { czas: ui.ts(za, 'R') });
  return null;
}

// ───────────── decyzja Zarządu ─────────────
async function decyzja(interaction, a, status, powod = null) {
  const guild = interaction.guild;
  const client = interaction.client;
  Object.assign(a, { status, by: interaction.user.id, reason: powod, decidedAt: ui.now() });
  zapisz();
  await interaction.deferUpdate().catch(() => {});
  const p = pozycja(a.pos);
  const nazwa = ui.code(p?.name || a.pos);
  let ranga = true;
  if (status === 'accepted') {
    const rid = ids.roleId(p?.role);
    const m = rid && (await guild.members.fetch(a.userId).catch(() => null));
    ranga = Boolean(m && (await m.roles.add(rid, `${config.name} – rekrutacja: ${p?.name}`).then(() => true).catch(() => false)));
  }
  // ticket: podsumowanie bez przycisków decyzji, nowa nazwa kanału, wiadomość dla kandydata
  const t = db.load('tickets').open[a.ticketId];
  if (t) {
    t.recStatus = status;
    db.save('tickets');
    await tickety().odswiezPodsumowanie(client, t);
    tickety().ustawKanal(client, t).catch(() => {});
    const ch = await guild.channels.fetch(a.ticketId).catch(() => null);
    const linie = [ui.quote(ui.e(status === 'accepted' ? 'party' : 'info'), ui.fill(status === 'accepted' ? T().acceptedTicket : T().rejectedTicket, { user: `<@${a.userId}>`, stanowisko: nazwa })), powod ? ui.listRow('Powód', ui.code(powod)) : null];
    if (ch) await ch.send(ui.info(linie.filter(Boolean), { mentions: { users: [a.userId] } })).catch(() => {});
  }
  await odswiezKarte(client, a);
  const u = await client.users.fetch(a.userId).catch(() => null);
  const pv = ui.panel({
    title: T().dmTitle,
    blocks: [[linia(status === 'accepted' ? 'party' : 'info', ui.fill(status === 'accepted' ? T().dmAccepted : T().dmRejected, { stanowisko: nazwa, marka: ui.marka() })), powod ? wiersz('Powód', ui.code(powod), 'info') : null].filter(Boolean).join('\n')],
    footer: T().dmTitle,
  });
  const dm = u && (await u.send(pv).catch(() => null));
  const gdzie = [dm ? 'Kandydat dostał __PV__.' : 'PV **zablokowane**.', status === 'accepted' && !ranga ? T().noRole : null].filter(Boolean).join(' ');
  await interaction.followUp(ui.notice(ui.fill(status === 'accepted' ? T().acceptedOk : T().rejectedOk, { gdzie }), status === 'accepted' ? 'ok' : 'info')).catch(() => {});
  return log(guild, status === 'accepted' ? 'Podanie Przyjęte' : 'Podanie Odrzucone', [
    ui.row(ui.e('list'), 'Podanie', ui.code(`#${a.n}`)),
    ui.row(ui.e('user'), 'Kandydat', `<@${a.userId}>`),
    ui.row(ui.e(p?.emoji || 'users'), 'Stanowisko', nazwa),
    ui.row(ui.e('shield'), 'Zdecydował', `<@${interaction.user.id}>`),
    powod ? ui.row(ui.e('info'), 'Powód', ui.code(powod)) : null,
  ].filter(Boolean));
}

// ───────────── obsługa rk:* ─────────────
async function handle(interaction) {
  const [, akcja, a1] = interaction.customId.split(':');
  const uid = interaction.user.id;

  if (akcja === 'pick') {
    const odp = await (async () => {
      const p = pozycja(interaction.values[0]);
      if (!p || !(C().open || []).includes(p.id)) return interaction.reply(ui.notice(T().closed, 'info'));
      const b = blokada(uid);
      if (b) return interaction.reply(ui.notice(b, 'info'));
      return interaction.showModal(okienko(p));
    })();
    await registry.reset(interaction, 'recruitment'); // menu wraca do „nic nie wybrano”
    return odp;
  }

  if (akcja === 'send') {
    const p = pozycja(a1);
    if (!p || !(C().open || []).includes(p.id)) return interaction.reply(ui.notice(T().closed, 'info'));
    const b = blokada(uid);
    if (b) return interaction.reply(ui.notice(b, 'info'));
    const answers = {};
    for (const q of pytania(p)) {
      const v = (interaction.fields.getTextInputValue(q.id) || '').trim();
      if (v) answers[q.id] = v;
    }
    const r = R();
    r.counter = (r.counter || 0) + 1;
    const a = {
      n: r.counter,
      guildId: interaction.guildId,
      userId: uid,
      tag: interaction.user.username,
      avatar: interaction.user.displayAvatarURL({ extension: 'png', size: 256 }),
      created: Math.floor(interaction.user.createdTimestamp / 1000),
      pos: p.id,
      answers,
      status: 'pending',
      at: ui.now(),
    };
    r.apps[a.n] = a;
    zapisz();
    const t = await tickety().createTicket(interaction, 'rekrutacja', { answers, extra: { app: a.n, recStatus: 'pending' }, opened: T().opened });
    if (!t) {
      // limit ticketów / błąd – podanie się nie liczy
      delete r.apps[a.n];
      r.counter -= 1;
      zapisz();
      return null;
    }
    a.ticketId = t.channelId;
    r.last[uid] = ui.now();
    zapisz();
    const kid = ids.channelId('applications');
    const kch = kid && (await interaction.guild.channels.fetch(kid).catch(() => null));
    const karta = kch && (await kch.send(buildKarta(a)).catch((e) => console.error('⚠️ Karta podania:', e.message)));
    if (karta) Object.assign(a, { cardChannelId: kch.id, cardMsgId: karta.id });
    zapisz();
    return log(interaction.guild, 'Nowe Podanie', [
      ui.row(ui.e('list'), 'Podanie', ui.code(`#${a.n}`)),
      ui.row(ui.e('user'), 'Kandydat', `<@${uid}> ${ui.code(a.tag)}`),
      ui.row(ui.e(p.emoji), 'Stanowisko', ui.code(p.name)),
      ui.row(ui.e('ticket'), 'Ticket', `<#${t.channelId}>`),
    ]);
  }

  // decyzje – tylko Właściciel i Zarząd
  if (!zarzad(interaction.member)) return interaction.reply(ui.notice(T().noPerm, 'err'));
  const a = R().apps[a1];
  if (!a) return interaction.reply(ui.notice(T().gone, 'err'));
  if (a.status !== 'pending') return interaction.reply(ui.notice(T().decided, 'info'));
  if (akcja === 'acc') return decyzja(interaction, a, 'accepted');
  if (akcja === 'rej') return interaction.showModal(okienkoOdrzuc(a));
  if (akcja === 'rejm') return decyzja(interaction, a, 'rejected', (interaction.fields.getTextInputValue('powod') || '').trim().slice(0, 300) || null);
  return null;
}

// ticket rekrutacji zamknięty → karta na „podania” pokazuje „zamknięty”, kandydat może złożyć nowe podanie po odstępie
async function poZamknieciu(client, t) {
  const a = R().apps[t.app];
  if (!a) return;
  a.ticketClosed = true;
  zapisz();
  await odswiezKarte(client, a);
}
// po restarcie: tickety usunięte, gdy bot nie działał → karty dostają „zamknięty”
async function cleanup(client) {
  for (const a of Object.values(R().apps)) {
    if (a.ticketClosed || !a.ticketId || db.load('tickets').open[a.ticketId]) continue;
    await poZamknieciu(client, { app: a.n });
  }
}

module.exports = { buildPanel, buildTicket, buildKarta, handle, poZamknieciu, cleanup, otwarte };
