// 💧 Anatrade™︲NASZA KADRA: przycisk na panelu → prywatne menu z nickami zespołu (od najwyższej rangi) → karta osoby:
// ile legitek, ile kasy przyjęła i jej ostatnie 5 legitek. Lista bierze się z ról (config.team.kadra), więc jest zawsze aktualna.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { Seller, Sale, LegitCheck } = require('../db/models');
const { czysty } = require('../services/sellers.js');
const lc = require('./lc.js');
const { ranga, nazwa } = require('./team.js');

const { e } = ui;
const TX = config.texts.kadra;
const RANGI = config.team.kadra;
const OSTATNIE = 5;
const lista = (guild) =>
  [...guild.members.cache.values()]
    .filter((m) => !m.user.bot && ranga(m))
    .sort((a, b) => RANGI.indexOf(ranga(a)) - RANGI.indexOf(ranga(b)) || a.displayName.localeCompare(b.displayName, 'pl'))
    .slice(0, 25);

registry.register('kadra', async () => ui.staly({ title: TX.title, blocks: [ui.zaczepka(TX, 'kadra')], rows: [ui.buttons(ui.button('kd:lista', TX.button, e('osoba')))], banner: 'kadra', footer: TX.title }));

// samo „Wybierz…” z menu, bez ramki i nagłówka
const wybor = (guild) =>
  ui.panel({
    title: null,
    footer: false,
    frame: false,
    blocks: [ui.quote(TX.pick)],
    rows: [ui.select('kd:os', TX.placeholder, lista(guild).map((m) => ({ label: czysty(m.displayName), value: m.id, plain: true })))],
    ephemeral: true,
  });

async function karta(guild, userId) {
  const member = await guild.members.fetch(userId).catch(() => null);
  const klucz = member && ranga(member);
  if (!klucz) return ui.notice('Tej osoby **nie ma już** w __naszym zespole__.', 'err');
  const moje = { guildId: guild.id, sellerId: userId };
  const [s, [kasa], ile, ostatnie] = await Promise.all([
    Seller.findOne({ guildId: guild.id, userId, active: true }).lean(),
    Sale.aggregate([{ $match: moje }, { $group: { _id: null, gr: { $sum: '$amountGr' } } }]),
    LegitCheck.countDocuments({ ...moje, ...lc.LICZY }),
    LegitCheck.find({ ...moje, ...lc.LICZY }).sort({ createdAt: -1 }).limit(OSTATNIE).lean(),
  ]);
  const linie = [
    ui.row(s ? 'Sprzedawca' : 'Osoba', `<@${userId}>`),
    ui.row('Ranga', ids.roleMention(guild.id, klucz) || ui.code(nazwa(klucz))),
    // legitki i kasa tylko u osób, które sprzedają
    s || ile ? ui.row('Ilość Legitek', ui.code(ui.odm(ile, 'Legitka', 'Legitki', 'Legitek'))) : null,
    s || kasa ? ui.row('Kasa Przyjęta', ui.code(ui.zl(kasa?.gr))) : null,
    ids.maRole(member, ['vacation']) ? ui.row('Teraz', ids.roleMention(guild.id, 'vacation'), e('urlop')) : ids.maRole(member, ['duty']) ? ui.row('Teraz', ids.roleMention(guild.id, 'duty'), e('online')) : null,
  ];
  const wpis = (x, n) => `> -# **${n + 1}.** +rep <@${userId}> ${/^\d/.test(lc.opis(x)) || lc.opis(x).startsWith('x') ? '' : 'x1 '}${ui.tnij(ui.clean(lc.opis(x)), 80)} [${ui.zl(x.amountGr)}]${x.method ? ` [${ui.clean(x.method)}]` : ''}`;
  return ui.panel({
    title: TX.title,
    blocks: [
      { text: linie.filter(Boolean).join('\n'), thumbnail: member.user.displayAvatarURL({ size: 256 }) },
      ...(ostatnie.length ? ['sep', [ui.quote(`**${ostatnie.length === OSTATNIE ? `Ostatnie ${OSTATNIE} Legitek` : 'Ostatnie Legitki'}:**`), ...ostatnie.map(wpis)].join('\n')] : []),
    ],
    strip: true,
    ephemeral: true,
    footer: TX.title,
  });
}

async function handle(i) {
  if (i.customId === 'kd:lista') return i.reply(lista(i.guild).length ? wybor(i.guild) : ui.notice('**Nikogo** tu jeszcze __nie ma__.', 'info'));
  if (i.customId !== 'kd:os') return null;
  await i.deferReply({ flags: ui.EPH });
  return i.editReply(ui.forReply(await karta(i.guild, i.values[0])));
}

// start: bot musi znać wszystkie osoby z rangami (Discord sam z siebie podaje tylko aktywne)
async function onReady(client) {
  for (const guild of client.guilds.cache.values()) await guild.members.fetch().catch((err) => console.error('⚠️ Lista osób:', err.message));
}

module.exports = { name: 'nasza kadra', prefix: 'kd', handle, onReady };
