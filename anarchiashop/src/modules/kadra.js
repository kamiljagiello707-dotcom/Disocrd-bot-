// ⚔️ AnarchiaShop︲NASZA KADRA: przycisk na panelu → prywatne menu ze sprzedawcami → karta: ile legitek, ile kasy przyjęte i ostatnie 5 legitek.
// Lista to aktywni sprzedawcy (services/sellers.js), więc jest zawsze aktualna.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const { Sale, LegitCheck } = require('../db/models');

const { e } = ui;
const TX = config.texts.kadra;
const OSTATNIE = 5;

registry.register('kadra', async () => ui.panel({ title: TX.title, blocks: [[ui.quote(TX.body, e('osoba')), '', ui.quote(TX.cta)].join('\n')], rows: [ui.buttons(ui.button('kd:lista', TX.button, e('osoba')))], banner: 'kadra', footer: TX.title }));

// samo „Wybierz…” z menu, bez ramki i nagłówka
async function wybor(guild) {
  const osoby = [];
  for (const s of await sellers.aktywni(guild.id)) {
    const m = await guild.members.fetch(s.userId).catch(() => null);
    if (m) osoby.push({ label: sellers.czysty(m.displayName), value: m.id });
  }
  if (!osoby.length) return ui.notice(config.texts.settlements.empty, 'info');
  return ui.panel({ title: null, footer: false, frame: false, blocks: [ui.quote(TX.pick)], rows: [ui.select('kd:os', TX.placeholder, osoby)], ephemeral: true });
}

async function karta(guild, userId) {
  const member = (await sellers.aktywny(guild.id, userId)) && (await guild.members.fetch(userId).catch(() => null));
  if (!member) return ui.notice('Ta osoba **już** u nas __nie sprzedaje__.', 'err');
  const moje = { guildId: guild.id, sellerId: userId };
  const [[kasa], ile, ostatnie] = await Promise.all([
    Sale.aggregate([{ $match: moje }, { $group: { _id: null, gr: { $sum: '$amountGr' } } }]),
    LegitCheck.countDocuments(moje),
    LegitCheck.find(moje).sort({ createdAt: -1 }).limit(OSTATNIE).lean(),
  ]);
  return ui.panel({
    title: TX.title,
    blocks: [
      {
        text: [ui.row('Sprzεdɑwcɑ', `<@${userId}>`), ui.row('Ilość Lεgιtεk', ui.code(ui.odm(ile, 'Lεgιtkɑ', 'Lεgιtkι', 'Lεgιtεk'))), ui.row('Kɑsɑ Przyjętɑ', ui.code(ui.zl(kasa?.gr)))].join('\n'),
        thumbnail: member.user.displayAvatarURL({ size: 256 }),
      },
      ...(ostatnie.length
        ? ['sep', ui.numery(ostatnie.length === OSTATNIE ? `Ostatnie ${OSTATNIE} Lεgιtεk` : 'Ostatnie Lεgιtkι', ostatnie.map((x) => `+rep <@${userId}> x1 ${ui.tnij(ui.clean(x.product), 80)} [${ui.zl(x.amountGr)}] [${ui.clean(x.method)}]`))]
        : []),
    ],
    ephemeral: true,
    indent: 3,
    footer: TX.title,
  });
}

async function handle(i) {
  const widok = i.customId === 'kd:lista' ? () => wybor(i.guild) : i.customId === 'kd:os' ? () => karta(i.guild, i.values[0]) : null;
  if (!widok) return null;
  await i.deferReply({ flags: ui.EPH });
  return i.editReply(ui.forReply(await widok()));
}

module.exports = { name: 'nasza kadra', prefix: 'kd', handle };
