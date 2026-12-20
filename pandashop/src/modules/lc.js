// 🐼 PandaShop︲LEGIT CHECKI: kanał z wzorem (panel zawsze na dole), sprawdzanie +rep, ✅ pod dobrym LC, PV dla sprzedawcy,
// zły wzór = podpowiedź, która sama znika. Po +rep klienta jego zrealizowany ticket zamyka się sam.
// AUTO LC: klient nie wystawił +rep w X h po realizacji → bot wystawia LC sam i zamyka ticket.
// DZIENNE LC: panel „Dzisiaj” na żywo + codzienny raport za poprzedni dzień + „NOWY REKORD!”.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const liczniki = require('../services/liczniki.js');
const { LegitCheck, Counter, Guild, Ticket } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const L = config.lc;

// +rep @sprzedawca 600k$ Anarchia Lifesteal [50.00 PLN] [BLIK]   (sprzedawca jako wzmianka albo „@nazwa”, nawiasy i „PLN/zł” opcjonalne)
const WZOR = /^\+rep\s+(?:<@!?(\d{17,20})>|@([a-z0-9_.]{2,32}))\s+(.+?)\s+\[?\s*(\d{1,6}(?:[.,]\d{1,2})?)\s*(?:pln|zł|zl)?\s*\]?\s+\[?\s*([^\]\n]{2,40}?)\s*\]?\s*$/i;
const parsuj = (txt) => {
  const m = WZOR.exec(String(txt || '').trim());
  if (!m) return null;
  const product = m[3].replace(/^\[|\]$/g, '').trim();
  if (!product) return null;
  return { sellerId: m[1] || null, sellerName: m[2] ? m[2].toLowerCase() : null, qty: 1, product: product.slice(0, 200), amountGr: ui.grosze(m[4]), method: m[5].trim() };
};
// „@nazwa” → członek serwera (najpierw pamięć, potem wyszukanie po nazwie)
async function znajdzSprzedawce(guild, d) {
  if (d.sellerId) return guild.members.fetch(d.sellerId).catch(() => null);
  const pasuje = (m) => m.user.username.toLowerCase() === d.sellerName;
  const zPamieci = guild.members.cache.find(pasuje);
  if (zPamieci) return zPamieci;
  const lista = await guild.members.fetch({ query: d.sellerName, limit: 10 }).catch(() => null);
  return lista?.find(pasuje) || null;
}
// gotowy wzór dla klienta po realizacji
const wzorDla = (sprzedawca, t) => `+rep @${sprzedawca} ${t.product || 'Kasa'} [${(Number(t.priceGr || 0) / 100).toFixed(2)} PLN] [${require('./tickets.js').metoda(t.method)?.name || t.method || 'BLIK'}]`;

// ───────────── PANEL NA KANALE LC ─────────────
// 1:1 jak w BearShop: „Wzór:” i „Przykład:” w cytacie, pod nimi pogrubiona pigułka (zawija się na telefonie)
async function panelLc() {
  return ui.panel({
    title: L.title || config.texts.lc.title,
    blocks: [[`> ${ui.S(e('pencil'))}**Wzór:**`, `**${ui.code(L.pattern)}**`, '', `> ${ui.S(e('info'))}**Przykład:**`, `**${ui.code(L.example)}**`].join('\n')],
    banner: 'lc',
    footer: 'Legit Check',
  });
}
registry.register('lcInfo', panelLc);

