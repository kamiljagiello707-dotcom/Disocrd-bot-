// 🌴 BeachShop︲WYLOSUJ ZNIŻKĘ (#wylosuj·zniżkę): raz na dobę losowanie – kod na tańsze zakupy albo pusto (szanse w config.drop.rewards).
// Kod działa raz i tylko na koncie, które go trafiło. Pod przyciskiem stoi żywy licznik losujących.
const { randomInt } = require('crypto');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const kody = require('../services/kody.js');
const { DropRoll } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const D = config.drop;
const H = 60 * 60 * 1000;
const TX = config.texts.drop;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);

registry.register('drop', async (guild) => {
  const [lista, ost] = await Promise.all([DropRoll.distinct('userId', { guildId: guild.id }), DropRoll.findOne({ guildId: guild.id, pct: { $gt: 0 } }).sort({ createdAt: -1 }).lean()]);
  const osoby = lista.length;
  const znizki = [...new Set(D.rewards.map((r) => r.pct))].filter(Boolean).sort((a, b) => a - b);
  return ui.panel({
    title: TX.title,
    blocks: ui.uklad({ ...TX, body: ui.fill(TX.body, { h: D.cooldownH }) }, 'kostka', {
      tytul: TX.info, znak: 'procent', wiersze: [
        ui.row('Zniżki', znizki.map((n) => ui.code(`-${n}%`)).join(' '), e('metka')),
        ui.row('Kod Działa', ui.code(`${D.codeValidH}h`), e('zegar')),
        ost ? ui.row('Ostatnia Wygrana', `${ui.code(`-${ost.pct}%`)} ${ui.ts(ost.createdAt)}`, e('konfetti')) : null,
      ],
    }),
    rows: ui.stack(ui.button('dr:los', TX.button, e('kostka')), osoby ? ui.button('dr:ile', ui.fill(TX.count, { n: ui.odm(osoby, 'osoba', 'osoby', 'osób') }), e('osoba'), 'gray', true) : null),
    banner: 'drop',
    footer: TX.title,
  });
});

// szanse w procentach z dokładnością do 0.01; suma nie musi być równa 100
function wylosuj() {
  const waga = (r) => Math.round(r.chance * 100);
  let n = randomInt(D.rewards.reduce((s, r) => s + waga(r), 0));
  return D.rewards.find((r) => (n -= waga(r)) < 0);
}
// kod, termin i przycisk do produktów
function karta(guildId, zdanie, k) {
  const url = ids.channelUrl(guildId, 'products');
  return ui.panel({
    title: 'Wylosowana Zniżka',
    blocks: [ui.zaczepka({ body: zdanie, cta: '**Wpisz** kod przy najbliższym __zakupie__!' }, 'konfetti', ui.row('Kod', ui.code(k.code), e('procent')), ui.row('Ważny Do', ui.ts(k.expiresAt, 'f'), e('zegar')))],
    rows: url ? [ui.buttons(ui.linkButton(url, config.texts.products.title, e('koszyk')))] : [],
    ephemeral: true,
    footer: TX.title,
  });
}

const losuja = new Set(); // dwa kliknięcia naraz = jedno losowanie
async function losuj(i) {
  const klucz = `${i.guildId}:${i.user.id}`;
  if (ids.maRole(i.member, ['blacklisted', 'scammer'])) return i.reply(ODP(config.texts.errors.blacklisted, 'err'));
  const odKiedy = i.user.createdTimestamp + D.minAccountDays * 24 * H;
  if (odKiedy > Date.now()) return i.reply(ODP(`**Twoje konto** jest jeszcze za __nowe__. Wpadnij ${ui.ts(odKiedy / 1000)}!`, 'err'));
  if (losuja.has(klucz)) return i.reply(ODP('**Spokojnie**, już __losujemy__!', 'info'));
  losuja.add(klucz);
  try {
    await i.deferReply({ flags: ui.EPH });
    const odp = (p) => i.editReply(ui.forReply(p));
    const ost = await DropRoll.findOne({ guildId: i.guildId, userId: i.user.id }).sort({ createdAt: -1 }).lean();
    const znowu = ost ? ost.createdAt.getTime() + D.cooldownH * H : 0;
    if (znowu > Date.now()) {
      // losowanie już było: przypominamy kod, który jeszcze czeka
      const zdanie = `**Dzisiaj** już było __losowanie__. Następne ${ui.ts(znowu / 1000)}!`;
      const [kod] = await kody.moje(i.guildId, i.user.id);
      return await odp(kod ? karta(i.guildId, zdanie, kod) : ODP(zdanie, 'info'));
    }
    const w = wylosuj();
    const kod = w.pct ? await kody.osobisty(i.guildId, i.user.id, w.pct, D.codeValidH) : null;
    await DropRoll.create({ guildId: i.guildId, userId: i.user.id, rewardId: w.id, pct: w.pct, code: kod?.code });
    registry.refreshSoon(i.guild, 'drop', 2000); // licznik pod przyciskiem
    if (!kod) return await odp(ODP(`**Tym razem** __pusto__. Następne losowanie ${ui.ts((Date.now() + D.cooldownH * H) / 1000)}!`, 'info'));
    await odp(karta(i.guildId, `**Mamy to!** Trafia do Ciebie **zniżka** __-${w.pct}%__!`, kod));
    return await log(i.guild, 'serwer', 'Wylosowana Zniżka', [ui.row('Osoba', kto(i.user), e('osoba')), ui.row('Zniżka', ui.code(`-${w.pct}%`), e('procent')), ui.row('Kod', ui.code(kod.code), e('hashtag'))], { user: i.user });
  } finally {
    losuja.delete(klucz);
  }
}

module.exports = { name: 'wylosuj zniżkę', prefix: 'dr', handle: (i) => (i.customId === 'dr:los' ? losuj(i) : null) };
