// 💎 FalityShop︲OPINIE – panel „WYSTAW OPINIĘ” (3 linie ze strzałką + przycisk) zawsze na dole #opinie,
// okienko (ocena 1–5, treść, co kupiłeś, sprzedawca) → karta opinii z awatarem, reakcja, licznik w nazwie kanału.
// Jedna opinia na X godzin od osoby (config.opinie.cooldownGodz). Usunięta karta schodzi z licznika.
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, StringSelectMenuBuilder, UserSelectMenuBuilder } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const counters = require('../counters.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.opinie;
const O = () => db.load('opinie');
const zapisz = () => db.save('opinie');

// ───────────── panel ─────────────
function buildPanel() {
  return ui.panel({
    title: T().title,
    blocks: [ui.quote(null, [T().p1, T().p2, T().p3].join('\n'))],
    rows: [ui.buttons(ui.button('op:start', T().button, ui.e('pencil')))],
    banner: 'opinie',
  });
}
registry.register('opinie', () => buildPanel());

// panel zawsze na dole kanału (po każdej opinii wraca pod spód)
let stickyTimer = null;
function przyklejPanel(channel) {
  clearTimeout(stickyTimer);
  stickyTimer = setTimeout(async () => {
    const panele = db.load('panels');
    const stary = panele.opinie?.channelId === channel.id && (await channel.messages.fetch(panele.opinie.messageId).catch(() => null));
    const nowy = await channel.send(buildPanel()).catch(() => null);
    if (!nowy) return;
    if (stary) await stary.delete().catch(() => {});
    panele.opinie = { channelId: channel.id, messageId: nowy.id };
    db.save('panels');
  }, (config.opinie.stickyDelay ?? 3) * 1000);
  stickyTimer.unref?.();
}

counters.register('opinie', () => O().count);

// ───────────── okienko ─────────────
const OCENY = [5, 4, 3, 2, 1];
function modalOpinii() {
  const ocena = new StringSelectMenuBuilder()
    .setCustomId('ocena')
    .setPlaceholder(ui.tight(`⭐ ${ui.sep()} Wybierz ocenę`))
    .addOptions(OCENY.map((n) => ({ label: ui.tight(`${ui.sep()} ${n}/5`), value: String(n), description: ui.stars(n), emoji: ui.parseEmoji(ui.e('star')) })));
  const sprzedawca = new UserSelectMenuBuilder().setCustomId('sprzedawca').setRequired(false).setMinValues(0).setMaxValues(1);
  return new ModalBuilder()
    .setCustomId('op:m')
    .setTitle('Wystaw opinię')
    .addLabelComponents(
      new LabelBuilder().setLabel('Jak nas oceniasz?').setStringSelectMenuComponent(ocena),
      new LabelBuilder().setLabel('Twoja opinia').setTextInputComponent(new TextInputBuilder().setCustomId('tresc').setStyle(TextInputStyle.Paragraph).setRequired(true).setMinLength(5).setMaxLength(500).setPlaceholder('np. Szybko, sprawnie i bez stresu - polecam!')),
      new LabelBuilder().setLabel('Co kupiłeś? (opcjonalnie)').setTextInputComponent(new TextInputBuilder().setCustomId('zakup').setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(60).setPlaceholder('np. 1.5M$ Anarchia LifeSteal')),
      new LabelBuilder().setLabel('Kto Cię obsłużył? (opcjonalnie)').setUserSelectMenuComponent(sprzedawca),
    );
}

// ───────────── karta opinii ─────────────
function buildKarta(o) {
  const glowa = [
    ui.row(ui.e('user'), 'Autor Opinii', `<@${o.userId}>`),
    ui.row(ui.e('star'), 'Ocena', ui.code(ui.stars(o.ocena))),
    o.sellerId ? ui.row(ui.e('claim'), 'Sprzedawca', `<@${o.sellerId}>`) : null,
    o.zakup ? ui.row(ui.e('cart'), 'Zakup', ui.code(o.zakup)) : null,
  ]
    .filter(Boolean)
    .join('\n');
  return ui.panel({
    title: T().cardTitle,
    blocks: [{ text: glowa, thumbnail: o.avatar }, `${ui.linia(ui.e('review'), '**Treść Opinii:**')}\n\`\`\`\n${String(o.tresc).replace(/```/g, 'ˋˋˋ')}\n\`\`\``],
    footerExtra: `opinia #${o.nr}`,
    mentions: { users: [] },
  });
}

