// 🍂 LeafCode︲POWIADOM O TERMINIE: przycisk przy usłudze bez wolnych terminów (drugi klik = rezygnacja). Gdy zwolni się miejsce, bot pisze na PV
// z linkiem do ogłoszenia na #wolne-terminy – jedna wiadomość na ogłoszenie. Lista siedzi w bazie (Waiter), więc restart niczego nie gubi.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const katalog = require('../services/katalog.js');
const { Waiter } = require('../db/models');

const { e } = ui;
const TX = config.texts.notify;
const MAX = config.restock.maxWaiting;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj, TX.title);

async function handle(i) {
  const key = i.customId.split(':')[1];
  if (ids.maRole(i.member, ['blacklisted', 'scammer'])) return i.reply(ODP(config.texts.errors.blacklisted, 'err'));
  const p = await katalog.produkt(i.guildId, key);
  if (!p) return i.reply(ODP(config.texts.products.gone, 'err'));
  const moj = { guildId: i.guildId, userId: i.user.id };
  const nazwa = ui.doslownie(ui.clean(p.name));
  if ((await Waiter.deleteOne({ ...moj, itemKey: key })).deletedCount) return i.reply(ODP(ui.fill(TX.off, { name: nazwa }), 'info'));
  if (katalog.wolne(p, await katalog.zajete(i.guildId))) return i.reply(ui.panel({ title: TX.title, blocks: [ui.quote(ui.fill(TX.already, { name: nazwa }), e('tak'))], rows: [ui.buttons(ui.button(`np:kup:${key}`, config.texts.products.buy, e('koszyk')))], ephemeral: true })); // zwolniło się w międzyczasie
  if ((await Waiter.countDocuments(moj)) >= MAX) return i.reply(ODP(ui.fill(TX.max, { n: ui.code(MAX) }), 'err'));
  await Waiter.updateOne({ ...moj, itemKey: key }, {}, { upsert: true }).catch((err) => (err.code === 11000 ? null : Promise.reject(err))); // dwa kliknięcia naraz
  return i.reply(ODP(ui.fill(TX.on, { name: nazwa })));
}

// wolny termin → PV do każdej osoby z listy (wpis znika przed wysłaniem, więc nikt nie dostanie dwóch); url = ogłoszenie na #wolne-terminy
async function rozeslij(guild, p, url) {
  let n = 0;
  for (;;) {
    const w = await Waiter.findOneAndDelete({ guildId: guild.id, itemKey: p.key }).lean();
    if (!w) return n;
    const user = await guild.client.users.fetch(w.userId).catch(() => null);
    const ok = await user
      ?.send(ui.panel({ title: TX.dmTitle, blocks: [ui.zaczepka({ body: ui.fill(TX.dm, { name: ui.doslownie(ui.clean(p.name)) }), cta: TX.dmCta }, 'restock')], rows: [ui.buttons(ui.linkButton(url, TX.dmButton, e('koszyk')))], footer: config.texts.restock.title }))
      .then(() => true, () => false);
    if (ok) n += 1;
  }
}

module.exports = { name: 'powiadom o terminie', prefix: 'pw', handle, rozeslij };
