// Widoki weryfikacji.
const { LabelBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const config = require('../../config');
const builder = require('../../utils/messageBuilder');
const ui = require('../../utils/components');
const f = require('../../utils/format');

const TITLE = 'Weryfikacja';
const EMOJI = '✅';
const cfg = () => config.verification;

function panel(guild) {
  const buttons = [ui.button({ id: 'weryfikacja:start', text: 'Zweryfikuj się', icon: 'weryfikacja' })];
  if (cfg().rulesChannelId && guild) {
    buttons.push(ui.button({ text: 'Regulamin', icon: 'regulamin', url: `https://discord.com/channels/${guild.id}/${cfg().rulesChannelId}` }));
  }
  return builder.build({
    guild, emoji: EMOJI, title: TITLE,
    blocks: [[
      f.line(':weryfikacja:', 'Chcesz **dołączyć** do społeczności?'),
      f.line(':strzalka_prawo:', '__Zweryfikuj się__ i rozwiąż proste zadanie, a odblokujesz kanały.'),
    ].join('\n')],
    image: cfg().banner,
    rows: ui.buttonRows(buttons),
  });
}

function challengeModal(challenge) {
  return new ModalBuilder().setCustomId(`weryfikacja:answer:${challenge.token}`).setTitle(ui.label('Weryfikacja'))
    .addLabelComponents(
      new LabelBuilder()
        .setLabel(`Ile to ${challenge.a} + ${challenge.b}?`)
        .setDescription('Wpisz sam wynik, np. 12.')
        .setTextInputComponent(new TextInputBuilder().setCustomId('wynik').setStyle(TextInputStyle.Short)
          .setRequired(true).setMinLength(1).setMaxLength(4).setPlaceholder('Wynik')),
      new LabelBuilder()
        .setLabel('Regulamin')
        .setDescription('Musisz zaakceptować regulamin serwera.')
        .setStringSelectMenuComponent(ui.modalSelect({
          id: 'regulamin',
          options: [
            { value: 'tak', text: 'Akceptuję regulamin', description: 'Przeczytałem(-am) i akceptuję zasady serwera.', icon: 'tak' },
            { value: 'nie', text: 'Nie akceptuję', description: 'Bez akceptacji nie dostaniesz dostępu do serwera.', icon: 'nie' },
          ],
        })),
    );
}

function log(guild, member) {
  const lines = [
    f.title(':weryfikacja:', 'Nowa weryfikacja'),
    f.fieldRaw(':osoba:', 'Użytkownik', `<@${member.id}>`),
    f.fieldRaw(':konto:', 'ID', f.code(member.id)),
    f.fieldRaw(':kalendarz:', 'Konto założone', f.ts(member.user.createdAt, 'R')),
    f.fieldRaw(':zegar:', 'Zweryfikowano', f.ts(Date.now(), 'f')),
  ];
  const avatar = member.user.displayAvatarURL?.({ size: 128, extension: 'png' });
  return builder.build({
    guild, emoji: EMOJI, title: TITLE,
    blocks: [avatar ? { text: lines.join('\n'), thumbnail: avatar } : lines.join('\n')],
  });
}

module.exports = { TITLE, EMOJI, panel, challengeModal, log };
