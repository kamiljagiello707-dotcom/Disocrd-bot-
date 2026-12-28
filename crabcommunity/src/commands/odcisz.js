// /odcisz osoba – koniec wyciszenia przed czasem
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const { zdejmijCisze, cofnij } = require('../modules/kary.js');
const { Punishment } = require('../db/models');

const TX = config.texts.punish;
module.exports = {
  dostep: 'mod',
  data: new SlashCommandBuilder().setName('odcisz').setDescription('Zdejmuje wyciszenie').addUserOption((o) => o.setName('osoba').setDescription('Komu?').setRequired(true)),
  async execute(i) {
    const user = i.options.getUser('osoba');
    await i.deferReply({ flags: ui.EPH });
    // kara z historii znika razem z wyciszeniem; wyciszenie od ochrony czatu nie ma numeru, więc samo schodzi
    const k = await Punishment.findOne({ guildId: i.guildId, userId: user.id, kind: 'timeout', removedBy: null, until: { $gt: new Date() } }).sort({ createdAt: -1 }).lean();
    const zdjete = await zdejmijCisze(i.guild, user.id, `Zdejmuje: ${i.user.username}`);
    if (k) await cofnij(i.guild, k.number, i.user.id);
    return i.editReply(ui.forReply(zdjete || k ? ui.notice(`<@${user.id}> **może** już __pisać__.`, 'ok') : ui.notice(TX.notMuted, 'info')));
  },
};
