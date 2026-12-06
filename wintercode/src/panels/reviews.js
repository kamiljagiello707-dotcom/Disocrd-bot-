// ❄️ WinterCode︲OPINIE – panel „Wystaw opinię” zawsze na dole kanału, okienko z 3 ocenami (jak w AquaCode),
// karta opinii z awatarem (Twórca, Realizator, Treść, Co możemy poprawić + oceny), reakcja 💙, licznik w nazwie kanału
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, StringSelectMenuBuilder } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const counters = require('../counters.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.reviews;
const R = () => db.load('reviews');
const zapisz = () => db.save('reviews');
const RC = () => config.reviews;

const OCENY = [
  [5, 'Sztos, polecam'],
  [4, 'Dobrze'],
  [3, 'Może być'],
  [2, 'Słabo'],
  [1, 'Źle'],
];
const srednia = (o) => (o.oceny?.length ? o.oceny.reduce((s, n) => s + n, 0) / o.oceny.length : 0);
const fmt = (n) => (Math.round(n * 10) / 10).toFixed(1);

// ───────────── panel (zawsze na dole kanału) ─────────────
function buildReviewsPanel() {
  const r = R();
  const lista = r.list || [];
  const sr = lista.length ? lista.reduce((s, o) => s + srednia(o), 0) / lista.length : 0;
  return ui.panel({
    title: T().title,
    blocks: [
      [
        ui.quote(ui.e('review'), T().p1),
        '',
        ui.dane('Wszystkich Opinii', ui.code(r.count)),
        ui.dane('Średnia Ocena', lista.length ? `${ui.code(ui.stars(Math.round(sr)))} ${ui.code(`${fmt(sr)} / 5`)}` : ui.code('jeszcze brak - bądź pierwszy!')),
        '',
        ui.cta(T().cta),
      ].join('\n'),
    ],
    rows: [ui.buttons(ui.button('op:new', T().button, ui.e('pencil')))],
    banner: 'opinie',
    footer: T().footer,
  });
}
registry.register('reviews', () => buildReviewsPanel());
counters.register('reviews', () => R().count);

// ───────────── karta opinii ─────────────
const wartosc = (s) => {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  return t.length > 120 ? `\n\`\`\`\n${String(s).replace(/```/g, 'ˋˋˋ').trim().slice(0, 900)}\n\`\`\`` : ui.code(t);
};
function buildKarta(o) {
  const osoby = [
    ui.quote(ui.e('user'), `**Twórca Opinii:** <@${o.userId}>`),
    o.realizator ? ui.quote(ui.e('support'), `**Realizator:** <@${o.realizator}>`) : null,
    ui.quote(ui.e('review'), `**Treść:** ${wartosc(o.tresc)}`),
    o.popraw ? ui.quote(ui.e('idea'), `**Co Możemy Poprawić:** ${wartosc(o.popraw)}`) : null,
  ].filter(Boolean);
  const oceny = RC().ratings.map((k, i) => ui.dane(k.label, ui.code(ui.stars(o.oceny[i] || 0))));
  oceny.push(ui.dane('Średnia', ui.code(`${fmt(srednia(o))} / 5`)));
  return ui.panel({
    title: `${T().cardTitle} #${o.n}`,
    blocks: [{ text: osoby.join('\n'), thumbnail: o.avatar }, 'sep', oceny.join('\n')],
    footer: T().footer,
  });
}

