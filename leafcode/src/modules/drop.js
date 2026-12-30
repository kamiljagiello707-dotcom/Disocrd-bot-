// 🍂 LeafCode︲WYLOSUJ ZNIŻKĘ (#wylosuj·rabat): raz na dobę losowanie – kod na tańsze zakupy albo pusto (szanse w config.drop.rewards).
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
  const osoby = (await DropRoll.distinct('userId', { guildId: guild.id })).length;
  return ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka({ ...TX, body: ui.fill(TX.body, { h: D.cooldownH }) }, 'kostka')],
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
    title: 'Wylosowany rabat',
    icon: 'procent',
    blocks: [ui.zaczepka({ body: zdanie, cta: 'Podaj kod w **formularzu zamówienia**.' }, 'konfetti', ui.row('Kod', ui.code(k.code), e('procent')), ui.row('Ważny do', ui.ts(k.expiresAt, 'f'), e('zegar')))],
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
  if (odKiedy > Date.now()) return i.reply(ODP(`Twoje konto Discord jest **zbyt nowe**. Losowanie będzie dostępne ${ui.ts(odKiedy / 1000)}.`, 'err'));
  if (losuja.has(klucz)) return i.reply(ODP('Losowanie jest **w toku**.', 'info'));
  losuja.add(klucz);
  try {
    await i.deferReply({ flags: ui.EPH });
    const odp = (p) => i.editReply(ui.forReply(p));
    const ost = await DropRoll.findOne({ guildId: i.guildId, userId: i.user.id }).sort({ createdAt: -1 }).lean();
    const znowu = ost ? ost.createdAt.getTime() + D.cooldownH * H : 0;
    if (znowu > Date.now()) {
      // losowanie już było: przypominamy kod, który jeszcze czeka
      const zdanie = `Dzisiejsze losowanie zostało **wykorzystane**. Następne ${ui.ts(znowu / 1000)}.`;
      const [kod] = await kody.moje(i.guildId, i.user.id);
      return await odp(kod ? karta(i.guildId, zdanie, kod) : ODP(zdanie, 'info'));
    }
    const w = wylosuj();
    const kod = w.pct ? await kody.osobisty(i.guildId, i.user.id, w.pct, D.codeValidH) : null;
    await DropRoll.create({ guildId: i.guildId, userId: i.user.id, rewardId: w.id, pct: w.pct, code: kod?.code });
    registry.refreshSoon(i.guild, 'drop', 2000); // licznik pod przyciskiem
    if (!kod) return await odp(ODP(`Tym razem **bez rabatu**. Następne losowanie ${ui.ts((Date.now() + D.cooldownH * H) / 1000)}.`, 'info'));
    await odp(karta(i.guildId, `Twój rabat na kolejne zamówienie: **-${w.pct}%**`, kod));
    return await log(i.guild, 'serwer', 'Wylosowany rabat', [ui.row('Osoba', kto(i.user), e('osoba')), ui.row('Rabat', ui.code(`-${w.pct}%`), e('procent')), ui.row('Kod', ui.code(kod.code), e('hashtag'))], { user: i.user });
  } finally {
    losuja.delete(klucz);
  }
}

module.exports = { name: 'wylosuj rabat', prefix: 'dr', handle: (i) => (i.customId === 'dr:los' ? losuj(i) : null) };