// ───────────── DZIENNE LC – panel na żywo ─────────────
async function statyDnia(guildId, day) {
  const [r] = await LegitCheck.aggregate([{ $match: { guildId, day } }, { $group: { _id: null, n: { $sum: 1 }, kasa: { $sum: '$amountGr' }, auto: { $sum: { $cond: ['$auto', 1, 0] } } } }]);
  const top = await LegitCheck.aggregate([{ $match: { guildId, day, sellerId: { $ne: null } } }, { $group: { _id: '$sellerId', n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 1 }]);
  return { n: r?.n || 0, kasa: r?.kasa || 0, auto: r?.auto || 0, top: top[0] || null };
}
// układ 1:1 jak „DZIENNE LC” w BearShop: dzień → rekordy → podziękowanie z marką w pigułce
const lcTxt = (n) => ui.odm(n, 'Lεgιt Chεck', 'Lεgιt Chεcki', 'Lεgιt Chεcków');
const dataPL = (d) => (d ? d.split('-').reverse().join('.') : '—');
async function widokDnia(guild, day) {
  const s = await statyDnia(guild.id, day);
  const g = await Guild.findOne({ guildId: guild.id }, { records: 1 }).lean();
  const rLc = g?.records?.lc || {};
  const rKasa = g?.records?.kasa || {};
  return ui.panel({
    title: 'Dzienne LC',
    blocks: [
      [ui.li(`**LCki** __są__ z dnia: ${ui.code(dataPL(day))}`), ui.li(`__**Zdobyliśmy**__ dzisiaj: ${ui.code(lcTxt(s.n))}`), ui.li(`__**Wydaliście**__ u nas **dzisiaj**: ${ui.code(ui.zl(s.kasa))}`)].join('\n'),
      'sep',
      [
        ui.li(`__**Aktualny**__ **rekord** LC to: ${ui.code(lcTxt(rLc.count || 0))} *(z ${rLc.day ? dataPL(rLc.day) : '—'})*`),
        ui.li(`Oraz **rekord** wydanej **kaski** to: ${ui.code(ui.zl(rKasa.amount || 0))} *(z ${rKasa.day ? dataPL(rKasa.day) : '—'})*`),
      ].join('\n'),
      'sep',
      `${ui.S(e('ok'))}**Dziękujemy** że jesteście **__z nami__**! To __dzięki wam__ ${ui.code(`${config.brandEmoji}${ui.sep()}${config.brandHeader}™`)} osiąga **takie** __wyniki__!`,
    ],
    banner: 'dzienne',
    footer: 'Dzienne LC',
  });
}
const panelDzienne = (guild) => widokDnia(guild, ui.dzien());
registry.register('daily', panelDzienne);

// po każdym LC: liczniki, panele, rekord
async function poLc(guild) {
  await liczniki.odswiez(guild, 'lc');
  await liczniki.odswiez(guild, 'daily');
  registry.refreshSoon(guild, 'daily');
  const dzien = ui.dzien();
  const { n, kasa } = await statyDnia(guild.id, dzien);
  const g = await Guild.findOne({ guildId: guild.id }, { records: 1 }).lean();
  const rek = g?.records?.lc || { count: 0, day: '' };
  if (kasa > (g?.records?.kasa?.amount || 0)) await Guild.updateOne({ guildId: guild.id }, { $set: { 'records.kasa': { amount: kasa, day: dzien } } });
  if (n <= rek.count) return;
  await Guild.updateOne({ guildId: guild.id }, { $set: { 'records.lc': { count: n, day: dzien } } });
  // ogłoszenie raz dziennie – przy pierwszym pobiciu rekordu (dalej rekord rośnie po cichu)
  if (rek.day === dzien || rek.count < 3) return;
  const id = ids.channelId(guild.id, 'daily');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (ch) await ch.send(ui.info([ui.quote(`**NOWY REKORD!** Dzisiaj wpadło już ${ui.code(`${n} LC`)} - poprzedni rekord to ${ui.code(`${rek.count} LC`)}. **Jesteście najlepsi**!`, e('rocket'))], { footer: 'Dzienne LC' })).catch(() => {});
  if (ch) sticky.poWiadomosci(ch, 'daily');
}

// zapis LC (ręczny albo auto)
async function zapisz(guild, dane) {
  const number = await Counter.nastepny(`${guild.id}:lc`);
  const lc = await LegitCheck.create({ guildId: guild.id, number, day: ui.dzien(), ...dane });
  await poLc(guild);
  return lc;
}

// zamknij zrealizowany ticket klienta po LC
async function zamknijTicketPoLc(guild, userId, numer) {
  const t = await Ticket.findOne({ guildId: guild.id, userId, status: 'open', realizedAt: { $ne: null }, lcDone: false }).sort({ realizedAt: 1 });
  if (!t) return null;
  t.lcDone = true;
  await t.save();
  const tickets = require('./tickets.js');
  await tickets.zaplanujZamkniecie(guild, t, { reason: `Legit Check #${numer} wystawiony`, delaySec: 15 });
  return t;
}

// ───────────── WIADOMOŚCI NA KANALE LC ─────────────
async function messageCreate(msg) {
  if (!msg.guild || msg.author.bot) return;
  if (msg.channelId !== ids.channelId(msg.guild.id, 'lc')) return;
  sticky.poWiadomosci(msg.channel, 'lcInfo');
  if (ids.isAdmin(msg.member) && !/^\+rep/i.test(msg.content)) return; // administracja może pisać normalnie
  const d = parsuj(msg.content);
  const sprzedawca = d && (await znajdzSprzedawce(msg.guild, d));
  if (d && sprzedawca) d.sellerId = sprzedawca.id;
  const blad = !d ? 'wzor' : sprzedawca && sprzedawca.id === msg.author.id ? 'siebie' : !sprzedawca || !ids.isStaff(sprzedawca) ? 'sprzedawca' : !d.amountGr ? 'kwota' : null;
  if (blad) {
    const powod = { wzor: config.texts.lc.bad, siebie: 'Nie możesz wystawić **LC samemu sobie**!', sprzedawca: 'Oznacz **sprzedawcę**, u którego __kupiłeś__ (osobę z zespołu)!', kwota: 'Podaj **kwotę** zakupu, np. __[50.00 PLN]__!' }[blad];
    const odp = await msg.reply(ui.info([ui.quote(powod, e('no')), '', ui.row('Wzór', ui.code(L.pattern)), ui.row('Przykład', ui.code(L.example)), ui.cta(`Ta wiadomość zniknie ${ui.ts(ui.now() + L.errorDeleteSec)}.`)], { color: ui.KOLORY.err, footer: 'Legit Check', mentions: { repliedUser: true } })).catch(() => null);
    setTimeout(() => {
      msg.delete().catch(() => {});
      odp?.delete().catch(() => {});
    }, L.errorDeleteSec * 1000).unref?.();
    return;
  }
  const lc = await zapisz(msg.guild, { userId: msg.author.id, sellerId: d.sellerId, qty: d.qty, product: d.product, amountGr: d.amountGr, method: d.method, messageId: msg.id });
  await msg.react(config.legit.yes).catch(() => {});
  const t = await zamknijTicketPoLc(msg.guild, msg.author.id, lc.number);
  await log(msg.guild, 'lc', `Legit Check #${lc.number}`, [ui.row('Klient', kto(msg.author)), ui.row('Sprzedawca', `<@${d.sellerId}>`), ui.row('Zakup', ui.code(d.product)), ui.row('Kwota', ui.code(ui.zl(d.amountGr))), ui.row('Metoda', ui.code(d.method)), ui.row('Wiadomość', msg.url), t ? ui.row('Ticket', ui.code(`${t.code} - zamyka się`)) : null], { user: msg.author });
  await powiadomSprzedawce(msg.guild, sprzedawca, lc, msg);
}

// POWIADOMIENIE dla sprzedawcy: „Nowy Legit Check!” na PV (z linkiem do wiadomości)
async function powiadomSprzedawce(guild, member, lc, msg) {
  if (L.notifySeller === false || !member) return;
  const ile = await LegitCheck.countDocuments({ guildId: guild.id, sellerId: member.id });
  await member
    .send(
      ui.panel({
        title: 'Nowy Legit Check',
        small: true,
        blocks: [
          ui.quote(`**Wpadł nowy** __Legit Check__ od <@${lc.userId}>! **Dobra robota**!`, e('legit')),
          [ui.row('Numer', ui.code(`#${lc.number}`)), ui.row('Zakup', ui.code(lc.product)), ui.row('Kwota', ui.code(ui.zl(lc.amountGr))), ui.row('Twoje Legitki', ui.code(ile)), msg ? ui.row('Wiadomość', msg.url) : null].filter(Boolean).join('\n'),
        ],
        footer: 'Legit Check',
      }),
    )
    .catch(() => {});
}

// usunięty LC → znika z bazy (liczniki wracają)
async function messageDelete(msg) {
  if (!msg.guild || msg.channelId !== ids.channelId(msg.guild.id, 'lc')) return;
  const lc = await LegitCheck.findOneAndDelete({ guildId: msg.guild.id, messageId: msg.id, auto: false });
  if (!lc) return;
  await liczniki.odswiez(msg.guild, 'lc');
  await liczniki.odswiez(msg.guild, 'daily');
  registry.refreshSoon(msg.guild, 'daily');
  await log(msg.guild, 'lc', `Usunięty LC #${lc.number}`, [ui.row('Klient', `<@${lc.userId}>`), ui.row('Zakup', ui.code(lc.product)), ui.row('Kwota', ui.code(ui.zl(lc.amountGr)))]);
}

// ───────────── AUTO LC ─────────────
async function autoLc(guild, t) {
  const r = await Ticket.updateOne({ _id: t._id, lcDone: false }, { lcDone: true });
  if (!r.modifiedCount) return null;
  const lc = await zapisz(guild, { userId: t.userId, sellerId: t.realizedBy, qty: 1, product: t.product || 'Kasa', amountGr: t.priceGr, method: require('./tickets.js').metoda(t.method)?.name || t.method, auto: true, ticketCode: t.code });
  const id = ids.channelId(guild.id, 'lc');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (ch) {
    const user = await guild.client.users.fetch(t.userId).catch(() => null);
    const msg = await ch
      .send(
        ui.panel({
          title: `Auto Legit Check #${lc.number}`,
          small: true,
          blocks: [
            {
              text: [
                ui.quote(`**Klient nie wystawił** LC w ciągu ${ui.code(`${config.tickets.autoLcH} h`)} - wystawiamy go __automatycznie__!`, e('bot')),
                '',
                ui.row('Klient', `<@${t.userId}>`),
                ui.row('Sprzedawca', t.realizedBy ? `<@${t.realizedBy}>` : ui.code('—')),
                ui.row('Zakup', ui.code(lc.product)),
                ui.row('Kwota', ui.code(ui.zl(lc.amountGr))),
                ui.row('Metoda', ui.code(lc.method || '—')),
              ].join('\n'),
              thumbnail: user?.displayAvatarURL({ size: 256 }),
            },
          ],
          footer: 'Auto LC',
        }),
      )
      .catch(() => null);
    if (msg) await LegitCheck.updateOne({ _id: lc._id }, { messageId: msg.id });
    sticky.poWiadomosci(ch, 'lcInfo');
  }
  await log(guild, 'lc', `Auto LC #${lc.number}`, [ui.row('Klient', `<@${t.userId}>`), ui.row('Zakup', ui.code(lc.product)), ui.row('Kwota', ui.code(ui.zl(lc.amountGr))), ui.row('Ticket', ui.code(t.code))]);
  await require('./tickets.js').zaplanujZamkniecie(guild, t, { reason: `Auto LC #${lc.number}`, delaySec: 30 });
  if (t.realizedBy) await powiadomSprzedawce(guild, await guild.members.fetch(t.realizedBy).catch(() => null), lc, null);
  return lc;
}

// ───────────── RAPORT DZIENNY (po północy, za wczoraj) ─────────────
const godzinaPL = () => {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: config.timezone, hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
  return Number(p.find((x) => x.type === 'hour').value) * 60 + Number(p.find((x) => x.type === 'minute').value);
};
async function tick(guild) {
  const dzis = ui.dzien();
  const g = await Guild.findOne({ guildId: guild.id }, { dailySent: 1, records: 1 }).lean();
  if (!g || g.dailySent === dzis || godzinaPL() < config.daily.hour * 60 + config.daily.minute) return;
  // dzień raportu (wczoraj w strefie sklepu)
  const wczoraj = ui.dzien(new Date(Date.now() - 24 * 60 * 60 * 1000));
  await Guild.updateOne({ guildId: guild.id }, { dailySent: dzis });
  if (!g.dailySent) return; // pierwszy start – bez raportu za dzień, którego bot nie widział
  const s = await statyDnia(guild.id, wczoraj);
  const id = ids.channelId(guild.id, 'daily');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (ch) {
    // podsumowanie wczoraj w tym samym układzie co panel (jak codzienna wiadomość o 00:05 w BearShop)
    await ch.send(await widokDnia(guild, wczoraj));
    sticky.poWiadomosci(ch, 'daily');
  }
  await log(guild, 'lc', 'Raport Dzienny', [ui.row('Dzień', ui.code(wczoraj)), ui.row('LC', ui.code(s.n)), ui.row('Obrót z LC', ui.code(ui.zl(s.kasa)))]);
  await liczniki.odswiez(guild, 'daily');
  registry.refreshSoon(guild, 'daily');
}

module.exports = { name: 'lc', tick, events: { messageCreate, messageDelete }, parsuj, wzorDla, autoLc, zapisz, statyDnia };