// ───────────── okienko ─────────────
function okienko() {
  const m = new ModalBuilder().setCustomId('op:modal').setTitle('Wystaw Opinię');
  for (const k of RC().ratings.slice(0, 3)) {
    const menu = new StringSelectMenuBuilder()
      .setCustomId(`o_${k.id}`)
      .setPlaceholder(`${ui.raw('star')}${ui.sep()}Wybierz ocenę`)
      .addOptions(OCENY.map(([n, l]) => ({ label: ui.tnij(`${ui.sep()}${n}/5 - ${l}`, 100), value: String(n), emoji: ui.parseEmoji(ui.e('star')) })));
    m.addLabelComponents(new LabelBuilder().setLabel(k.label).setStringSelectMenuComponent(menu));
  }
  m.addLabelComponents(
    new LabelBuilder()
      .setLabel('Treść opinii')
      .setTextInputComponent(new TextInputBuilder().setCustomId('tresc').setStyle(TextInputStyle.Paragraph).setRequired(true).setMinLength(5).setMaxLength(600).setPlaceholder('Co Ci się u nas podobało? Jak poszła realizacja?')),
    new LabelBuilder()
      .setLabel('Co możemy poprawić? (opcjonalnie)')
      .setTextInputComponent(new TextInputBuilder().setCustomId('popraw').setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(200).setPlaceholder('np. szybsza odpowiedź na tickecie')),
  );
  return m;
}

// ostatni realizator klienta (z zrealizowanych ticketów)
const realizator = (userId) => [...(db.load('orders').list || [])].reverse().find((x) => x.userId === userId)?.by || null;

// ───────────── obsługa op:* ─────────────
async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  const uid = interaction.user.id;
  const r = R();
  const ostatnia = r.last?.[uid] || 0;
  const za = ostatnia + RC().cooldownHours * 3600;
  if (akcja === 'new' || akcja === 'modal') {
    if (RC().onlyClients && !ids.isStaff(interaction.member) && !interaction.member?.roles?.cache?.has(ids.roleId('client'))) return interaction.reply(ui.notice(T().onlyClients, 'err'));
    if (za > ui.now() && !ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(ui.fill(T().cooldown, { czas: ui.ts(za, 'R') }), 'info'));
  }
  if (akcja === 'new') return interaction.showModal(okienko());
  if (akcja === 'modal') {
    await interaction.deferReply({ flags: ui.EPH });
    const oceny = RC().ratings.slice(0, 3).map((k) => Math.max(1, Math.min(5, Number(interaction.fields.getStringSelectValues(`o_${k.id}`)?.[0]) || 5)));
    const o = {
      n: r.count + 1,
      userId: uid,
      tag: interaction.user.username,
      avatar: interaction.user.displayAvatarURL({ extension: 'png', size: 256 }),
      realizator: realizator(uid),
      oceny,
      tresc: String(interaction.fields.getTextInputValue('tresc') || '').trim().slice(0, 600),
      popraw: String(interaction.fields.getTextInputValue('popraw') || '').trim().slice(0, 200),
      at: ui.now(),
    };
    const id = ids.channelId('reviews');
    const ch = (id && (await interaction.guild.channels.fetch(id).catch(() => null))) || interaction.channel;
    const msg = await ch.send(buildKarta(o)).catch((e) => console.error('⚠️ Opinia:', e.message));
    if (!msg) return interaction.editReply(ui.forEdit(ui.notice(config.texts.errors.generic, 'err')));
    await msg.react(RC().reaction || '💙').catch(() => {});
    o.messageId = msg.id;
    r.count += 1;
    r.list = [...(r.list || []), o].slice(-2000);
    r.last = { ...(r.last || {}), [uid]: o.at };
    zapisz();
    counters.odswiez(interaction.client, 'reviews');
    registry.przyklej(ch, 'reviews', RC().stickyDelay);
    await interaction.editReply(ui.forEdit(ui.notice(T().thanks, 'ok')));
    return log(interaction.guild, 'Nowa Opinia', [
      ui.row(ui.e('list'), 'Numer', ui.code(`#${o.n}`)),
      ui.row(ui.e('user'), 'Kto', `<@${uid}> ${ui.code(o.tag)}`),
      ui.row(ui.e('star'), 'Średnia', ui.code(`${fmt(srednia(o))} / 5`)),
      ui.row(ui.e('review'), 'Kanał', `<#${ch.id}>`),
    ]);
  }
  return null;
}

// /licznik opinie – ręczna zmiana licznika
async function ustawLicznik(guild, liczba) {
  R().count = Math.max(0, liczba);
  zapisz();
  counters.odswiez(guild.client, 'reviews');
  await registry.refresh(guild.client, 'reviews');
}

module.exports = { buildReviewsPanel, buildKarta, handle, ustawLicznik };
