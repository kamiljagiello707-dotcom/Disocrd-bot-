// 🌴 BeachShop︲WERYFIKACJA: przycisk → okienko z prostym działaniem (anty-boty) → ranga Zweryfikowany.
// Za młode konta (np. < 3 dni) nie przejdą. Za dużo błędów = chwila przerwy.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const blacklist = require('./blacklist.js');
const antyraid = require('./antyraid.js');
const straz = require('../services/straz.js');
const zamek = require('../services/zamek.js');
const { log, kto } = require('../logs.js');

const { e } = ui;
const V = config.verify;
const DZIEN = 24 * 60 * 60 * 1000;
const proby = new Map(); // userId → { n, until } (krótkotrwałe – po restarcie liczy od nowa)
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);

registry.register('verify', async (guild) => {
  const tx = config.texts.verify;
  return ui.panel({ title: tx.title, blocks: ui.uklad(tx, 'weryfikacja', {
    tytul: tx.info, wiersze: [
      ui.row('Osoby Na Plaży', ui.code(guild.memberCount), e('osoby')),
      V.minAccountDays ? ui.row('Wiek Konta', ui.code(`min. ${ui.odm(V.minAccountDays, 'dzień', 'dni', 'dni')}`), e('kalendarz')) : null,
      V.captcha ? ui.row('Ilość Prób', ui.code(V.maxTries), e('odswiez')) : null,
    ],
  }), rows: [ui.buttons(ui.button('vf:start', tx.button, e('weryfikacja')))], banner: 'verify', footer: tx.title });
});

async function zweryfikuj(i) {
  const rola = ids.roleId(i.guildId, 'member');
  if (!rola) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
  await i.member.roles.add(rola, 'Weryfikacja');
  proby.delete(i.user.id);
  await i.reply(ODP('**Gotowe!** Widzisz już wszystkie __kanały__.'));
  return log(i.guild, 'wejscia', 'Nowa Weryfikacja', [ui.row('Osoba', kto(i.user), e('osoba')), ui.row('Konto Od', ui.ts(i.user.createdTimestamp / 1000, 'D'), e('kalendarz'))], { user: i.user });
}

async function handle(i) {
  const [, akcja, a, b, t] = i.customId.split(':');
  if (antyraid.trwa(i.guildId)) return i.reply(ODP(ui.fill(config.texts.raid.verify, { when: ui.ts(antyraid.koniecO(i.guildId) / 1000) }), 'info'));
  if (zamek.trwa(i.guildId)) return i.reply(ODP(config.texts.ochrona.lockVerify, 'info'));
  if (straz.wKwarantannie(i.guildId, i.user.id)) return i.reply(ODP(config.texts.ochrona.jailVerify, 'err'));
  if (akcja === 'start') {
    const rola = ids.roleId(i.guildId, 'member');
    if (rola && i.member.roles.cache.has(rola)) return i.reply(ODP('**Masz już** dostęp do __serwera__.', 'info'));
    const od = i.user.createdTimestamp + (V.minAccountDays || 0) * DZIEN;
    if (od > Date.now()) return i.reply(ODP(`**Twoje konto** jest za młode. Wróć ${ui.ts(od / 1000)}.`, 'err'));
    if (config.blacklist.onJoin !== 'nic' && (await blacklist.naLiscie(i.guildId, i.user.id)).length) return i.reply(ODP(config.texts.errors.blacklisted, 'err'));
    const przerwa = proby.get(i.user.id)?.until || 0;
    if (przerwa > Date.now()) return i.reply(ODP(ui.fill(config.texts.errors.cooldown, { when: ui.ts(przerwa / 1000) }), 'err'));
    if (!V.captcha) return zweryfikuj(i);
    const x = 2 + Math.floor(Math.random() * 9);
    const y = 1 + Math.floor(Math.random() * 9);
    return i.showModal(ui.modal(`vf:capM:${x}:${y}:${Date.now().toString(36)}`, 'Weryfikacja', [{ id: 'result', label: `Ile To ${x} + ${y}?`, placeholder: 'Wpisz wynik...', max: 3 }]));
  }
  if (akcja === 'capM') {
    if (Date.now() - parseInt(t, 36) > 5 * 60 * 1000) return i.reply(ODP('To okienko **wygasło**. Kliknij przycisk __jeszcze raz__.', 'err'));
    if (Number(ui.wartosc(i, 'result')) === Number(a) + Number(b)) return zweryfikuj(i);
    const n = (proby.get(i.user.id)?.n || 0) + 1;
    const koniec = n >= V.maxTries;
    proby.set(i.user.id, koniec ? { n: 0, until: Date.now() + V.cooldownMin * 60 * 1000 } : { n });
    return i.reply(ODP(`**Zły wynik.** Zostało prób: ${ui.code(koniec ? 0 : V.maxTries - n)}`, 'err'));
  }
  return null;
}

module.exports = { name: 'weryfikacja', prefix: 'vf', handle };
