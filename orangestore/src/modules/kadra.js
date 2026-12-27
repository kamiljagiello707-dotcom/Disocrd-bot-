// 🍊 OrangeStore︲NASZA KADRA: przycisk na panelu → prywatne menu ze sprzedawcami → karta: co sprzedaje, ile ma legitek i ostatnie z nich.
// Lista to aktywni sprzedawcy (services/sellers.js), więc jest zawsze aktualna. To, co sprzedaje, każdy ustawia w Panelu Sprzedawcy.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const { Sale, LegitCheck } = require('../db/models');

const { e } = ui;
const TX = config.texts.kadra;
const K = config.kadra;

registry.register('kadra', async () => ui.panel({ title: TX.title, blocks: [ui.zaczepka(TX, 'kadra')], rows: [ui.buttons(ui.button('kd:lista', TX.button, e('osoby')))], banner: 'kadra', footer: TX.title }));

async function wybor(guild) {
  const osoby = [];
  for (const s of await sellers.aktywni(guild.id)) {
    const m = await guild.members.fetch(s.userId).catch(() => null);
    if (m) osoby.push({ label: sellers.czysty(m.displayName), description: umie(s).map((x) => x.label).join(', '), value: m.id, emoji: e('osoba') });
  }
  if (!osoby.length) return ui.notice(config.texts.settlements.empty, 'info');
  return ui.panel({ title: TX.title, blocks: [ui.quote(TX.pick, e('osoby'))], rows: [ui.select('kd:os', TX.placeholder, osoby)], ephemeral: true });
}
const umie = (s) => K.skills.filter((x) => s.skills?.includes(x.id));

async function karta(guild, userId) {
  const s = await sellers.aktywny(guild.id, userId);
  const member = s && (await guild.members.fetch(userId).catch(() => null));
  if (!member) return ui.notice(TX.gone, 'err');
  const moje = { guildId: guild.id, sellerId: userId };
  const [zamowienia, ile, ostatnie] = await Promise.all([Sale.countDocuments(moje), LegitCheck.countDocuments(moje), LegitCheck.find(moje).sort({ createdAt: -1 }).limit(K.lastLc).lean()]);
  const skille = umie(s);
  return ui.panel({
    title: TX.title,
    blocks: [
      {
        text: [
          ui.row('Sprzedawca', `<@${userId}>`, e('osoba')),
          skille.length ? ui.row('Sprzedaje', skille.map((x) => ui.code(x.label)).join(' '), e('metka')) : null,
          zamowienia ? ui.row('Zrealizowane Zamówienia', ui.code(zamowienia), e('koszyk')) : null,
          ile ? ui.row('Zebrane Legitki', ui.code(ile), e('legit')) : null,
        ].filter(Boolean).join('\n'),
        thumbnail: member.user.displayAvatarURL({ size: 256 }),
      },
      ...(ostatnie.length ? ['sep', ui.numery('Ostatnie Legitki', ostatnie.map((x) => `${ui.tnij(ui.clean(x.product), 80)} . ${ui.zl(x.amountGr)} . ${ui.ts(x.createdAt)}`))] : []),
    ],
    ephemeral: true,
  });
}

async function handle(i) {
  const widok = i.customId === 'kd:lista' ? () => wybor(i.guild) : i.customId === 'kd:os' ? () => karta(i.guild, i.values[0]) : null;
  if (!widok) return null;
  await i.deferReply({ flags: ui.EPH });
  return i.editReply(ui.forReply(await widok()));
}

module.exports = { name: 'nasza kadra', prefix: 'kd', handle };
