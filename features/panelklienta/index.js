// Funkcja: Panel klienta – statystyki, historia zakupów, topka klientów, przenoszenie rang.
const { LabelBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const config = require('../../config');
const builder = require('../../utils/messageBuilder');
const ui = require('../../utils/components');
const f = require('../../utils/format');
const shop = require('../../database/shop');
const { ensurePanel } = require('../../utils/panels');
const { replies, resetMessage, sendTo, page } = require('../../utils/feature');
const service = require('./service');

const TITLE = 'Panel klienta';
const { err, ok } = replies(TITLE);
const cfg = () => config.clientPanel;
const HISTORY_PER_PAGE = 8;

function panel(guild) {
  return builder.build({
    guild, title: TITLE,
    blocks: [[
      f.line(':portfel:', 'Chcesz sprawdzić swoje **zakupy** albo **ranking** klientów?'),
      f.line(':strzalka_prawo:', '__Wybierz__ opcję z listy poniżej.'),
    ].join('\n')],
    image: cfg().banner,
    rows: [ui.selectRow({
      id: 'panelklienta:menu',
      options: [
        { value: 'stats', text: 'Moje statystyki', description: 'Liczba zamówień, wydana kwota i ranga.', icon: 'statystyki' },
        { value: 'history', text: 'Historia zakupów', description: 'Twoje ostatnie zamówienia.', icon: 'paragon' },
        { value: 'top', text: 'Topka klientów', description: 'Ranking klientów, którzy wydali najwięcej.', icon: 'topka' },
        { value: 'keygen', text: 'Wygeneruj klucz przeniesienia', description: 'Klucz do przeniesienia rang na nowe konto.', icon: 'klucz' },
        { value: 'keyuse', text: 'Użyj klucza przeniesienia', description: 'Przenieś rangi ze starego konta na to.', icon: 'odswiez' },
        { value: 'keydel', text: 'Usuń klucz przeniesienia', description: 'Unieważnij swój klucz.', icon: 'zakaz' },
      ],
    })],
  });
}

function statsView(guild, user) {
  const s = shop.clientStats(user.id);
  const next = [...config.shop.clientRanks].sort((a, b) => a.minSpent - b.minSpent).find((r) => r.minSpent > s.spent);
  const text = [
    f.title(':statystyki:', 'Twoje statystyki'),
    f.field(':koszyk:', 'Zamówienia', f.number(s.count)),
    f.field(':pieniadze:', 'Wydano', f.money(s.spent)),
    f.field(':medal:', 'Ranga', s.rank?.label ?? 'brak'),
    s.last ? f.fieldRaw(':zegar:', 'Ostatni zakup', f.ts(s.last, 'R')) : f.field(':zegar:', 'Ostatni zakup', 'brak'),
    next ? f.hint(':info:', `Do rangi **${next.label}** brakuje ${f.money(next.minSpent - s.spent)}.`) : null,
  ].filter(Boolean).join('\n');
  const avatar = user.displayAvatarURL?.({ size: 128, extension: 'png' });
  return builder.build({ guild, title: TITLE, ephemeral: true, blocks: [avatar ? { text, thumbnail: avatar } : text] });
}

function historyView(guild, userId, pageIndex, ephemeral) {
  const { items, page: p, pages } = page(shop.ordersOf(userId), pageIndex, HISTORY_PER_PAGE);
  const lines = [f.title(':paragon:', 'Historia zakupów')];
  if (!items.length) lines.push(f.line(':info:', 'Nie masz jeszcze zamówień. Zajrzyj do **naszych produktów**!'));
  for (const o of items) lines.push(f.line(':paczka:', `**${o.qty}x ${f.esc(f.truncate(o.product, 40))}** · __${f.money(o.amount)}__ · ${f.ts(o.createdAt, 'd')}`));
  if (pages > 1) lines.push(f.hint(':info:', `Strona ${p + 1} z ${pages}`));
  const rows = pages > 1 ? ui.buttonRows(
    ui.button({ id: `panelklienta:hist:${p - 1}`, text: 'Poprzednia', icon: 'strzalka_lewo', disabled: p === 0 }),
    ui.button({ id: `panelklienta:hist:${p + 1}`, text: 'Następna', icon: 'strzalka_prawo', disabled: p >= pages - 1 }),
  ) : undefined;
  return builder.build({ guild, title: TITLE, ephemeral, blocks: [lines.join('\n')], rows });
}

function topView(guild, userId) {
  const top = shop.topClients(10);
  const icons = [':nr1:', ':nr2:', ':nr3:'];
  const lines = [f.title(':topka:', 'Topka klientów')];
  if (!top.length) lines.push(f.line(':info:', 'Ranking jest jeszcze pusty.'));
  top.forEach((t, i) => lines.push(`> ${icons[i] ?? ':medal:'} ︲ **#${i + 1}** <@${t.userId}> · __${f.money(t.spent)}__`));
  const place = shop.topClients(Infinity).findIndex((t) => t.userId === userId);
  if (place >= 0) lines.push(f.hint(':strzalka_prawo:', `Twoje miejsce: #${place + 1}`));
  return builder.build({ guild, title: TITLE, ephemeral: true, blocks: [lines.join('\n')] });
}

function keyView(guild, key, created) {
  return builder.build({
    guild, title: TITLE, ephemeral: true,
    blocks: [[
      f.title(':klucz:', created ? 'Nowy klucz przeniesienia' : 'Twój klucz przeniesienia'),
      f.code(key),
      f.hint(':ostrzezenie:', 'Nie pokazuj klucza nikomu. Użyj go na nowym koncie w tym panelu.'),
    ].join('\n')],
  });
}

const keyModal = () => new ModalBuilder().setCustomId('panelklienta:use').setTitle(ui.label('Przeniesienie rang'))
  .addLabelComponents(new LabelBuilder().setLabel('Klucz przeniesienia').setDescription('Klucz wygenerowany na starym koncie, np. XMAS-ABC123-DEF456.')
    .setTextInputComponent(new TextInputBuilder().setCustomId('klucz').setStyle(TextInputStyle.Short).setRequired(true).setMinLength(10).setMaxLength(30).setPlaceholder('XMAS-…')));

async function menu(interaction) {
  const { guild, user } = interaction;
  const action = interaction.values[0];
  if (action === 'stats') await interaction.reply(statsView(guild, user));
  else if (action === 'history') await interaction.reply(historyView(guild, user.id, 0, true));
  else if (action === 'top') await interaction.reply(topView(guild, user.id));
  else if (action === 'keygen') {
    if (!shop.ordersOf(user.id).length) await err(interaction, 'Nie masz jeszcze zamówień – nie ma czego przenosić.');
    else { const { key, created } = shop.createTransferKey(user.id); await interaction.reply(keyView(guild, key, created)); }
  } else if (action === 'keydel') {
    if (shop.deleteTransferKey(user.id)) await ok(interaction, 'Klucz przeniesienia został usunięty.');
    else await err(interaction, 'Nie masz aktywnego klucza przeniesienia.');
  } else if (action === 'keyuse') await interaction.showModal(keyModal());
  else await err(interaction, 'Nieznana opcja. Wybierz inną z listy.');
  return resetMessage(interaction, panel(guild));
}

async function useKey(interaction) {
  const result = shop.transfer(interaction.fields.getTextInputValue('klucz'), interaction.user.id);
  if (!result.ok) {
    return err(interaction, result.reason === 'self'
      ? 'To klucz z tego samego konta. Użyj go na **nowym** koncie.'
      : 'Nie znaleziono takiego klucza. Sprawdź, czy przepisałeś(-aś) go dokładnie.');
  }
  await service.stripClientRanks(interaction.guild, result.oldUserId);
  const rank = await service.applyClientRank(interaction.guild, interaction.user.id);
  await sendTo(interaction.client, config.logs.adminChannelId, builder.build({
    guild: interaction.guild, title: TITLE,
    blocks: [[
      f.title(':odswiez:', 'Przeniesienie rang'),
      f.fieldRaw(':osoba:', 'Ze starego konta', `<@${result.oldUserId}> (${f.code(result.oldUserId)})`),
      f.fieldRaw(':osoba:', 'Na nowe konto', `<@${interaction.user.id}> (${f.code(interaction.user.id)})`),
      f.field(':paragon:', 'Przeniesione zamówienia', f.number(result.moved)),
    ].join('\n')],
  }));
  return ok(interaction, `Przeniesiono **${result.moved}** zamówień${rank ? ` i rangę __${rank.label}__` : ''}.`);
}

module.exports = {
  name: 'panelklienta',
  title: TITLE,
  views: { panel, statsView, historyView, topView, keyView },
  commands: [],
  interactions: {
    menu,
    hist: (i, [p]) => i.update(historyView(i.guild, i.user.id, Number(p) || 0, false)),
    use: useKey,
  },
  events: {
    botReady: (client) => ensurePanel(client, { key: 'panelklienta', channelId: cfg().panelChannelId, payload: panel }),
  },
};
