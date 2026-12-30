// /panel typ – wysyła wybrany panel na ten kanał (albo odświeża, jeśli już tu wisi; stary z innego kanału znika)
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');

const TYTUL = (k) => (config.texts[k] || config.texts[config.panels[k]]).title;
const bezOgonkow = (t) => t.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/\p{M}/gu, '');
const PANELE = Object.keys(config.panels).map((k) => ({ name: TYTUL(k), value: k }));
const szukaj = (txt) => PANELE.filter((x) => bezOgonkow(x.name).includes(bezOgonkow(txt.trim())));
// kliknięta podpowiedź to klucz panelu; nazwę można też wpisać ręcznie, jeśli pasuje tylko do jednego
const znajdz = (txt) => {
  const pasuje = szukaj(txt);
  return (PANELE.find((x) => x.value === txt) || pasuje.find((x) => bezOgonkow(x.name) === bezOgonkow(txt.trim())) || (pasuje.length === 1 && pasuje[0]))?.value;
};

module.exports = {
  dostep: 'setup',
  data: new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Wysyła panel na ten kanał')
    .addStringOption((o) => o.setName('typ').setDescription('Zacznij pisać nazwę panelu').setRequired(true).setAutocomplete(true)),
  autocomplete: (i) => i.respond(szukaj(i.options.getFocused()).slice(0, 25)), // Discord pokazuje max 25 naraz
  async execute(i) {
    const typ = znajdz(i.options.getString('typ'));
    if (!typ) return i.reply(ui.notice('**Nie ma** takiego __panelu__. Wybierz go z podpowiedzi.', 'err'));
    await i.deferReply({ flags: ui.EPH });
    await registry.sendPanel(i.channel, typ);
    return i.editReply(ui.forReply(ui.notice(`**${TYTUL(typ)}** wisi już na __tym kanale__.`)));
  },
};
