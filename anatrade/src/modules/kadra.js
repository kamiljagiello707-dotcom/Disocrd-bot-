// 🧨 Anatrade™︲NASZA KADRA: menu z nickami zespołu (od najwyższej rangi) → prywatna karta osoby z awatarem.
// Lista bierze się z ról (config.team.kadra) i odświeża się sama, gdy ktoś dostanie albo straci rangę.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { Seller, Sale, LegitCheck } = require('../db/models');
const { czysty } = require('../services/sellers.js');
const { ranga, nazwa } = require('./team.js');

const { e } = ui;
const RANGI = config.team.kadra;
const lista = (guild) =>
  [...guild.members.cache.values()]
    .filter((m) => !m.user.bot && ranga(m))
    .sort((a, b) => RANGI.indexOf(ranga(a)) - RANGI.indexOf(ranga(b)) || a.displayName.localeCompare(b.displayName, 'pl'))
    .slice(0, 25);

registry.register('kadra', async (guild) => {
  const tx = config.texts.kadra;
  return ui.panel({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'kadra')],
    rows: [ui.select('kd:os', tx.placeholder, lista(guild).map((m) => ({ label: czysty(m.displayName), value: m.id, plain: true })))],
    banner: 'kadra',
    footer: 'Nasza Kadra',
  });
});

async function karta(i, userId) {
  const member = await i.guild.members.fetch(userId).catch(() => null);
  const klucz = member && ranga(member);
  if (!klucz) return ui.notice('Tej osoby **nie ma już** w __naszym zespole__.', 'err');
  const [s, sprzedane, lc] = await Promise.all([
    Seller.findOne({ guildId: i.guildId, userId, active: true }).lean(),
    Sale.countDocuments({ guildId: i.guildId, sellerId: userId }),
    LegitCheck.countDocuments({ guildId: i.guildId, sellerId: userId }),
  ]);
  const linie = [
    ui.row('Osoba', `<@${userId}>`, e('osoba')),
    ui.row('Ranga', ids.roleMention(i.guildId, klucz) || ui.code(nazwa(klucz)), e('korona')),
    // zamówienia i LC tylko u osób, które sprzedają
    s || sprzedane ? ui.row('Zrealizowane Zamówienia', ui.code(sprzedane), e('koszyk')) : null,
    s || lc ? ui.row('Legit Checki', ui.code(lc), e('legit')) : null,
    s ? ui.row('W Zespole', ui.ts(s.createdAt), e('kalendarz')) : null,
    ids.maRole(member, ['vacation']) ? ui.row('Teraz', ids.roleMention(i.guildId, 'vacation'), e('urlop')) : null,
  ];
  return ui.panel({ title: 'Nasza Kadra', blocks: [{ text: linie.filter(Boolean).join('\n'), thumbnail: member.user.displayAvatarURL({ size: 256 }) }], ephemeral: true });
}

async function handle(i) {
  if (i.customId !== 'kd:os') return null;
  await i.reply(await karta(i, i.values[0]));
  return registry.reset(i, 'kadra');
}

// zmiana ról albo nicku kogoś z zespołu → lista w menu odświeża się sama
async function guildMemberUpdate(stary, nowy) {
  const byl = !stary.partial && ranga(stary);
  const jest = ranga(nowy);
  if (stary.partial ? jest : byl !== jest || (jest && stary.displayName !== nowy.displayName)) registry.refreshSoon(nowy.guild, 'kadra');
}
async function guildMemberRemove(member) {
  if (ranga(member)) registry.refreshSoon(member.guild, 'kadra');
}
// start: bot musi znać wszystkie osoby z rangami (Discord sam z siebie podaje tylko aktywne)
async function onReady(client) {
  for (const guild of client.guilds.cache.values()) await guild.members.fetch().catch((err) => console.error('⚠️ Lista osób:', err.message));
}

module.exports = { name: 'nasza kadra', prefix: 'kd', handle, onReady, events: { guildMemberUpdate, guildMemberRemove } };
