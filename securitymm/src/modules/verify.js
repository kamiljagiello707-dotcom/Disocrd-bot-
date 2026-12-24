// 🛡️ SecurityMm™︲WERYFIKACJA: przycisk → okienko z prostym działaniem (ochrona przed botami) → ranga Członek.
// Za młode konta (np. < 3 dni) i osoby z listy oszustów nie przejdą. Za dużo błędów = chwila przerwy.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { Scammer } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const V = config.verify;
const TX = config.texts.verify;
const DZIEN = 24 * 60 * 60 * 1000;
const WAZNE = 5 * 60 * 1000; // tyle żyje okienko z działaniem
const proby = new Map(); // userId → { n, until } (krótkotrwałe – po restarcie liczy od nowa)
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);

registry.register('verify', async () => ui.panel({ title: TX.title, blocks: [ui.zaczepka(TX, 'tarcza')], rows: [ui.buttons(ui.button('vf:start', TX.button, e('zadanie')))], banner: 'verify' }));

async function zweryfikuj(i) {
  const rola = ids.roleId(i.guildId, 'member');
  if (!rola) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
  await i.member.roles.add(rola, 'Weryfikacja');
  proby.delete(i.user.id);
  await i.reply(ODP('**Weryfikacja** zakończona. Masz już dostęp do __wszystkich kanałów__!'));
  return log(i.guild, 'ogolne', 'Nowa Weryfikacja', [ui.row('Osoba', kto(i.user), e('osoba')), ui.row('Konto Założone', ui.ts(i.user.createdTimestamp / 1000, 'D'), e('kalendarz'))], { user: i.user });
}

async function handle(i) {
  const [, akcja, a, b, t] = i.customId.split(':');
  if (akcja === 'start') {
    const rola = ids.roleId(i.guildId, 'member');
    if (rola && i.member.roles.cache.has(rola)) return i.reply(ODP('**Masz już** dostęp do __serwera__.', 'info'));
    const od = i.user.createdTimestamp + (V.minAccountDays || 0) * DZIEN;
    if (od > Date.now()) return i.reply(ODP(`**Twoje konto** jest zbyt nowe. Zapraszamy ponownie ${ui.ts(od / 1000)}.`, 'err'));
    if (config.scam.onJoin !== 'nic' && (await Scammer.exists({ guildId: i.guildId, userId: i.user.id }))) return i.reply(ODP(config.texts.errors.scammer, 'err'));
    const przerwa = proby.get(i.user.id)?.until || 0;
    if (przerwa > Date.now()) return i.reply(ODP(ui.fill(config.texts.errors.cooldown, { when: ui.ts(przerwa / 1000) }), 'err'));
    if (!V.captcha) return zweryfikuj(i);
    const x = 2 + Math.floor(Math.random() * 9);
    const y = 1 + Math.floor(Math.random() * 9);
    return i.showModal(ui.modal(`vf:capM:${x}:${y}:${Date.now().toString(36)}`, 'Weryfikacja', [{ id: 'result', label: `Ile To ${x} + ${y}?`, placeholder: 'Wpisz wynik...', max: 3 }]));
  }
  if (akcja === 'capM') {
    if (Date.now() - parseInt(t, 36) > WAZNE) return i.reply(ODP('To okienko **wygasło**. Kliknij przycisk __jeszcze raz__.', 'err'));
    if (Number(ui.wartosc(i, 'result')) === Number(a) + Number(b)) return zweryfikuj(i);
    const n = (proby.get(i.user.id)?.n || 0) + 1;
    const koniec = n >= V.maxTries;
    proby.set(i.user.id, koniec ? { n: 0, until: Date.now() + V.cooldownMin * 60 * 1000 } : { n });
    return i.reply(ODP(`**Niepoprawny wynik.** Pozostałe próby: ${ui.code(koniec ? 0 : V.maxTries - n)}`, 'err'));
  }
  return null;
}

module.exports = { name: 'weryfikacja', prefix: 'vf', handle };
