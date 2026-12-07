// ⚡ VoltCode ▸ OPINIE – przycisk → okienko (ocena, produkt, treść) → karta opinii z awatarem na #opinie,
// reakcja ⚡, licznik w nazwie kanału, średnia ocen na panelu, a panel zawsze wraca na dół kanału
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
const srednia = () => (R().list.length ? R().list.reduce((a, x) => a + x.stars, 0) / R().list.length : 0);

counters.register('reviews', () => R().count);

function buildReviewsPanel() {
  const n = R().count;
  return ui.panel({
    title: T().title,
    lead: T().lead,
    blocks: [[ui.row(ui.e('review'), 'Opinii', ui.code(n)), ui.row(ui.e('star'), 'Średnia', n ? `${ui.code(ui.stars(srednia()))} ${ui.code(srednia().toFixed(2))}` : ui.code('jeszcze brak'))].join('\n'), ui.cta(T().cta)],
    rows: [ui.buttons(ui.button('rv:open', T().button, ui.e('pencil'), 'green'))],
    banner: 'opinie',
    footer: 'Opinie',
  });
}
registry.register('reviews', () => buildReviewsPanel());

function buildOpinia(o) {
  return ui.panel({
    title: `Opinia #${o.id}`,
    section: 'Opinie',
    lead: `${ui.stars(o.stars)} od <@${o.userId}>`,
    thumb: o.avatar,
    blocks: [
      [o.product ? ui.row(ui.e('box'), 'Produkt', ui.code(o.product)) : null, ui.row(ui.e('star'), 'Ocena', ui.code(`${o.stars}/5`)), ui.row(ui.e('calendar'), 'Dodana', ui.ts(o.at, 'R'))].filter(Boolean).join('\n'),
      ui.quote(o.text),
      o.better ? `-# ${ui.e('idea')} Co poprawić: ${o.better}` : null,
    ],
    footer: 'Opinie',
  });
}

// panel zawsze na dole kanału
let timer = null;
function przyklej(channel) {
  clearTimeout(timer);
  timer = setTimeout(async () => {
    const panele = db.load('panels');
    const stary = panele.reviews?.channelId === channel.id && (await channel.messages.fetch(panele.reviews.messageId).catch(() => null));
    const nowy = await channel.send(buildReviewsPanel()).catch(() => null);
    if (!nowy) return;
    if (stary) await stary.delete().catch(() => {});
    panele.reviews = { channelId: channel.id, messageId: nowy.id };
    db.save('panels');
  }, 2000);
}

function modal() {
  const ocena = new StringSelectMenuBuilder()
    .setCustomId('stars')
    .setPlaceholder('Wybierz ocenę')
    .addOptions([5, 4, 3, 2, 1].map((n) => ({ label: `${'⭐'.repeat(n)}  ${n}/5`, value: String(n) })));
  const txt = (id, label, styl, wymagane, max, placeholder) => {
    const i = new TextInputBuilder().setCustomId(id).setStyle(styl).setRequired(wymagane).setMaxLength(max);
    if (placeholder) i.setPlaceholder(placeholder);
    return new LabelBuilder().setLabel(label).setTextInputComponent(i);
  };
  return new ModalBuilder()
    .setCustomId('rv:send')
    .setTitle('Wystaw opinię')
    .addLabelComponents(
      new LabelBuilder().setLabel('Ocena').setStringSelectMenuComponent(ocena),
      txt('produkt', 'Co kupiłeś? (opcjonalnie)', TextInputStyle.Short, false, 60, 'np. Sklep Internetowy'),
      txt('tresc', 'Twoja opinia', TextInputStyle.Paragraph, true, 600, 'Jak poszło? Szybko, sprawnie, polecasz?'),
      txt('poprawa', 'Co możemy poprawić? (opcjonalnie)', TextInputStyle.Paragraph, false, 300),
    );
}

async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  const uid = interaction.user.id;
  if (akcja === 'open') {
    const klient = ids.roleId('client');
    if (config.reviews.onlyClients && klient && !interaction.member.roles.cache.has(klient) && !ids.isStaff(interaction.member)) return interaction.reply(ui.notice(T().onlyClients, 'warn'));
    const ostatnia = R().last[uid] || 0;
    const za = ostatnia + config.reviews.cooldownHours * 3600;
    if (ui.now() < za) return interaction.reply(ui.notice(ui.fill(T().cooldown, { czas: ui.ts(za, 'R') }), 'warn'));
    return interaction.showModal(modal());
  }
  if (akcja === 'send') {
    const tresc = (interaction.fields.getTextInputValue('tresc') || '').trim();
    if (tresc.length < config.reviews.minLength) return interaction.reply(ui.notice(ui.fill(T().tooShort, { min: config.reviews.minLength }), 'err'));
    const id = ids.channelId('reviews');
    const ch = id && (await interaction.guild.channels.fetch(id).catch(() => null));
    if (!ch) return interaction.reply(ui.notice(config.texts.errors.noSetup, 'err'));
    const r = R();
    const o = {
      id: r.count + 1,
      userId: uid,
      avatar: interaction.user.displayAvatarURL({ extension: 'png', size: 256 }),
      stars: Math.max(1, Math.min(5, Number(interaction.fields.getStringSelectValues('stars')?.[0]) || 5)),
      product: (interaction.fields.getTextInputValue('produkt') || '').trim().slice(0, 60) || null,
      text: tresc.replace(/```/g, 'ˋˋˋ'),
      better: (interaction.fields.getTextInputValue('poprawa') || '').trim().replace(/\n+/g, ' ').slice(0, 300) || null,
      at: ui.now(),
    };
    const msg = await ch.send(buildOpinia(o)).catch((e) => console.error('⚠️ Opinia:', e.message));
    if (!msg) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    if (config.reviews.react) await msg.react(config.reviews.react).catch(() => {});
    o.messageId = msg.id;
    r.count += 1;
    r.list = [...r.list, o].slice(-1000);
    r.last[uid] = ui.now();
    zapisz();
    await interaction.reply(ui.notice(T().thanks, 'ok'));
    counters.odswiez(interaction.client, 'reviews');
    przyklej(ch);
    registry.refreshSoon(interaction.client, 'admin');
    return log(interaction.guild, 'Nowa Opinia', [ui.row(ui.e('user'), 'Kto', `<@${uid}>`), ui.row(ui.e('star'), 'Ocena', ui.code(ui.stars(o.stars))), ui.row(ui.e('review'), 'Wiadomość', msg.url)]);
  }
  return null;
}

module.exports = { buildReviewsPanel, buildOpinia, handle, srednia };
