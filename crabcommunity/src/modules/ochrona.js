// 🦀 CrabCommunity︲OCHRONA SERWERA (Panel Ownera): włącz i wyłącz Anty Link, Anty Reklamę, Anty RAID i Zakazane Słowa, lista stron i słów, Tryb RAID na przycisk.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const filtr = require('../services/filtr.js');
const ustawienia = require('../services/ustawienia.js');
const antyraid = require('./antyraid.js');
const { log } = require('../logs.js');

const { e } = ui;
const TX = config.texts.ochrona;
const FUNKCJE = [
  { id: 'links', icon: 'link' },
  { id: 'ads', icon: 'megafon' },
  { id: 'raid', icon: 'tarcza' },
  { id: 'words', icon: 'zakaz' },
].map((f) => ({ ...f, ...TX.items[f.id] }));

function widok(guildId) {
  const O = ustawienia.ochrona(guildId);
  const raid = antyraid.trwa(guildId);
  return ui.panel({
    title: TX.title,
    blocks: [FUNKCJE.map((f) => ui.li(`**${f.name}** - ${O[f.id] ? f.text : 'wyłączone'}`, e(O[f.id] ? 'tak' : 'nie'))).join('\n')],
    rows: [
      ui.select('oc:zmien', TX.placeholder, FUNKCJE.map((f) => ({ label: `${O[f.id] ? 'Wyłącz' : 'Włącz'} ${f.name}`, value: f.id, emoji: e(f.icon) }))),
      ui.buttons(ui.button('oc:strony', TX.sites, e('link')), ui.button('oc:slowa', TX.words, e('zakaz')), raid ? ui.button('oc:off', TX.raidOff, e('otwarta'), 'green') : ui.button('oc:on', TX.raidOn, e('klodka'), 'red')),
    ],
    ephemeral: true,
  });
}
const zapisz = (i, zmiany, wiersze) =>
  ustawienia.zmienOchrone(i.guildId, zmiany).then(() => log(i.guild, 'serwer', TX.title, [...wiersze, ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user: i.user }));

async function handle(i) {
  if (!ids.isBoss(i.member)) return i.reply(ui.notice(config.texts.errors.noOwner, 'err'));
  const akcja = i.customId.split(':')[1];
  if (akcja === 'zmien') {
    const f = FUNKCJE.find((x) => x.id === i.values[0]);
    const on = !ustawienia.ochrona(i.guildId)[f.id];
    await i.deferUpdate();
    await zapisz(i, { [f.id]: on }, [ui.row(f.name, ui.code(on ? 'Włączone' : 'Wyłączone'), e(on ? 'tak' : 'nie'))]);
    return i.editReply(ui.forEdit(widok(i.guildId)));
  }
  if (akcja === 'strony')
    return i.showModal(ui.modal('oc:stronyM', TX.sites, [{ id: 'allow', label: 'Strony, Które Wolno Wrzucać', description: 'Po przecinku. Reszta linków znika.', style: 'paragraph', placeholder: 'np. tenor.com, youtube.com', value: ustawienia.ochrona(i.guildId).allow.join(', '), required: false, max: 900 }]));
  if (akcja === 'stronyM') {
    const allow = filtr.adresy(ui.wartosc(i, 'allow')).slice(0, 30);
    await i.deferUpdate();
    await zapisz(i, { allow }, [ui.row('Dozwolone Strony', ui.code(allow.join(', ') || 'żadna'), e('link'))]);
    return i.editReply(ui.forEdit(widok(i.guildId)));
  }
  if (akcja === 'slowa')
    return i.showModal(ui.modal('oc:slowaM', TX.words, [{ id: 'banned', label: 'Słowa, Które Mają Znikać', description: 'Po przecinku. Gwiazdka na końcu łapie też odmiany.', style: 'paragraph', placeholder: 'np. brzydkieslowo, wyzwisk*', value: ustawienia.ochrona(i.guildId).banned.join(', '), required: false, max: 3000 }]));
  if (akcja === 'slowaM') {
    const banned = filtr.slowa(ui.wartosc(i, 'banned')).slice(0, 200);
    await i.deferUpdate();
    await zapisz(i, { banned }, [ui.row('Zakazane Słowa', ui.code(banned.length), e('zakaz'))]);
    return i.editReply(ui.forEdit(widok(i.guildId)));
  }
  if (akcja === 'on' || akcja === 'off') {
    await i.deferUpdate();
    await (akcja === 'on' ? antyraid.wlacz(i.guild, { by: i.user }) : antyraid.wylacz(i.guild, i.user));
    return i.editReply(ui.forEdit(widok(i.guildId)));
  }
  return null;
}

module.exports = { name: 'ochrona serwera', prefix: 'oc', handle, widok };
