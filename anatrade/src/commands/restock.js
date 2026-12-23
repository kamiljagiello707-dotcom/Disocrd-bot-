// /restock cennik [dopisek] – cennik wraca do sprzedaży i leci ogłoszenie z pingiem
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const restock = require('../modules/restock.js');
const { podpowiedz, wybrane, cenniki } = require('../services/podpowiedzi.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder()
    .setName('restock')
    .setDescription('Kaska znowu jest: ogłoszenie z pingiem')
    .addStringOption((o) => o.setName('cennik').setDescription('Co wróciło?').setRequired(true).setAutocomplete(true))
    .addStringOption((o) => o.setName('dopisek').setDescription('np. Wpadło 15 000 000$').setMaxLength(150)),
  autocomplete: async (i) => podpowiedz(i, await cenniki(i.guildId)),
  async execute(i) {
    const p = wybrane(await cenniki(i.guildId), i.options.getString('cennik'));
    if (!p) return i.reply(ui.notice('**Nie ma** takiego __cennika__. Wybierz go z **listy**.', 'err'));
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forEdit(await restock.wyslij(i.guild, p.value, i.options.getString('dopisek') || '', i.user.id)));
  },
};
