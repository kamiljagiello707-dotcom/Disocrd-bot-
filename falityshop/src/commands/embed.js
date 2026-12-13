// /embed - własna wiadomość w stylu panelu (tytuł, akapity, baner tak/nie, ping roli z „Wybierz Ping”) przez okienko
const { SlashCommandBuilder, PermissionFlagsBits, ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, StringSelectMenuBuilder, MessageFlags } = require('../lib.js');
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');

// linia zaczyna się od emotki („🎁 Tekst” albo „<:x:id> Tekst”) → ta emotka; „» Tekst” → wezwanie do akcji
const EMOTKA_NA_POCZATKU = /^((?:<a?:\w+:\d+>)|(?:\p{Extended_Pictographic}[️‍\p{Extended_Pictographic}]*))\s+(.+)$/u;
function akapity(tekst) {
  return String(tekst)
    .split(/\n\s*\n/)
    .map((blok) =>
      blok
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => {
          if (/^(»|>>)\s*/.test(l)) return ui.cta(l.replace(/^(»|>>)\s*/, ''));
          const m = EMOTKA_NA_POCZATKU.exec(l);
          return m ? ui.quote(m[1], m[2]) : ui.quote(ui.e('logo'), l);
        })
        .join('\n'),
    )
    .filter(Boolean);
}

module.exports = {
  data: new SlashCommandBuilder().setName('embed').setDescription('Własna wiadomość w stylu panelu').setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  async execute(interaction) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) return interaction.reply(ui.notice('Hola hola - to **tylko dla __administratora__**.', 'err'));
    const pole = (id, label, styl, opcje = {}) => {
      const i = new TextInputBuilder().setCustomId(id).setStyle(styl).setRequired(opcje.wymagane !== false).setMaxLength(opcje.max || 100);
      if (opcje.placeholder) i.setPlaceholder(opcje.placeholder);
      return new LabelBuilder().setLabel(label).setTextInputComponent(i);
    };
    return interaction.showModal(
      new ModalBuilder()
        .setCustomId('em:modal')
        .setTitle('Nowa wiadomość')
        .addLabelComponents(
          pole('tytul', 'Tytuł (nagłówek)', TextInputStyle.Short, { max: 40, placeholder: 'np. Ogłoszenie' }),
          pole('tresc', 'Akapity (pusta linia = nowy akapit)', TextInputStyle.Paragraph, { max: 3500, placeholder: '🎁 Mikołaj przyniósł restock!\n» Wbijaj na ticket!' }),
          pole('stopka', 'Nazwa w stopce (opcjonalnie)', TextInputStyle.Short, { max: 40, wymagane: false, placeholder: 'np. Ogłoszenia' }),
          new LabelBuilder()
            .setLabel('Baner')
            .setStringSelectMenuComponent(
              new StringSelectMenuBuilder()
                .setCustomId('baner')
                .addOptions({ label: 'Z banerem', value: 'tak', default: true }, { label: 'Bez banera', value: 'nie' }),
            ),
          new LabelBuilder()
            .setLabel('Kogo powiadomić?')
            .setStringSelectMenuComponent(
              new StringSelectMenuBuilder()
                .setCustomId('ping')
                .addOptions({ label: 'Bez pingu', value: 'brak', default: true }, ...(config.reactionRoles || []).slice(0, 23).map((p) => ({ label: `@${p.name}`, value: p.key })), { label: '@everyone', value: 'everyone' }),
            ),
        ),
    );
  },
  // em:modal → wyślij na kanał
  async handle(interaction) {
    const tytul = interaction.fields.getTextInputValue('tytul');
    const tresc = interaction.fields.getTextInputValue('tresc');
    const stopka = interaction.fields.getTextInputValue('stopka') || tytul;
    const baner = interaction.fields.getStringSelectValues?.('baner')?.[0] !== 'nie';
    const ping = interaction.fields.getStringSelectValues?.('ping')?.[0] || 'brak';
    const rola = ping !== 'brak' && ping !== 'everyone' ? ids.roleId(ping) : null;
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    // ping idzie na dole wiadomości (małym tekstem), żeby nie psuć wyglądu panelu
    const dol = ping === 'everyone' ? '-# @everyone' : rola ? `-# <@&${rola}>` : null;
    const mentions = ping === 'everyone' ? { parse: ['everyone'] } : rola ? { roles: [rola] } : { parse: [] };
    await interaction.channel.send(ui.panel({ title: tytul, blocks: [...akapity(tresc), dol], banner: baner ? 'embed' : null, footer: stopka, mentions }));
    return interaction.editReply(ui.forEdit(ui.notice(`**Wysłane!** Wiadomość wisi na kanale${dol ? ' i __powiadomienie__ poszło' : ''}`, 'ok')));
  },
  akapity,
};
