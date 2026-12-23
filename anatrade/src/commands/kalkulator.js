// /kalkulator ile [tryb] – ile płacisz i ile dostajesz (bez trybu: wszystkie naraz)
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const kalkulator = require('../modules/kalkulator.js');
const { podpowiedz, wybrane, cenniki } = require('../services/podpowiedzi.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('kalkulator')
    .setDescription('Ile zapłacisz i ile kaski dostaniesz')
    .addStringOption((o) => o.setName('ile').setDescription('np. 50 PLN albo 500k$').setRequired(true).setMaxLength(20))
    .addStringOption((o) => o.setName('tryb').setDescription('Jaki tryb? (puste = wszystkie)').setAutocomplete(true)),
  autocomplete: async (i) => podpowiedz(i, await cenniki(i.guildId, 'kurs')),
  async execute(i) {
    const wpis = i.options.getString('tryb');
    const tryb = wpis && wybrane(await cenniki(i.guildId, 'kurs'), wpis);
    if (wpis && !tryb) return i.reply(ui.notice('**Nie ma** takiego __trybu__. Wybierz go z **listy**.', 'err'));
    return i.reply(await kalkulator.policz(i.guildId, tryb ? tryb.value : kalkulator.WSZYSTKIE, i.options.getString('ile')));
  },
};
