const { notice } = require('./embeds');

/** Błąd, którego treść można pokazać użytkownikowi. */
class UserError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UserError';
  }
}

/** Odpowiada prywatnie niezależnie od stanu interakcji (reply / editReply / followUp). */
async function respond(interaction, payload) {
  try {
    if (interaction.deferred && !interaction.replied) return await interaction.editReply(payload);
    if (interaction.replied) return await interaction.followUp(payload);
    return await interaction.reply(payload);
  } catch (e) {
    if (e?.code !== 10062 && e?.code !== 40060) console.error('Odpowiedź na interakcję:', e.message);
    return null;
  }
}

const fail = (interaction, text) => respond(interaction, notice(text, 'error'));
const ok = (interaction, text, extra) => respond(interaction, { ...notice(text, 'success'), ...extra });

/** Tłumaczy znane błędy Discord API na zrozumiały komunikat. */
function describeError(e) {
  if (e instanceof UserError) return e.message;
  if (e?.name === 'CastError') return 'Nieprawidłowe dane w zgłoszeniu.';
  if (e?.name === 'ValidationError') return `Niepoprawne dane: ${Object.values(e.errors || {}).map((x) => x.path).join(', ')}`;
  switch (e?.code) {
    case 50013:
      return 'Bot nie ma wymaganych uprawnień (sprawdź role bota i uprawnienia kanału).';
    case 50001:
      return 'Bot nie ma dostępu do tego kanału.';
    case 10003:
      return 'Kanał już nie istnieje.';
    case 10008:
      return 'Wiadomość już nie istnieje.';
    case 30013:
      return 'Osiągnięto limit kanałów na serwerze.';
    case 50007:
      return 'Nie mogę wysłać wiadomości prywatnej do tego użytkownika.';
    case 11000:
      return 'Ten wpis już istnieje.';
    default:
      return null;
  }
}

module.exports = { UserError, respond, fail, ok, describeError };