async function reaguj(msg) {
  const e = ui.e('heart');
  if (e.startsWith('<') && (await msg.react(e).then(() => true).catch(() => false))) return;
  await msg.react('❤️').catch(() => {});
}

// ───────────── obsługa op:* ─────────────
async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  const uid = interaction.user.id;
  const czekaj = () => {
    const ost = O().last?.[uid] || 0;
    const za = ost + (config.opinie.cooldownGodz || 0) * 3600;
    return za > ui.now() ? za : 0;
  };
  if (akcja === 'start') {
    if (db.load('blacklist').list?.[uid]) return interaction.reply(ui.notice(config.texts.tickets.blacklisted, 'err'));
    const za = czekaj();
    if (za) return interaction.reply(ui.notice(ui.fill(T().cooldown, { czas: ui.ts(za, 'R') }), 'info'));
    return interaction.showModal(modalOpinii());
  }
  if (akcja === 'm') {
    const za = czekaj();
    if (za) return interaction.reply(ui.notice(ui.fill(T().cooldown, { czas: ui.ts(za, 'R') }), 'info'));
    const ocena = Number(interaction.fields.getStringSelectValues('ocena')?.[0]);
    if (!OCENY.includes(ocena)) return interaction.reply(ui.notice(T().badOcena, 'err'));
    const tresc = (interaction.fields.getTextInputValue('tresc') || '').trim().slice(0, 500);
    const zakup = (interaction.fields.getTextInputValue('zakup') || '').trim().slice(0, 60) || null;
    let sellerId = null;
    try {
      sellerId = interaction.fields.getSelectedUsers('sprzedawca')?.first()?.id || null;
    } catch {
      sellerId = null;
    }
    if (sellerId === uid) sellerId = null;
    const id = ids.channelId('opinie');
    const ch = id && (await interaction.guild.channels.fetch(id).catch(() => null));
    if (!ch) return interaction.reply(ui.notice(config.texts.errors.noSetup, 'err'));
    await interaction.deferReply({ flags: ui.EPH });
    const o = O();
    const wpis = { nr: (o.count || 0) + 1, userId: uid, sellerId, ocena, tresc, zakup, avatar: interaction.user.displayAvatarURL({ extension: 'png', size: 256 }), at: ui.now() };
    const msg = await ch.send(buildKarta(wpis)).catch((e) => console.error('⚠️ Opinia:', e.message));
    if (!msg) return interaction.editReply(ui.forEdit(ui.notice(config.texts.errors.generic, 'err')));
    wpis.messageId = msg.id;
    o.count = wpis.nr;
    o.list = [...(o.list || []), wpis].slice(-2000);
    o.last = { ...(o.last || {}), [uid]: ui.now() };
    zapisz();
    await reaguj(msg);
    await interaction.editReply(ui.forEdit(ui.notice(T().dzieki, 'ok')));
    counters.odswiez(interaction.client, 'opinie');
    przyklejPanel(ch);
    registry.refreshSoon(interaction.client, 'stats');
    return log(interaction.guild, 'Nowa Opinia', [ui.row(ui.e('user'), 'Autor', `<@${uid}>`), ui.row(ui.e('star'), 'Ocena', ui.code(ui.stars(ocena))), sellerId ? ui.row(ui.e('claim'), 'Sprzedawca', `<@${sellerId}>`) : null, ui.row(ui.e('link'), 'Wiadomość', msg.url)].filter(Boolean));
  }
  return null;
}

// usunięta karta opinii (np. fałszywa) – schodzi z licznika
async function onDelete(message) {
  if (!message.guildId || message.channelId !== ids.channelId('opinie')) return;
  const o = O();
  const i = (o.list || []).findIndex((x) => x.messageId === message.id);
  if (i < 0) return;
  o.list.splice(i, 1);
  o.count = Math.max(0, (o.count || 0) - 1);
  zapisz();
  if (message.client) counters.odswiez(message.client, 'opinie');
}

// średnia ocen (statystyki)
const srednia = () => {
  const l = O().list || [];
  return l.length ? l.reduce((a, x) => a + x.ocena, 0) / l.length : 0;
};

module.exports = { buildPanel, buildKarta, modalOpinii, handle, onDelete, srednia, przyklejPanel };
