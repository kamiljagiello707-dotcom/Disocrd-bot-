// Komendy (rejestrowane na każdym serwerze przy starcie – działają od razu)
const { SlashCommandBuilder, ContextMenuCommandBuilder, ApplicationCommandType, PermissionFlagsBits, REST, Routes } = require('./core/lib');
const client = require('./core/client');

const komendy = [
  new SlashCommandBuilder()
    .setName('sprawdz')
    .setDescription('🔍 Sprawdź, czy ktoś był zgłaszany jako oszust')
    .addUserOption((o) => o.setName('osoba').setDescription('Osoba z Discorda'))
    .addStringOption((o) => o.setName('dane').setDescription('…albo ID / nick / link / telefon / numer konta').setMaxLength(200)),

  new ContextMenuCommandBuilder().setName('Sprawdź osobę').setType(ApplicationCommandType.User),

  new SlashCommandBuilder()
    .setName('panel')
    .setDescription('🧩 Wyślij panel na ten kanał')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((o) => o.setName('typ').setDescription('Który panel?').setRequired(true).addChoices({ name: '🔍 Sprawdź osobę', value: 'sprawdz' })),

  new SlashCommandBuilder()
    .setName('baza')
    .setDescription('🗂️ Baza oszustów (zespół)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addSubcommand((s) => s.setName('dodaj').setDescription('➕ Dodaj oszusta do bazy'))
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('🗑️ Usuń wpis z bazy')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer wpisu').setRequired(true)),
    )
    .addSubcommand((s) => s.setName('lista').setDescription('📋 Ostatnie wpisy w bazie')),
].map((c) => c.toJSON());

async function zarejestruj(guild) {
  const rest = new REST({ version: '10' }).setToken(client.token);
  await rest
    .put(Routes.applicationGuildCommands(client.user.id, guild.id), { body: komendy })
    .then(() => console.log(`✅ Komendy dodane na serwerze: ${guild.name}`))
    .catch((e) => console.error(`❌ Komendy (${guild.name}):`, e.message));
}

module.exports = { komendy, zarejestruj };
