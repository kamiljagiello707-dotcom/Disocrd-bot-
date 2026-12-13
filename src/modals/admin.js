const { PANELS, refresh, postPanel } = require('../systems/panels');
const { updateConfig } = require('../database/guildConfig');
const { field } = require('../utils/discord');
const { notice } = require('../utils/embeds');
const { isAdmin } = require('../utils/permissions');
const { UserError } = require('../utils/reply');
const { validEmoji, clean } = require('../utils/format');
const { parseHHMM } = require('../utils/time');
const { audit } = require('../utils/audit');

const intIn = (raw, min, max, name) => {
  const n = Number(String(raw).trim());
  if (!Number.isInteger(n) || n < min || n > max) throw new UserError(`${name}: podaj liczbę od ${min} do ${max}.`);
  return n;
};

/** "✅ | Polecam" w każdej linii → [{emoji,label}] */
function parseReactionOptions(raw) {
  const out = [];
  for (const lineRaw of String(raw).split('\n')) {
    const l = lineRaw.trim();
    if (!l) continue;
    const [emoji, ...rest] = l.split('|');
    const e = emoji.trim();
    const label = clean(rest.join('|')).slice(0, 40);
    if (!validEmoji(e)) throw new UserError(`Niepoprawne emoji w linii: \`${l.slice(0, 50)}\``);
    if (!label) throw new UserError(`Brak opisu w linii: \`${l.slice(0, 50)}\``);
    if (out.some((o) => o.emoji === e)) throw new UserError(`Emoji ${e} występuje dwa razy.`);
    out.push({ emoji: e, label });
  }
  if (!out.length) throw new UserError('Dodaj przynajmniej jedną reakcję.');
  if (out.length > 20) throw new UserError('Maksymalnie 20 reakcji.');
  return out;
}

module.exports = {
  prefix: 'adm',
  parseReactionOptions,
  async execute(interaction, { action, cfg }) {
    const guild = interaction.guild;
    if (!isAdmin(interaction.member, cfg)) throw new UserError('Brak uprawnień.');

    if (action === 'brandingform') {
      const name = clean(field(interaction, 'name')).toUpperCase();
      const emoji = field(interaction, 'emoji');
      const colorRaw = field(interaction, 'color').replace('#', '');
      const footer = clean(field(interaction, 'footer'));
      const banner = field(interaction, 'banner');
      if (!name) throw new UserError('Podaj nazwę.');
      if (!validEmoji(emoji)) throw new UserError('Niepoprawne emoji.');
      if (!/^[0-9a-f]{6}$/i.test(colorRaw)) throw new UserError('Kolor podaj w formacie HEX, np. `#38bdf8`.');
      if (banner && !/^https:\/\/\S+$/i.test(banner)) throw new UserError('Baner musi być linkiem https:// do obrazka.');
      await interaction.deferReply({ flags: 64 });
      await updateConfig(guild.id, { $set: { 'branding.name': name, 'branding.emoji': emoji, 'branding.color': parseInt(colorRaw, 16), 'branding.footer': footer, 'branding.bannerUrl': banner } });
      await audit(guild, interaction.user.id, 'Zmiana wyglądu', `${name} ︲ #${colorRaw}`);
      await refresh(guild, ...Object.keys(PANELS));
      return interaction.editReply(notice('Wygląd zapisany, panele odświeżone.', 'success', { ephemeral: false }));
    }

    if (action === 'settingsform') {
      const report = field(interaction, 'report');
      if (parseHHMM(report) == null) throw new UserError('Godzinę raportu podaj jako GG:MM, np. `23:55`.');
      const [h, m] = report.split(':');
      const set = {
        'settings.maxOpenTickets': intIn(field(interaction, 'tickets'), 1, 10, 'Limit ticketów'),
        'settings.maxOpenExchanges': intIn(field(interaction, 'exchanges'), 1, 10, 'Limit wymian'),
        'settings.dailyReportTime': `${h.padStart(2, '0')}:${m}`,
        'settings.reviewCooldownHours': intIn(field(interaction, 'review'), 0, 720, 'Odstęp opinii'),
        'settings.recruitmentPositions': clean(field(interaction, 'positions')).slice(0, 300),
      };
      await updateConfig(guild.id, { $set: set });
      await audit(guild, interaction.user.id, 'Zmiana ustawień', Object.entries(set).map(([k, v]) => `${k.replace('settings.', '')}=${v}`).join(', '));
      await refresh(guild, 'rekrutacja');
      return interaction.reply(notice('Ustawienia zapisane.', 'success'));
    }

    if (action === 'rulesform') {
      const text = field(interaction, 'rules');
      if (text.length < 10) throw new UserError('Regulamin jest za krótki.');
      await updateConfig(guild.id, { $set: { 'settings.rulesText': text.replace(/@(everyone|here)/g, '@​$1') } });
      await audit(guild, interaction.user.id, 'Zmiana regulaminu', `${text.length} znaków`);
      await refresh(guild, 'regulamin');
      return interaction.reply(notice('Regulamin zapisany i panel odświeżony.', 'success'));
    }

    if (action === 'reactionsform') {
      const options = parseReactionOptions(field(interaction, 'options'));
      const title = clean(field(interaction, 'title')).toUpperCase().slice(0, 40) || 'ZAZNACZ REAKCJE';
      await interaction.deferReply({ flags: 64 });
      const updated = await updateConfig(guild.id, { $set: { 'reactionPanel.title': title, 'reactionPanel.description': clean(field(interaction, 'description')), 'reactionPanel.options': options } });
      await audit(guild, interaction.user.id, 'Zmiana panelu reakcji', options.map((o) => `${o.emoji} ${o.label}`).join(', '));
      // reakcje mogły się zmienić – panel wysyłamy od nowa (stary jest usuwany)
      const posted = updated.panels?.reakcje?.messageId ? await postPanel(guild, 'reakcje').catch(() => null) : null;
      return interaction.editReply(notice(posted ? 'Panel reakcji zapisany i wysłany ponownie.' : 'Panel reakcji zapisany. Wyślij go komendą `/panel typ:reakcje`.', 'success', { ephemeral: false }));
    }

    throw new UserError('Nieznany formularz.');
  },
};
