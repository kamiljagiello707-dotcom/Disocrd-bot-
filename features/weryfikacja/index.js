// Funkcja: Weryfikacja – panel z przyciskiem, zadanie w formularzu, akceptacja regulaminu, role, logi.
const { MessageFlags } = require('discord.js');
const config = require('../../config');
const builder = require('../../utils/messageBuilder');
const f = require('../../utils/format');
const { respond } = require('../../utils/respond');
const { replies } = require('../../utils/feature');
const { ensurePanel } = require('../../utils/panels');
const { canManageRole } = require('../../utils/permissions');
const service = require('./service');
const views = require('./views');

const { TITLE } = views;
const cfg = () => config.verification;
const { err } = replies(TITLE);

// Wspólne warunki dla przycisku i formularza. Zwraca komunikat błędu albo null.
function precheck(interaction) {
  if (!interaction.inGuild()) return 'Weryfikacja działa tylko na serwerze.';
  const role = interaction.guild.roles.cache.get(cfg().verifiedRoleId);
  if (!role) return 'Weryfikacja nie jest jeszcze skonfigurowana. Napisz do administracji.';
  if (interaction.member.roles.cache.has(role.id)) return `Jesteś już zweryfikowany(-a) – masz rolę <@&${role.id}>.`;
  if (!canManageRole(interaction.guild, role)) {
    return 'Bot nie może nadać roli weryfikacji (brak uprawnienia **Zarządzanie rolami** albo rola bota jest za nisko). Przekaż to administracji.';
  }
  const until = service.blockedUntil(interaction.user.id);
  if (until) return `Za dużo błędnych odpowiedzi. Spróbuj ponownie ${f.ts(until, 'R')}.`;
  const minDays = cfg().minAccountAgeDays;
  if (minDays > 0 && service.accountAgeDays(interaction.user.createdAt) < minDays) {
    return `Twoje konto jest za młode. Weryfikacja będzie możliwa ${f.ts(new Date(interaction.user.createdAt).getTime() + minDays * 86400000, 'R')}.`;
  }
  return null;
}

async function start(interaction) {
  const problem = precheck(interaction);
  if (problem) return err(interaction, problem);
  const challenge = service.createChallenge(interaction.user.id);
  return interaction.showModal(views.challengeModal(challenge));
}

const REASONS = {
  expired: () => 'Zadanie wygasło. Użyj przycisku **Zweryfikuj się** jeszcze raz.',
  rules: () => 'Bez akceptacji regulaminu nie możesz dołączyć. Przeczytaj go i spróbuj ponownie.',
  format: () => 'Wpisz samą liczbę, np. `12`. Użyj przycisku **Zweryfikuj się** jeszcze raz.',
  wrong: (r) => `Zła odpowiedź. Zostało prób: **${r.left}**. Użyj przycisku **Zweryfikuj się** jeszcze raz.`,
  blocked: (r) => `Za dużo błędnych odpowiedzi. Spróbuj ponownie ${f.ts(r.until, 'R')}.`,
};

async function answer(interaction, [token]) {
  const problem = precheck(interaction);
  if (problem) return err(interaction, problem);

  const accepted = interaction.fields.getStringSelectValues('regulamin')?.[0] === 'tak';
  const result = service.checkAnswer(interaction.user.id, token, interaction.fields.getTextInputValue('wynik'), accepted);
  if (!result.ok) return err(interaction, REASONS[result.reason](result));

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const member = interaction.member;
  try {
    await member.roles.add(cfg().verifiedRoleId, 'Weryfikacja');
    const unverified = interaction.guild.roles.cache.get(cfg().unverifiedRoleId);
    if (unverified && member.roles.cache.has(unverified.id) && canManageRole(interaction.guild, unverified)) {
      await member.roles.remove(unverified.id, 'Weryfikacja');
    }
  } catch (e) {
    console.error('[weryfikacja] Nadawanie roli:', e);
    return err(interaction, 'Nie udało się nadać roli. Spróbuj za chwilę albo napisz do administracji.');
  }

  if (cfg().logChannelId) {
    const channel = await interaction.client.channels.fetch(cfg().logChannelId).catch(() => null);
    if (channel?.isTextBased?.()) await channel.send(views.log(interaction.guild, member)).catch((e) => console.warn('[weryfikacja] Log:', e.message));
  }
  return respond(interaction, builder.success(interaction.guild, 'Weryfikacja zakończona. Masz teraz dostęp do serwera – **miłej zabawy**!', TITLE));
}

// Rola „Niezweryfikowany” po wejściu na serwer.
async function guildMemberAdd(member) {
  if (member.guild.id !== config.guildId && config.guildId) return;
  const role = member.guild.roles.cache.get(cfg().unverifiedRoleId);
  if (!role || member.user.bot) return;
  if (!canManageRole(member.guild, role)) return console.warn('[weryfikacja] Bot nie może nadać roli Niezweryfikowany.');
  await member.roles.add(role, 'Nowy użytkownik – przed weryfikacją');
}

module.exports = {
  name: 'weryfikacja',
  title: TITLE,
  commands: [],
  interactions: { start, answer },
  events: {
    botReady: (client) => ensurePanel(client, { key: 'weryfikacja', channelId: cfg().panelChannelId, payload: views.panel }),
    guildMemberAdd,
  },
};
