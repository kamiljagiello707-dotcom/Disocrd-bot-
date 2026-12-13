// 🪙 ZamieńGrosza︲PANEL KLIENTA – 3 opcje: Sprawdź Swoje Statystyki (Wymieniłeś / Ranga / Potwierdzone Wymiany),
// Obczaj Swoje Wymiany (historia) i Zobacz Topkę Klientów. Wszystko liczy się samo z ticketów i legit checków.
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const sales = require('../sales.js');
const registry = require('./registry.js');

const T = () => config.texts.client;
const data = (unix) => new Date(unix * 1000).toLocaleDateString('pl-PL', { timeZone: config.timezone });

const OPCJE = [
  { value: 'stats', label: 'Sprawdź Swoje Statystyki', emoji: 'user', description: 'Ile wymieniłeś, ranga i potwierdzone wymiany' },
  { value: 'history', label: 'Obczaj Swoje Wymiany', emoji: 'exchange', description: 'Historia Twoich ostatnich wymian' },
  { value: 'top', label: 'Zobacz Topkę Klientów', emoji: 'crown', description: 'Kto wymienił u nas najwięcej' },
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

// Twoje Statystyki: Wymieniłeś / Ranga / Potwierdzone Wymiany
function buildStats(uid) {
  const k = sales.klient(uid);
  const ranga = sales.rangaDla(k.suma);
  return prywatny([
    ui.quote(ui.e('user'), `**${T().stats}**`),
    [ui.row(ui.e('money'), 'Wymieniłeś', ui.code(ui.kwota(k.suma))), ui.row(ui.e('medal'), 'Ranga', ui.code(ranga ? ranga.name : 'brak')), ui.row(ui.e('legit'), 'Potwierdzone Wymiany', ui.code(k.potwierdzone))].join('\n'),
  ]);
}

// Twoje Wymiany: historia (ostatnie 10) – ✔ przy wymianie potwierdzonej legit checkiem
function buildHistory(uid) {
  const z = sales.klient(uid).zakupy.slice(-10).reverse();
  if (!z.length) return prywatny([ui.quote(ui.e('info'), ui.fill(T().noHistory, { tickety: ids.channelMention('tickets') }))]);
  const lista = z.map((x, i) => `${i + 1}. ${ui.code(ui.tnij(x.produkt || 'Wymiana', 40))} · ${ui.code(ui.kwota(x.kwota))} · ${data(x.at)}${x.lc ? ` ${ui.e('legit')}` : ''}`).join('\n');
  return prywatny([`${ui.quote(ui.e('exchange'), `**${T().history}:**`)}\n${lista}`]);
}

function buildTop(uid) {
  const top = sales.topKlienci();
  const moje = top.findIndex(([id]) => id === uid);
  const lista = top.length
    ? top
        .slice(0, 10)
        .map(([id, kw], i) => `${i + 1}. <@${id}> · ${ui.code(ui.kwota(kw))}`)
        .join('\n')
    : ui.quote(ui.e('info'), T().noTop);
  return prywatny([`${ui.quote(ui.e('crown'), `**${T().top}:**`)}\n${lista}`, ui.quote(ui.e('user'), `**Twoje miejsce:** ${ui.code(moje >= 0 ? `#${moje + 1}` : 'brak')}`)]);
}

async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (akcja !== 'menu') return null;
  const v = interaction.values[0];
  const uid = interaction.user.id;
  if (v === 'stats') await interaction.reply(buildStats(uid));
  else if (v === 'history') await interaction.reply(buildHistory(uid));
  else if (v === 'top') await interaction.reply(buildTop(uid));
  return registry.reset(interaction, 'client'); // placeholder wraca – można wybrać to samo jeszcze raz
}

module.exports = { buildClientPanel, buildStats, buildHistory, buildTop, handle };
