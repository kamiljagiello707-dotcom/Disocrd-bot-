// 💧 FastBuy™︲WERYFIKACJA: przycisk → okienko z prostym działaniem (anty-boty) → ranga Member.
// Za młode konta (np. < 3 dni) i osoby z list nie przejdą. Za dużo błędów = chwila przerwy.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const listy = require('../services/lists.js');
const { log, kto } = require('../logs.js');

const { e } = ui;
const V = config.verify;
const DZIEN = 24 * 60 * 60 * 1000;
const proby = new Map(); // userId → { n, until } (krótkotrwałe – po restarcie liczy od nowa)
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj, rodzaj === 'err' ? undefined : 'Verification');

registry.register('verify', async () => {
  const tx = config.texts.verify;
  return ui.panel({ title: tx.title, blocks: [ui.zaczepka(tx, 'shield')], rows: [ui.buttons(ui.button('vf:start', tx.button, e('ok')))], banner: 'verification', footer: 'Verification' });
});

async function zweryfikuj(i) {
  const rola = ids.roleId(i.guildId, 'member');
  if (!rola) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
  await i.member.roles.add(rola, 'Verification');
  proby.delete(i.user.id);
  await i.reply(ODP(`**Your account is verified.** Check a seller on ${ids.channelMention(i.guildId, 'check', '#check-seller')} __before__ you pay.`));
  return log(i.guild, 'ogolne', 'Member Verified', [ui.row('Member', kto(i.user)), ui.row('Account Created', ui.ts(i.user.createdTimestamp / 1000, 'D'))], { user: i.user });
}

async function handle(i) {
  const [, akcja, a, b, t] = i.customId.split(':');
  if (akcja === 'start') {
    if (await listy.naLiscie(i.guildId, i.user.id)) return i.reply(ODP(ui.fill(config.texts.errors.blacklisted, { appeals: ids.channelMention(i.guildId, 'appeals', '#appeals') }), 'err'));
    const rola = ids.roleId(i.guildId, 'member');
    if (rola && i.member.roles.cache.has(rola)) return i.reply(ODP('Your account is **already** __verified__.', 'info'));
    const od = i.user.createdTimestamp + (V.minAccountDays || 0) * DZIEN;
    if (od > Date.now()) return i.reply(ODP(`Your account is **too new**. You can verify it ${ui.ts(od / 1000)}.`, 'err'));
    const przerwa = proby.get(i.user.id)?.until || 0;
    if (przerwa > Date.now()) return i.reply(ODP(ui.fill(config.texts.errors.cooldown, { when: ui.ts(przerwa / 1000) }), 'err'));
    if (!V.captcha) return zweryfikuj(i);
    const x = 2 + Math.floor(Math.random() * 9);
    const y = 1 + Math.floor(Math.random() * 9);
    return i.showModal(ui.modal(`vf:capM:${x}:${y}:${Date.now().toString(36)}`, 'Verification', [{ id: 'result', label: `What Is ${x} + ${y}?`, placeholder: 'Enter the number...', max: 3 }]));
  }
  if (akcja === 'capM') {
    if (Date.now() - parseInt(t, 36) > 5 * 60 * 1000) return i.reply(ODP('This form has **expired**. Please click the button __again__.', 'err'));
    if (Number(ui.wartosc(i, 'result')) === Number(a) + Number(b)) return zweryfikuj(i);
    const n = (proby.get(i.user.id)?.n || 0) + 1;
    const koniec = n >= V.maxTries;
    proby.set(i.user.id, koniec ? { n: 0, until: Date.now() + V.cooldownMin * 60 * 1000 } : { n });
    return i.reply(ODP(`**Incorrect answer.** Attempts left: ${ui.code(koniec ? 0 : V.maxTries - n)}`, 'err'));
  }
  return null;
}

module.exports = { name: 'weryfikacja', prefix: 'vf', handle };
