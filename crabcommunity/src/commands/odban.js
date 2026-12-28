// /odban id [powod] – zdjęcie bana (ID osoby jest w #logi·kar)
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const { SNOWFLAKE } = require('../ids.js');
const { cofnij } = require('../modules/kary.js');
const { Punishment } = require('../db/models');
const { log } = require('../logs.js');

const TX = config.texts.punish;
module.exports = {
  dostep: 'mod',
  data: new SlashCommandBuilder().setName('odban').setDescription('Zdejmuje bana').addStringOption((o) => o.setName('id').setDescription('ID osoby z banem').setRequired(true).setMaxLength(25)),
  async execute(i) {
    const id = i.options.getString('id').replace(/\D/g, '');
    if (!SNOWFLAKE.test(id)) return i.reply(ui.notice(config.texts.check.badId, 'err'));
    await i.deferReply({ flags: ui.EPH });
    const ok = await i.guild.bans.remove(id, `Zdejmuje: ${i.user.username}`).then(() => true, () => false);
    if (!ok) return i.editReply(ui.forReply(ui.notice(TX.notBanned, 'info')));
    const lista = await Punishment.find({ guildId: i.guildId, userId: id, kind: 'ban', removedBy: null }).lean();
    for (const k of lista) await cofnij(i.guild, k.number, i.user.id);
    if (!lista.length) await log(i.guild, 'kary', 'Zdjęty Ban', [ui.row('Osoba', `<@${id}>`, ui.e('osoba')), ui.row('Zdejmuje', `<@${i.user.id}>`, ui.e('tarcza'))]);
    return i.editReply(ui.forReply(ui.notice(`<@${id}> **może** już wrócić na __serwer__.`, 'ok')));
  },
};
