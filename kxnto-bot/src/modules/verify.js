// 💙 kxnto™︲WERYFIKACJA: przycisk → okienko z prostym działaniem (anty-boty) → ranga Zweryfikowany.
// Za młode konta (np. < 3 dni) nie przejdą, osoby z black listy też nie. Za dużo błędów = chwila przerwy.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { log, kto } = require('../logs.js');

const { e } = ui;
const V = config.verify;
const DZIEN = 24 * 60 * 60 * 1000;
const proby = new Map(); // userId → { n, until } (krótkotrwałe – po restarcie liczy od nowa)

async function panelWeryfikacji() {
  const tx = config.texts.verify;
  return ui.panel({
    title: tx.title,
    blocks: [[ui.quote(tx.body, e('shield')), '', ui.cta(tx.psst, e('info'))].join('\n')],
    rows: ui.stack(ui.button('wf:start', tx.button, e('ok'))),
    banner: 'weryfikacja',
    footer: 'Weryfikacja',
  });
}
registry.register('verify', panelWeryfikacji);

const zablokowany = (userId) => {
  const p = proby.get(userId);
  return p?.until && p.until > Date.now() ? p.until : 0;
};

async function zweryfikuj(i) {
  const rola = ids.roleId(i.guildId, 'member');
  if (!rola) return i.reply(ui.notice(config.texts.errors.notSetup, 'err'));
  if (!i.member?.roles) return i.reply(ui.notice('**Nie widzę Cię** na serwerze - wbij __jeszcze raz__ i spróbuj ponownie!', 'err'));
  await i.member.roles.add(rola, 'Weryfikacja');
  proby.delete(i.user.id);
  await i.reply(ui.notice(`**Gotowe!** Jesteś __zweryfikowany__ - zerknij na ${ids.channelMention(i.guildId, 'portfolio', '#portfolio')} i **opisz nam** swój pomysł na tickecie!`, 'ok', 'Weryfikacja'));
  return log(i.guild, 'ogolne', 'Weryfikacja', [ui.row('Osoba', kto(i.user)), ui.row('Konto Założone', ui.ts(i.user.createdTimestamp / 1000))], { user: i.user });
}

async function handle(i) {
  const [, akcja, a, b, t] = i.customId.split(':');
  if (akcja === 'start') {
    const { czyNaLiscie } = require('./blacklist.js');
    if (await czyNaLiscie(i.guildId, i.user.id)) return i.reply(ui.notice(config.texts.errors.blacklisted, 'err'));
    if (!i.member?.roles) return i.reply(ui.notice('**Nie widzę Cię** na serwerze - wbij __jeszcze raz__ i spróbuj ponownie!', 'err'));
    const rola = ids.roleId(i.guildId, 'member');
    if (rola && i.member.roles.cache.has(rola)) return i.reply(ui.notice('**Już jesteś** zweryfikowany - __rozgość się__!', 'info', 'Weryfikacja'));
    const wiek = Date.now() - i.user.createdTimestamp;
    if (V.minAccountDays && wiek < V.minAccountDays * DZIEN)
      return i.reply(ui.notice(`Twoje konto jest **za młode**! Weryfikacja będzie możliwa ${ui.ts((i.user.createdTimestamp + V.minAccountDays * DZIEN) / 1000)}.`, 'err'));
    const blok = zablokowany(i.user.id);
    if (blok) return i.reply(ui.notice(ui.fill(config.texts.errors.cooldown, { kiedy: ui.ts(blok / 1000) }), 'err'));
    if (!V.captcha) return zweryfikuj(i);
    const x = 2 + Math.floor(Math.random() * 9);
    const y = 1 + Math.floor(Math.random() * 9);
    return i.showModal(ui.modal(`wf:capM:${x}:${y}:${Date.now().toString(36)}`, 'Weryfikacja', [{ id: 'wynik', label: `Ile to jest ${x} + ${y}?`, placeholder: 'Wpisz samą liczbę...', max: 3 }]));
  }
  if (akcja === 'capM') {
    const wazne = Date.now() - parseInt(t, 36) < 5 * 60 * 1000;
    const dobrze = wazne && Number(ui.wartosc(i, 'wynik')) === Number(a) + Number(b);
    if (dobrze) return zweryfikuj(i);
    const p = proby.get(i.user.id) || { n: 0 };
    p.n += 1;
    if (p.n >= V.maxTries) {
      p.until = Date.now() + V.cooldownMin * 60 * 1000;
      p.n = 0;
    }
    proby.set(i.user.id, p);
    return i.reply(ui.notice(wazne ? `**Zły wynik!** Spróbuj __jeszcze raz__ (zostało prób: ${ui.code(p.until ? 0 : V.maxTries - p.n)}).` : '**Okienko wygasło!** Kliknij przycisk __jeszcze raz__.', 'err'));
  }
  return null;
}

module.exports = { name: 'weryfikacja', prefix: 'wf', handle };
