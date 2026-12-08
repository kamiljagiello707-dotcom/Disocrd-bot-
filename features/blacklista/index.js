// Funkcja: Blacklista – wpis z Panelu zarządzania, karta na kanale, usunięcie i odwołanie (ticket).
const { ButtonStyle, LabelBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const config = require('../../config');
const builder = require('../../utils/messageBuilder');
const ui = require('../../utils/components');
const f = require('../../utils/format');
const shop = require('../../database/shop');
const { replies, admin, sendTo } = require('../../utils/feature');

const TITLE = 'Blacklista';
const { err, ok } = replies(TITLE);
const cfg = () => config.blacklist;

const addModal = () => new ModalBuilder().setCustomId('blacklista:add').setTitle(ui.label('Dodaj do blacklisty')).addLabelComponents(
  new LabelBuilder().setLabel('Użytkownik').setDescription('Osoba, która trafi na blacklistę.').setUserSelectMenuComponent(ui.modalUserSelect({ id: 'osoba' })),
  new LabelBuilder().setLabel('Powód').setDescription('Krótko i konkretnie – zobaczy go ta osoba.')
    .setTextInputComponent(new TextInputBuilder().setCustomId('powod').setStyle(TextInputStyle.Short).setRequired(true).setMinLength(3).setMaxLength(150).setValue('Próba oszustwa')),
);

function card(guild, e, avatar) {
  const lines = [
    f.title(':zakaz:', 'Wpis na blacklistę'),
    f.fieldRaw(':osoba:', 'Użytkownik', `<@${e.userId}>`),
    f.fieldRaw(':konto:', 'ID', f.code(e.userId)),
    f.fieldRaw(':kalendarz:', 'Data dodania', f.ts(e.createdAt, 'f')),
    f.field(':olowek:', 'Powód', f.esc(e.reason)),
    f.fieldRaw(':mlotek:', 'Dodał(a)', `<@${e.byId}>`),
  ];
  if (!e.active) lines.push(f.fieldRaw(':tak:', 'Usunięto', `${f.ts(e.removedAt, 'R')} przez <@${e.removedBy}>`));
  const text = lines.join('\n');
  const buttons = e.active
    ? [ui.button({ id: `blacklista:appeal:${e.userId}`, text: 'Odwołaj się', icon: 'ticket' }),
      ui.button({ id: `blacklista:remove:${e.userId}`, text: 'Usuń z blacklisty', icon: 'nie', style: ButtonStyle.Danger })]
    : [ui.doneButton({ id: `blacklista:appeal:${e.userId}`, text: 'Odwołanie zamknięte' }), ui.doneButton({ id: `blacklista:remove:${e.userId}`, text: 'Usunięto z blacklisty' })];
  return builder.build({ guild, title: TITLE, blocks: [avatar ? { text, thumbnail: avatar } : text], image: cfg().banner, rows: ui.buttonRows(buttons) });
}

async function add(interaction) {
  if (!admin(interaction.member)) return err(interaction, 'Blacklistą zarządza tylko administracja.');
  const user = interaction.fields.getSelectedUsers('osoba')?.first();
  const reason = interaction.fields.getTextInputValue('powod').trim();
  if (!user) return err(interaction, 'Wybierz osobę z listy.');
  if (user.bot) return err(interaction, 'Botów nie można dodać do blacklisty.');
  if (user.id === interaction.user.id) return err(interaction, 'Nie możesz dodać samego siebie.');
  if (shop.isBlacklisted(user.id)) return err(interaction, `<@${user.id}> jest już na blacklistcie.`);

  const entry = shop.addBlacklist({ userId: user.id, reason, byId: interaction.user.id });
  const msg = await sendTo(interaction.client, cfg().channelId, card(interaction.guild, entry, user.displayAvatarURL?.({ size: 128, extension: 'png' })));
  if (msg) shop.updateBlacklist(user.id, { messageId: msg.id });
  return ok(interaction, `Dodano <@${user.id}> do blacklisty.${msg ? '' : ' Brak kanału blacklisty w config – wpis zapisano bez karty.'}`);
}

async function remove(interaction, [userId]) {
  if (!admin(interaction.member)) return err(interaction, 'Blacklistą zarządza tylko administracja.');
  if (!shop.isBlacklisted(userId)) return err(interaction, 'Ta osoba nie jest już na blacklistcie.');
  const entry = shop.updateBlacklist(userId, { active: false, removedAt: Date.now(), removedBy: interaction.user.id });
  const user = await interaction.client.users.fetch(userId).catch(() => null);
  return interaction.update(card(interaction.guild, entry, user?.displayAvatarURL?.({ size: 128, extension: 'png' })));
}

async function appeal(interaction, [userId]) {
  if (interaction.user.id !== userId) return err(interaction, 'Odwołać się może tylko osoba z tego wpisu.');
  if (!shop.isBlacklisted(userId)) return err(interaction, 'Nie jesteś już na blacklistcie.');
  return require('../tickety').startTicket(interaction, 'odwolanie');
}

module.exports = {
  name: 'blacklista',
  title: TITLE,
  addModal,
  views: { card },
  commands: [],
  interactions: { add, remove, appeal },
  events: {},
};
