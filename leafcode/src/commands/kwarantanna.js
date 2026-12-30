// /kwarantanna daj|zdejmij – przejęte konto albo podejrzana osoba: bot zabiera wszystkie rangi i daje przerwę, a potem je oddaje (tylko administracja)
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const straz = require('../services/straz.js');
const antynuke = require('../modules/antynuke.js');
const { oddaj } = require('../modules/straznik.js');
const { Quarantine } = require('../db/models');
const { log, kto } = require('../logs.js');

const TX = config.texts.ochrona;
const osoba = (o) => o.setName('osoba').setDescription('Osoba').setRequired(true);
// wyżej stojących w zespole rusza tylko ktoś jeszcze wyżej
const wyzej = (kto_, kogo) => ids.isOwner(kto_) || (ids.isBoss(kto_) && !ids.isBoss(kogo)) || !ids.isAdmin(kogo);

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder()
    .setName('kwarantanna')
    .setDescription('Odbiera wszystkie rangi, np. przy przejętym koncie')
    .addSubcommand((s) => s.setName('daj').setDescription('Odbiera rangi i nakłada przerwę').addUserOption(osoba).addStringOption((o) => o.setName('powod').setDescription('Powód').setRequired(true).setMaxLength(200)))
    .addSubcommand((s) => s.setName('zdejmij').setDescription('Przywraca rangi').addUserOption(osoba)),
  async execute(i) {
    const user = i.options.getUser('osoba');
    const odp = (tekst, rodzaj = 'ok') => i.editReply(ui.forReply(ui.notice(ui.fill(tekst, { user: user.id }), rodzaj)));
    if (user.id === i.user.id) return i.reply(ui.notice(config.texts.errors.self, 'err'));
    await i.deferReply({ flags: ui.EPH });
    if (i.options.getSubcommand() === 'zdejmij') {
      const q = await Quarantine.findOne({ guildId: i.guildId, userId: user.id }).lean();
      if (!q) return odp(TX.jailNone, 'info');
      if (!q.by && !straz.zaufany(i.guild, i.user.id)) return odp(TX.onlyTrusted, 'err'); // dał ją bot po ataku
      await oddaj(i.guild, user.id, i.user);
      return odp(TX.jailDone);
    }
    const member = await i.guild.members.fetch(user.id).catch(() => null);
    if (user.bot || !member) return odp(TX.jailMissing, 'err');
    if (straz.pomijany(i.guild, user.id) || !wyzej(i.member, member)) return odp(TX.jailHigher, 'err');
    const powod = i.options.getString('powod');
    const r = await straz.zamknij(i.guild, user.id, powod, i.user.id);
    await log(i.guild, 'ochrona', TX.jail, [ui.row('Osoba', kto(user), ui.e('osoba')), ui.row('Powód', ui.code(powod), ui.e('info')), ui.row('Kara', ui.code(r.kara), ui.e('klodka')), ui.row('Daje', `<@${i.user.id}>`, ui.e('korona'))], { user, rows: r.blad ? [] : straz.przyciski(user.id), color: ui.KOLORY.err });
    await antynuke.licz(i.guild, i.user.id, { co: 'kick', id: user.id }); // przejęte konto administratora nie zamknie w ten sposób całej zespołu
    return r.blad ? odp(TX.jailFail, 'err') : odp(TX.jailGiven);
  },
};
