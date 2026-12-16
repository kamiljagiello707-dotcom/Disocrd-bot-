// Weryfikacja: przycisk → szybkie działanie w modalu → rola Zweryfikowany.
const config = require('../config');
const ui = require('../style/ui');
const ids = require('../ids');
const registry = require('../panels/registry');
const { log } = require('../logs');
const { odp } = require('../util');

const T = config.teksty.weryfikacja;

if (config.weryfikacja.wlaczona)
  registry.register('weryfikacja', {
    kanal: 'weryfikacja',
    build: async () =>
      ui.panel({
        title: 'Weryfikacja',
        blocks: [ui.quote(T.zaczepka, 'tarcza'), ui.cta(T.cta)],
        rows: [ui.button('wf:start', T.przycisk, 'tarcza', 'Success')],
        banner: 'weryfikacja',
        footer: 'Weryfikacja',
      }),
  });

async function handle(i) {
  const [, akcja, a, b] = i.customId.split(':');
  const rola = ids.rolaId(i.guild, 'zweryfikowany');
  if (!rola) return odp(i, ui.notice(config.teksty.odp.blad, 'err'));
  if (i.member.roles.cache.has(rola)) return odp(i, ui.notice('Już jesteś __zweryfikowany__!', 'info'));

  if (akcja === 'start') {
    const x = 2 + Math.floor(Math.random() * 8);
    const y = 1 + Math.floor(Math.random() * 9);
    return i.showModal(ui.modal(`wf:odp:${x}:${y}`, 'Weryfikacja', [{ id: 'wynik', label: `Ile to ${x} + ${y}?`, placeholder: 'np. 10', max: 3 }]));
  }
  if (akcja === 'odp') {
    const ok = parseInt(i.fields.getTextInputValue('wynik'), 10) === Number(a) + Number(b);
    if (!ok) return odp(i, ui.notice('**Zły wynik!** Spróbuj __jeszcze raz__.', 'err'));
    await i.member.roles.add(rola, 'Weryfikacja');
    await odp(i, ui.notice('**Gotowe!** Witaj na __serwerze__!', 'ok'));
    return log(i.guild, 'system', 'Weryfikacja', [
      ['Kto', `${i.user} ${ui.code(i.user.username)}`],
      ['Konto Od', ui.ts(i.user.createdAt, 'R')],
    ]);
  }
  return null;
}

module.exports = { name: 'weryfikacja', prefix: 'wf', handle };
