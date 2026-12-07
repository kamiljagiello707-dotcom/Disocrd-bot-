// ⚡ VoltCode ▸ PANEL ADMINA – statystyki sklepu (dziś / łącznie) + przełączniki bez restartu:
// sklep, weryfikacja, captcha, powiadomienia sprzedawców, auto-drop i otwarte stanowiska w rekrutacji
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const S = require('../settings.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const dzien = (unix) => new Date(unix * 1000).toLocaleDateString('sv-SE', { timeZone: config.timezone });
const onOff = (v) => (v ? 'wł.' : 'wył.');

function buildAdmin() {
  const zam = db.load('orders').done || [];
  const dzis = zam.filter((o) => dzien(o.at) === dzien(ui.now()));
  const suma = (l) => l.reduce((a, o) => a + o.pln, 0);
  const rv = db.load('reviews');
  const sr = rv.list.length ? rv.list.reduce((a, x) => a + x.stars, 0) / rv.list.length : 0;
  return ui.panel({
    title: 'Panel Admina',
    lead: 'Statystyki sklepu i szybkie ustawienia.',
    blocks: [
      [
        ui.row(ui.e('money'), 'Obrót', `${ui.code(ui.kwota(suma(dzis)))} dziś ${ui.sep()} ${ui.code(ui.kwota(suma(zam)))} łącznie`),
        ui.row(ui.e('cart'), 'Zamówienia', `${ui.code(dzis.length)} dziś ${ui.sep()} ${ui.code(zam.length)} łącznie`),
        ui.row(ui.e('ticket'), 'Otwarte tickety', ui.code(Object.keys(db.load('tickets').open).length)),
        ui.row(ui.e('star'), 'Opinie', `${ui.code(rv.count)} ${ui.sep()} średnia ${ui.code(sr.toFixed(2))}`),
        ui.row(ui.e('legit'), 'Legit checki', ui.code(db.load('legit').count)),
      ].join('\n'),
      'sep',
      [
        ui.row(ui.e('cart'), 'Sklep', ui.code(S.otwarty() ? 'otwarty' : 'zamknięty')),
        ui.row(ui.e('shield'), 'Weryfikacja', `${ui.code(onOff(S.verify('enabled')))} captcha ${ui.code(onOff(S.verify('captcha')))}`),
        ui.row(ui.e('bell'), 'Powiadomienia', `ping ${ui.code(onOff(S.notify('ping')))} karta ${ui.code(onOff(S.notify('card')))} PV ${ui.code(onOff(S.notify('dm')))}`),
        ui.row(ui.e('gift'), 'Auto-drop', ui.code(onOff(S.autoDrop()))),
      ].join('\n'),
    ],
    rows: [
      ui.select('ad:set', `${ui.raw('settings')} Co chcesz przełączyć?`, [
        { label: S.otwarty() ? 'Zamknij sklep' : 'Otwórz sklep', value: 'open', emoji: ui.e('cart') },
        { label: 'Weryfikacja wł./wył.', value: 'verify', emoji: ui.e('shield') },
        { label: 'Captcha wł./wył.', value: 'captcha', emoji: ui.e('puzzle') },
        { label: 'Ping sprzedawców wł./wył.', value: 'ping', emoji: ui.e('bell') },
        { label: 'Karta na #zamówienia wł./wył.', value: 'card', emoji: ui.e('list') },
        { label: 'PV do sprzedawców wł./wył.', value: 'dm', emoji: ui.e('chat') },
        { label: 'Auto-drop wł./wył.', value: 'drop', emoji: ui.e('gift') },
        { label: 'Stanowiska w rekrutacji', value: 'positions', emoji: ui.e('users') },
      ]),
    ],
    banner: 'admin',
    footer: 'Panel Admina',
  });
}
registry.register('admin', () => buildAdmin());

async function handle(interaction) {
  if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
  const [, akcja] = interaction.customId.split(':');
  let opis = null;
  if (akcja === 'set') {
    const v = interaction.values[0];
    if (v === 'positions') {
      await interaction.reply(
        ui.panel({
          title: 'Stanowiska',
          section: 'Panel Admina',
          lead: 'Zaznacz stanowiska, na które teraz szukacie ludzi.',
          thumb: false,
          rows: [ui.select('ad:pos', 'Otwarte stanowiska…', config.recruitment.positions.map((p) => ({ label: p.name, value: p.id, emoji: ui.e(p.emoji), default: S.pozycja(p.id).open })), { min: 0, max: config.recruitment.positions.length })],
          footer: 'Panel Admina',
          ephemeral: true,
        }),
      );
      return registry.reset(interaction, 'admin');
    }
    if (v === 'open') S.ustaw('open', !S.otwarty()), (opis = `Sklep ${S.otwarty() ? 'otwarty' : 'zamknięty'}`);
    if (v === 'verify') S.ustawGrupa('verify', 'enabled', !S.verify('enabled')), (opis = `Weryfikacja ${onOff(S.verify('enabled'))}`);
    if (v === 'captcha') S.ustawGrupa('verify', 'captcha', !S.verify('captcha')), (opis = `Captcha ${onOff(S.verify('captcha'))}`);
    if (['ping', 'card', 'dm'].includes(v)) S.ustawGrupa('notify', v, !S.notify(v)), (opis = `Powiadomienia (${v}) ${onOff(S.notify(v))}`);
    if (v === 'drop') S.ustaw('autoDrop', !S.autoDrop()), (opis = `Auto-drop ${onOff(S.autoDrop())}`);
    await interaction.update(ui.forEdit(buildAdmin()));
    await interaction.followUp(ui.notice(`**Zapisane:** ${opis}${v === 'verify' ? ' – wpisz /setup, żeby przestawić uprawnienia kanałów.' : ''}`, 'ok'));
    if (v === 'open') registry.refreshSoon(interaction.client, 'products', 500);
    if (v === 'captcha') registry.refreshSoon(interaction.client, 'verify', 500);
  }
  if (akcja === 'pos') {
    for (const p of config.recruitment.positions) S.ustawGrupa('positions', p.id, interaction.values.includes(p.id));
    opis = `Otwarte stanowiska: ${interaction.values.length}`;
    await interaction.update(ui.forEdit(ui.notice(`**Zapisane!** ${opis} – panel rekrutacji zmieni się sam.`, 'ok')));
    registry.refreshSoon(interaction.client, 'recruitment', 500);
  }
  return opis ? log(interaction.guild, 'Ustawienia', [ui.row(ui.e('settings'), 'Zmiana', ui.code(opis)), ui.row(ui.e('user'), 'Kto', `<@${interaction.user.id}>`)]) : null;
}

module.exports = { buildAdmin, handle };
