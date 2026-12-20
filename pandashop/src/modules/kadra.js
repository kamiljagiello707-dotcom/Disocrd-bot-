// 🐼 PandaShop︲NASZA KADRA (1:1 jak BearShop): zaczepka + „Wybierz…”, menu ze sprzedawcami (same nicki, bez ikonek)
// → prywatna karta sprzedawcy z awatarem: ranga, zamówienia, sprzedana kaska, klienci, LC, staż, ostatnie zamówienie.
// Lista bierze się z bazy sprzedawców (Panel Admina → Dodaj Sprzedawcę) i odświeża się sama po każdej zmianie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const kasa = require('../services/kasa.js');
const { Seller, Sale, LegitCheck } = require('../db/models');

const { e } = ui;

async function panelKadry(guild) {
  const tx = config.texts.kadra;
  const lista = await Seller.find({ guildId: guild.id, active: true }).sort({ createdAt: 1 }).limit(25).lean();
  return ui.panel({
    title: tx.title,
    blocks: [[ui.quote(tx.body, e('users')), '', ui.cta(tx.cta)].join('\n')],
    rows: [
      ui.select(
        'kd:os',
        lista.length ? tx.placeholder : 'Kadra pojawi się tu już niedługo...',
        lista.map((s) => ({ label: s.baseNick, value: s.userId, plain: true })),
      ),
    ],
    banner: 'kadra',
    footer: 'Nasza Kadra',
  });
}
registry.register('kadra', panelKadry);

async function kartaSprzedawcy(i, userId) {
  const s = await Seller.findOne({ guildId: i.guildId, userId, active: true }).lean();
  if (!s) return ui.notice('Tej osoby **nie ma już** w __naszej kadrze__ - wybierz kogoś innego!', 'err', 'Nasza Kadra');
  const [sprzedaz] = await Sale.aggregate([
    { $match: { guildId: i.guildId, sellerId: userId } },
    { $group: { _id: null, n: { $sum: 1 }, kasa: { $sum: '$kasa' }, klienci: { $addToSet: '$clientId' }, ostatnia: { $max: '$createdAt' } } },
  ]);
  const lc = await LegitCheck.countDocuments({ guildId: i.guildId, sellerId: userId });
  const member = await i.guild.members.fetch(userId).catch(() => null);
  const user = member?.user || (await i.client.users.fetch(userId).catch(() => null));
  const ranga = member ? require('./team.js').rangaOsoby(member) : 'Brak';
  const klienci = (sprzedaz?.klienci || []).filter(Boolean).length;
  const tekst = [
    ui.sekcja(e('user'), `Sprzedawca: <@${userId}>`),
    ui.row('Ranga', ui.code(ranga === 'Brak' ? 'Sprzedawca' : ranga)),
    ui.row('Zrealizowane zamówienia', ui.code(ui.odm(sprzedaz?.n || 0, 'zamówienie', 'zamówienia', 'zamówień'))),
    ui.row('Sprzedana kaska', ui.code(kasa.pelna(sprzedaz?.kasa || 0))),
    ui.row('Obsłużeni klienci', ui.code(ui.odm(klienci, 'osoba', 'osoby', 'osób'))),
    ui.row('Legit Checki', ui.code(lc)),
    '',
    ui.row('W zespole od', ui.ts(s.createdAt)),
    ui.row('Ostatnie zamówienie', sprzedaz?.ostatnia ? ui.ts(sprzedaz.ostatnia) : ui.code('Jeszcze brak')),
  ].join('\n');
  return ui.panel({
    title: 'Nasza Kadra',
    blocks: [
      user ? { text: tekst, thumbnail: user.displayAvatarURL({ size: 256 }) } : tekst,
      'sep',
      ui.cta(`**Chcesz kupić** kaskę u <@${userId}>? **Otwórz** ticket na ${ids.channelMention(i.guildId, 'tickets', '#stwórz-ticketa')} i __napisz__, że to do niego!`),
    ],
    ephemeral: true,
    footer: 'Nasza Kadra',
  });
}

async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (akcja !== 'os') return null;
  const v = i.values[0];
  if (v === 'brak') await i.reply(ui.notice('**Kadra** pojawi się tu __już niedługo__!', 'info', 'Nasza Kadra'));
  else await i.reply(await kartaSprzedawcy(i, v));
  return registry.reset(i, 'kadra');
}

module.exports = { name: 'nasza kadra', prefix: 'kd', handle };
