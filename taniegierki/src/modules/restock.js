// 🎮 TanieGierki︲RESTOCK + NOWE GIERKI: administracja wpisuje gierkę i ilość → stan w cenniku rośnie, a na #restock leci
// ogłoszenie z pingiem „Restock” i przyciskiem „Kliknij, aby zakupić!”. Nowa gierka w cenniku = ogłoszenie z pingiem „Nowe Gierki”.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { Product } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const ODP = (tresc, typ = 'ok') => ui.notice(tresc, typ, 'Restock');

async function ogloszenie(guild, p, { nowa = false, ile = null, notka = '' } = {}) {
  const id = ids.channelId(guild.id, 'restock');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) return null;
  const rola = ids.roleId(guild.id, nowa ? 'pingNew' : 'pingRestock');
  const c = await require('./promos.js').cena(guild.id, p);
  const shop = require('./shop.js');
  return ch
    .send(
      ui.panel({
        title: nowa ? 'Nowa Gierka' : 'Restock',
        blocks: [
          nowa
            ? ui.quote(`**Nowość w ofercie!** ${ui.code(p.name)} jest już __u nas__ - **zgarnij ją** taniej niż na Steamie!`, e('gift'))
            : ui.quote(`**Restock wjechał!** ${ui.code(p.name)} znowu __dostępne__ - kto pierwszy, **ten lepszy**!`, e('package')),
          notka ? ui.quote(notka, e('info')) : null,
          'sep',
          [shop.karta(p, c), ile ? `> ${ui.S(e('plus'))}Dorzuciliśmy: **+${ile} szt.**` : null].filter(Boolean).join('\n'),
          'sep',
          ui.cta('**Kliknij** przycisk __**poniżej**__ - gierka **wpisze się sama** do ticketa!'),
        ].filter(Boolean),
        rows: ui.stack(ui.button(`pr:kup:${p.key}`, 'Klιknιj, aby zakυpιć!', e('cart'))),
        banner: 'restock',
        footer: nowa ? 'Nowe Gierki' : 'Restock',
        top: rola ? `<@&${rola}>` : undefined,
        mentions: rola ? { roles: [rola] } : { parse: [] },
      }),
    )
    .catch((err) => console.error('⚠️ Restock:', err.message));
}

const modalRestock = () =>
  ui.modal('rs:dodajM', 'Restock', [
    { id: 'nazwa', label: 'Gierka', placeholder: 'np. Euro Truck Simulator 2', max: 90 },
    { id: 'ilosc', label: 'Ile Sztuk Dorzucasz (Puste = Bez Limitu)', placeholder: 'np. 10', required: false, max: 5 },
    { id: 'notka', label: 'Dopisek (Opcjonalnie)', placeholder: 'np. Konta z DLC Going East!', required: false, max: 150 },
    { id: 'ping', label: 'Ogłosić Z Pingiem?', type: 'select', options: [{ label: 'Tak, Ogłoś Na #restock', value: 'tak', emoji: e('bell'), default: true }, { label: 'Nie, Tylko Zmień Stan', value: 'nie', emoji: e('no') }] },
  ]);

async function widok(guild) {
  const brak = await Product.find({ guildId: guild.id, active: true, stock: 0 }).limit(10).lean();
  const malo = await Product.find({ guildId: guild.id, active: true, stock: { $gt: 0, $lte: 3 } }).limit(10).lean();
  return ui.panel({
    title: 'Restock',
    blocks: [
      ui.quote('**Dorzuć** gierki na stan - bot **sam ogłosi** restock z __pingiem__!', e('package')),
      'sep',
      [ui.row('Wyprzedane', brak.length ? brak.map((p) => ui.code(p.name)).join(' . ') : ui.code('Brak')), ui.row('Kończy Się', malo.length ? malo.map((p) => ui.code(`${p.name} (${p.stock})`)).join(' . ') : ui.code('Brak'))].join('\n'),
    ],
    rows: ui.stack(ui.button('rs:dodaj', 'Dodaj Restock', e('plus'))),
    ephemeral: true,
    footer: 'Restock',
  });
}

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'widok') return i.reply(await widok(i.guild));
  if (akcja === 'dodaj') return i.showModal(modalRestock());
  if (akcja === 'dodajM') {
    const fraza = ui.wartosc(i, 'nazwa');
    const re = new RegExp(fraza.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const lista = await Product.find({ guildId: i.guildId, name: re }).limit(6);
    const gra = lista.find((p) => p.name.toLowerCase() === fraza.toLowerCase()) || (lista.length === 1 ? lista[0] : null);
    if (!gra) return i.reply(ODP(lista.length ? `Pasuje kilka gierek: ${lista.map((g) => ui.code(g.name)).join(' ')} - wpisz **dokładniej**.` : 'Nie ma **takiej gierki** w cenniku - dodaj ją w __Panel Admina → Cennik__.', 'err'));
    const txt = ui.wartosc(i, 'ilosc');
    const ile = txt === '' ? null : parseInt(txt, 10);
    if (txt !== '' && (!ile || ile < 1 || ile > 9999)) return i.reply(ODP('Ups! **Ilość** wpisz jako liczbę __1-9999__ (albo zostaw puste).', 'err'));
    gra.stock = ile === null ? null : (gra.stock || 0) + ile;
    gra.active = true;
    await gra.save();
    registry.refreshSoon(i.guild, 'products', 1000);
    await i.deferReply({ flags: ui.EPH });
    const msg = ui.wartosc(i, 'ping') !== 'nie' ? await ogloszenie(i.guild, gra.toObject(), { ile, notka: ui.wartosc(i, 'notka') }) : null;
    await log(i.guild, 'ogolne', 'Restock', [ui.row('Gierka', ui.code(gra.name)), ui.row('Dorzucono', ui.code(ile ? `+${ile} szt.` : 'bez limitu')), ui.row('Stan', ui.code(gra.stock ?? 'bez limitu')), ui.row('Kto', `<@${i.user.id}>`)], { user: i.user });
    return i.editReply(ui.forEdit(ODP(`**${gra.name}** - stan ${ui.code(gra.stock ?? 'bez limitu')}.${msg ? ` Ogłoszenie wisi na ${ids.channelMention(i.guildId, 'restock')}!` : ''}`)));
  }
  return null;
}

module.exports = { name: 'restock', prefix: 'rs', handle, ogloszenie, widok };
