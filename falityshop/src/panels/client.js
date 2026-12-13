// 💎 FalityShop︲PANEL KLIENTA – 3 opcje: Twój Profil (Ile Wydałeś / Ilość Wystawionych LC / Do Następnej Rangi Potrzebujesz),
// Historia LC („Twoja Historia:” + ilość LC) i Zrealizowane Tickety. Wszystko liczy się samo z ticketów i legit checków.
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const sales = require('../sales.js');
const registry = require('./registry.js');

const T = () => config.texts.client;
const OPCJE = () => [
  { value: 'profil', label: T().profile, emoji: 'user', description: 'Ile wydałeś, ilość LC i ranga' },
  { value: 'lc', label: T().history, emoji: 'legit', description: 'Twoje wystawione legit checki' },
  { value: 'tickety', label: T().tickets, emoji: 'ticket', description: 'Twoje zrealizowane zamówienia' },
];

function buildClientPanel() {
  return ui.panel({
    title: T().title,
    blocks: [`${ui.quote(ui.e('user'), T().p1)}\n${ui.cta(T().cta)}`],
    rows: [ui.select('kl:menu', T().placeholder, OPCJE().map((o) => ({ ...o, emoji: ui.e(o.emoji) })))],
    banner: 'klient',
  });
}
registry.register('client', () => buildClientPanel());

// ───────────── widoki prywatne (bez banera) ─────────────
const prywatny = (title, blocks) => ui.panel({ title, blocks, footer: T().title, ephemeral: true });
const mojeLc = (uid) => (db.load('legit').entries || []).filter((x) => x.userId === uid);

// Twój Profil: Ile Wydałeś / Ilość Wystawionych LC / Ranga / Do Następnej Rangi Potrzebujesz
function buildProfil(user) {
  const k = sales.klient(user.id);
  const ranga = sales.rangaDla(k.suma);
  const next = sales.nastepna(k.suma);
  const brakuje = next ? sales.r2(next.min - k.suma) : 0;
  const od = ranga?.min || 0;
  const postep = next ? (k.suma - od) / (next.min - od || 1) : 1;
  const wiersze = [
    ui.row(ui.e('money'), 'Ile Wydałeś', ui.code(ui.kwota(k.suma))),
    ui.row(ui.e('legit'), 'Ilość Wystawionych LC', ui.code(mojeLc(user.id).length)),
    ui.row(ui.e('medal'), 'Twoja Ranga', ui.code(ranga ? ranga.name : 'brak')),
    next ? ui.row(ui.e('rocket'), 'Do Następnej Rangi Potrzebujesz', `${ui.code(ui.kwota(brakuje))} . ${ui.code(next.name)}`) : ui.linia(ui.e('crown'), T().maxRank),
    next ? ui.linia(ui.e('chart'), ui.code(`${ui.pasek(postep)} ${Math.floor(Math.max(0, Math.min(1, postep)) * 100)}%`)) : null,
  ].filter(Boolean);
  return prywatny(T().profile, [{ text: `${ui.quote(ui.e('user'), T().profileP1)}\n\n${wiersze.join('\n')}`, thumbnail: user.displayAvatarURL({ extension: 'png', size: 256 }) }]);
}

// Historia LC: „Twoja Historia:” – ostatnie 10 legit checków + ilość wystawionych LC
function buildHistoria(uid) {
  const lc = mojeLc(uid);
  if (!lc.length) return prywatny(T().history, [ui.quote(ui.e('info'), ui.fill(T().noHistory, { tickety: ids.channelMention('tickets') }))]);
  const lista = lc
    .slice(-10)
    .reverse()
    .map((x, i) => `> ${i + 1}. ${ui.code(ui.tnij(x.produkt || 'Zakup', 40))} . ${ui.code(ui.kwota(x.kwota))} . <@${x.sellerId}> . ${ui.ts(x.at, 'd')}`)
    .join('\n');
  return prywatny(T().history, [`${ui.quote(ui.e('scroll'), T().historyP1)}\n${lista}`, ui.row(ui.e('legit'), 'Ilość Wystawionych LC', ui.code(lc.length))]);
}

// Zrealizowane Tickety: ID . co . za ile . kiedy (✔ = potwierdzone legit checkiem)
function buildTickety(uid) {
  const z = sales.klient(uid).zakupy.filter((x) => x.zrodlo === 'ticket');
  if (!z.length) return prywatny(T().tickets, [ui.quote(ui.e('info'), ui.fill(T().noTickets, { tickety: ids.channelMention('tickets') }))]);
  const lista = z
    .slice(-10)
    .reverse()
    .map((x, i) => `> ${i + 1}. ${ui.code(x.id)} . ${ui.code(ui.tnij(x.produkt || 'Zakup', 40))} . ${ui.code(ui.kwota(x.kwota))} . ${ui.ts(x.at, 'd')}${x.lc ? ` ${ui.e('legit')}` : ''}`)
    .join('\n');
  return prywatny(T().tickets, [`${ui.quote(ui.e('ticket'), T().ticketsP1)}\n${lista}`, ui.row(ui.e('ok'), 'Zrealizowane Tickety', ui.code(z.length))]);
}

async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (akcja !== 'menu') return null;
  const v = interaction.values[0];
  const uid = interaction.user.id;
  if (v === 'profil') await interaction.reply(buildProfil(interaction.user));
  else if (v === 'lc') await interaction.reply(buildHistoria(uid));
  else if (v === 'tickety') await interaction.reply(buildTickety(uid));
  return registry.reset(interaction, 'client'); // placeholder wraca – można wybrać to samo jeszcze raz
}

module.exports = { buildClientPanel, buildProfil, buildHistoria, buildTickety, handle };
