// 🎄 ChristasShop ˈ PANEL KLIENTA – Moje Statystyki, Historia Zakupów, Topka Klientów i PRZENOSZENIE RANG:
// na starym koncie generujesz klucz → na nowym go używasz → historia zakupów, legitki i rangi przechodzą same (klucz działa raz)
const crypto = require('crypto');
const { ModalBuilder, TextInputBuilder, TextInputStyle, LabelBuilder } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ui = require('../style/ui.js');
const sales = require('../sales.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.client;
const K = () => db.load('clients');
const data = (unix) => new Date(unix * 1000).toLocaleDateString('pl-PL', { timeZone: config.timezone });

const OPCJE = [
  { value: 'stats', label: 'Moje Statystyki', emoji: 'user', description: 'Ile wydałeś i ile masz zamówień' },
  { value: 'history', label: 'Historia Zakupów', emoji: 'search', description: 'Twoje ostatnie transakcje' },
  { value: 'top', label: 'Topka Klientów', emoji: 'crown', description: 'Ranking naszych najlepszych klientów' },
  { value: 'move', label: 'Przenieś Rangi', emoji: 'refund', description: 'Jak przenieść dane na nowe konto' },
  { value: 'gen', label: 'Wygeneruj Klucz', emoji: 'settings', description: 'Nowy klucz do przeniesienia rang' },
  { value: 'del', label: 'Usuń Klucz', emoji: 'no', description: 'Unieważnij swój klucz przenoszenia' },
  { value: 'use', label: 'Użyj Klucza', emoji: 'wallet', description: 'Wpisz klucz wygenerowany na starym koncie' },
];

function buildClientPanel() {
  return ui.panel({
    title: T().title,
    blocks: [ui.quote(ui.e('wallet'), T().p1), ui.cta(T().cta)],
    rows: [ui.select('kl:menu', T().placeholder, OPCJE.map((o) => ({ ...o, emoji: ui.e(o.emoji) })))],
    banner: 'klient',
  });
}
registry.register('client', () => buildClientPanel());

// ───────────── widoki prywatne ─────────────
const prywatny = (blocks) => ui.panel({ title: T().title, blocks, ephemeral: true });

function buildStats(uid) {
  const k = sales.klient(uid);
  const ranga = sales.rangaDla(k.suma);
  const nast = sales.nastepna(k.suma);
  return prywatny([
    ui.quote(ui.e('user'), '**Twoje statystyki**'),
    [
      ui.row(ui.e('basket'), 'Zamówienia', ui.code(k.zamowienia)),
      ui.row(ui.e('ok'), 'Potwierdzone', ui.code(k.potwierdzone)),
      ui.row(ui.e('wallet'), 'Suma Wydatków', ui.code(ui.kwota(k.suma))),
      ui.row(ui.e('medal'), 'Ranga', ui.code(ranga ? ranga.name : 'brak')),
      nast ? ui.row(ui.e('rocket'), 'Do Rangi ' + nast.name, ui.code(ui.kwota(nast.min - k.suma))) : null,
    ]
      .filter(Boolean)
      .join('\n'),
  ]);
}

function buildHistory(uid) {
  const z = sales.klient(uid).zakupy.slice(-10).reverse();
  const lista = z.length
    ? z.map((x, i) => `${i + 1}. ${ui.code(ui.tnij(`${x.ilosc > 1 ? `${x.ilosc}x ` : ''}${x.produkt || 'Produkt'}`, 40))} · ${ui.code(ui.kwota(x.kwota))} · ${data(x.at)}`).join('\n')
    : ui.quote(ui.e('info'), '**Jeszcze** nic u nas __nie kupiłeś__ - zajrzyj na asortyment!');
  return prywatny([`${ui.quote(ui.e('search'), '**Twoje ostatnie zakupy:**')}\n${lista}`]);
}

function buildTop(uid) {
  const top = sales.topKlienci();
  const moje = top.findIndex(([id]) => id === uid);
  const lista = top.length
    ? top
        .slice(0, 10)
        .map(([id, kw], i) => `${i + 1}. <@${id}> · ${ui.code(ui.kwota(kw))}`)
        .join('\n')
    : ui.quote(ui.e('info'), '**Topka** jest jeszcze __pusta__ - możesz być pierwszy!');
  return prywatny([`${ui.quote(ui.e('crown'), '**Topka Klientów:**')}\n${lista}`, ui.quote(ui.e('user'), `**Twoje miejsce:** ${ui.code(moje >= 0 ? `#${moje + 1}` : 'brak')}`)]);
}

function buildMove() {
  return prywatny([
    ui.quote(ui.e('refund'), '**Zmieniasz konto?** Rangi i historia zakupów __przejdą z Tobą__ - to szybka piłka:'),
    [
      ui.quote(ui.e('arrow'), '**Na starym koncie** wybierz __Wygeneruj Klucz__ i zapisz go.'),
      ui.quote(ui.e('arrow'), '**Na nowym koncie** wybierz __Użyj Klucza__ i wklej go.'),
      ui.quote(ui.e('arrow'), '**Gotowe!** Zakupy, legitki i rangi są __na nowym koncie__.'),
    ].join('\n'),
  ]);
}

// ───────────── klucze ─────────────
const nowyKlucz = () => `CS-${crypto.randomBytes(3).toString('hex').toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
const kluczUsera = (uid) => Object.entries(K().keys).find(([, v]) => v.userId === uid)?.[0] || null;

function generuj(uid) {
  const k = K();
  const stary = kluczUsera(uid);
  if (stary) delete k.keys[stary];
  const klucz = nowyKlucz();
  k.keys[klucz] = { userId: uid, at: ui.now() };
  db.save('clients');
  return klucz;
}
function usun(uid) {
  const stary = kluczUsera(uid);
  if (!stary) return false;
  delete K().keys[stary];
  db.save('clients');
  return true;
}

async function uzyj(interaction, klucz) {
  const k = K();
  const wpis = k.keys[String(klucz || '').trim().toUpperCase()];
  if (!wpis) return interaction.reply(ui.notice(T().keyBad, 'err'));
  if (wpis.userId === interaction.user.id) return interaction.reply(ui.notice(T().keyOwn, 'err'));
  delete k.keys[String(klucz).trim().toUpperCase()];
  db.save('clients');
  await interaction.deferReply({ flags: ui.EPH });
  const ile = sales.przenies(wpis.userId, interaction.user.id);
  await sales.syncRanks(interaction.guild, interaction.user.id).catch(() => {});
  await sales.syncRanks(interaction.guild, wpis.userId).catch(() => {}); // stare konto traci rangi
  await interaction.editReply(ui.forEdit(ui.notice(`${T().moved} ${ui.code(`${ui.odm(ile, 'wpis', 'wpisy', 'wpisów')}`)}`, 'ok')));
  for (const x of ['stats', 'team', 'settle']) registry.refreshSoon(interaction.client, x);
  return log(interaction.guild, 'Przeniesienie Rang', [ui.row(ui.e('user'), 'Ze Konta', `<@${wpis.userId}> ${ui.code(wpis.userId)}`), ui.row(ui.e('user'), 'Na Konto', `<@${interaction.user.id}> ${ui.code(interaction.user.id)}`), ui.row(ui.e('number'), 'Przeniesione', ui.code(ile))]);
}

function modalKlucza() {
  return new ModalBuilder()
    .setCustomId('kl:usem')
    .setTitle('Użyj Klucza Przenoszenia')
    .addLabelComponents(new LabelBuilder().setLabel('Klucz z Twojego starego konta').setTextInputComponent(new TextInputBuilder().setCustomId('klucz').setStyle(TextInputStyle.Short).setPlaceholder('np. CS-1A2B3C-4D5E6F').setMinLength(6).setMaxLength(30).setRequired(true)));
}

async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (akcja === 'usem') return uzyj(interaction, interaction.fields.getTextInputValue('klucz'));
  if (akcja !== 'menu') return null;
  const v = interaction.values[0];
  const uid = interaction.user.id;
  if (v === 'use') await interaction.showModal(modalKlucza());
  else if (v === 'stats') await interaction.reply(buildStats(uid));
  else if (v === 'history') await interaction.reply(buildHistory(uid));
  else if (v === 'top') await interaction.reply(buildTop(uid));
  else if (v === 'move') await interaction.reply(buildMove());
  else if (v === 'gen') await interaction.reply(ui.notice(ui.fill(T().keyMade, { klucz: ui.code(generuj(uid)) }), 'ok'));
  else if (v === 'del') {
    const ok = usun(uid);
    await interaction.reply(ui.notice(ok ? T().keyDeleted : T().keyNone, ok ? 'ok' : 'info'));
  }
  return registry.reset(interaction, 'client'); // placeholder wraca – można wybrać to samo jeszcze raz
}

module.exports = { buildClientPanel, buildStats, buildHistory, buildTop, buildMove, generuj, usun, uzyj, handle };
