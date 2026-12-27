// 🌊 Wymień Kaskę︲NASZA KADRA: przycisk na panelu → prywatne menu z exchangerami i ich limitem → karta: ile wymian, obrót i ostatnie 5 wymian.
// Lista to aktywni exchangerzy (services/sellers.js), więc jest zawsze aktualna.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const { Sale } = require('../db/models');

const { e } = ui;
const TX = config.texts.kadra;
const OSTATNIE = 5;

registry.register('kadra', async () => ui.panel({ title: TX.title, blocks: [ui.zaczepka(TX, 'kadra')], rows: [ui.buttons(ui.button('kd:lista', TX.button, e('osoby')))], banner: 'kadra', footer: TX.title }));

// samo „Wybierz…” z menu, bez ramki i nagłówka
async function wybor(guild) {
  const osoby = [];
  for (const s of await sellers.aktywni(guild.id)) {
    const m = await guild.members.fetch(s.userId).catch(() => null);
    if (m) osoby.push({ label: `${ui.tnij(sellers.czysty(m.displayName), 60)}${config.sellers.nick.replace('{limit}', sellers.limitTxt(s.limitGr))}`, description: `@${m.user.username}`, value: m.id, emoji: e('wymiana') });
  }
  if (!osoby.length) return ui.notice(TX.empty, 'info');
  return ui.panel({ title: null, footer: false, frame: false, blocks: [ui.quote(TX.pick)], rows: [ui.select('kd:os', TX.placeholder, osoby)], ephemeral: true });
}

async function karta(guild, userId) {
  const member = (await sellers.aktywny(guild.id, userId)) && (await guild.members.fetch(userId).catch(() => null));
  if (!member) return ui.notice('Ta osoba **już** u nas __nie wymienia__.', 'err');
  const moje = { guildId: guild.id, sellerId: userId };
  const [[razem], ostatnie] = await Promise.all([
    Sale.aggregate([{ $match: moje }, { $group: { _id: null, gr: { $sum: '$amountGr' }, n: { $sum: 1 } } }]),
    Sale.find(moje).sort({ createdAt: -1 }).limit(OSTATNIE).lean(),
  ]);
  return ui.panel({
    title: TX.title,
    blocks: [
      {
        text: [ui.row('Exchanger', `<@${userId}>`, e('osoba')), ui.row('Ilość Wymian', ui.code(razem?.n || 0), e('wymiana')), ui.row('Obrót', ui.code(ui.zl(razem?.gr)), e('pieniadze'))].join('\n'),
        thumbnail: member.user.displayAvatarURL({ size: 256 }),
      },
      ...(ostatnie.length
        ? ['sep', ui.numery(ostatnie.length === OSTATNIE ? `Ostatnie ${OSTATNIE} Wymian` : 'Ostatnie Wymiany', ostatnie.map((x) => `${ui.clean(x.product)} . ${ui.zl(x.amountGr)} . ${ui.dataTxt(x.createdAt)}`))]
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
