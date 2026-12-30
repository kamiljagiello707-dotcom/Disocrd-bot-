// 🐒 JungleExchange︲OPINIE: panel „Wystaw Opinię” zawsze na dole kanału → wybór exchangera (gdy było ich kilku) → okienko (treść, co poprawić, 3 oceny)
// → karta z awatarem, reakcje bota i licznik w nazwie kanału. Tylko po prawdziwej wymianie, 1 opinia na X h.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const liczniki = require('../services/liczniki.js');
const sellers = require('../services/sellers.js');
const { zakonczone } = require('./client.js');
const { Review, Counter, Ticket } = require('../db/models');
const kody = require('../services/kody.js');
const ustawienia = require('../services/ustawienia.js');
const { log, kto } = require('../logs.js');

const { e } = ui;
const R = config.reviews;
const STOPKA = 'Opinie Klientów';
const OCENY = [
  { id: 'quality', label: 'Kontakt', ikona: 'czat' },
  { id: 'time', label: 'Czas Wymiany', ikona: 'zegar' },
  { id: 'process', label: 'Przebieg Wymiany', ikona: 'wymiana' },
];
const TX = config.texts.reviews;
const GWIAZDKI = [5, 4, 3, 2, 1].map((n) => ({ label: `${'⭐'.repeat(n)} ${n}/5`, value: n }));
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);

registry.register('reviews', async (guild) => {
  const tx = config.texts.reviews;
  const { pct } = ustawienia.wez(guild.id, 'nagroda');
  return ui.panel({ title: tx.title, blocks: [ui.zaczepka(tx, 'opinie', pct ? ui.linia(e('procent'), ui.fill(tx.rewardInfo, { pct: ui.code(`-${pct}%`) })) : null)], rows: [ui.buttons(ui.button('rv:new', tx.button, e('olowek')))], footer: STOPKA });
});

const oceny = (ratings) => OCENY.map((o) => ui.row(o.label, ui.code(ui.stars(ratings[o.id])), e(o.ikona)));
const karta = (r, user) =>
  ui.panel({
    title: 'Opinia',
    blocks: [
      {
        text: [ui.row('Twórca Opinii', `<@${r.userId}>`, e('osoba')), ui.row('Exchanger', `<@${r.sellerId}>`, e('kadra')), ui.row('Treść', ui.gruby(r.text), e('olowek')), r.improve ? ui.row('Co możemy poprawić', ui.gruby(r.improve), e('info')) : null].filter(Boolean).join('\n'),
        thumbnail: user.displayAvatarURL({ size: 256 }),
      },
      'sep',
      oceny(r.ratings).join('\n'), // pod spodem, na całą szerokość – gwiazdki nie łamią się na telefonie
    ],
    banner: 'reviews',
    footer: STOPKA,
  });

// kto robił wymiany tej osobie (od ostatniej)
async function exchangerzy(guildId, userId) {
  const lista = await Ticket.find(zakonczone(guildId, { userId }), { realizedBy: 1 }).sort({ realizedAt: -1 }).lean();
  return [...new Set(lista.map((t) => t.realizedBy).filter(Boolean))].slice(0, 25);
}

// dlaczego ta osoba nie wystawi teraz opinii (null = może) – sprawdzane przy otwarciu okienka i jeszcze raz przy wysłaniu
async function odmowa(i, lista) {
  if (!lista.length) return TX.none;
  const ost = await Review.findOne({ guildId: i.guildId, userId: i.user.id }).sort({ createdAt: -1 }).lean();
  const od = ost ? ost.createdAt.getTime() + R.cooldownH * 60 * 60 * 1000 : 0;
  return od > Date.now() ? ui.fill(config.texts.errors.cooldown, { when: ui.ts(od / 1000) }) : null;
}

const okienko = (sellerId) =>
  ui.modal(`rv:form:${sellerId}`, TX.title, [
    { id: 'text', label: 'Twoja Opinia', style: 'paragraph', placeholder: 'np. kaska na BLIKU po 5 minutach, wszystko się zgadza', min: 5, max: 500 },
    { id: 'improve', label: 'Co Możemy Poprawić? (Opcjonalnie)', placeholder: 'np. więcej walut do wyboru', required: false, max: 200 },
    ...OCENY.map((o) => ({ id: o.id, label: o.label, type: 'select', placeholder: 'Wybierz ocenę...', options: GWIAZDKI })),
  ]);
async function wybor(guild, lista) {
  const opcje = await Promise.all(lista.map(async (id) => {
    const m = await guild.members.fetch(id).catch(() => null);
    const nazwa = m ? sellers.czysty(m.displayName) : (await guild.client.users.fetch(id).catch(() => null))?.username || id;
    return { label: ui.tnij(nazwa, 80), value: id, emoji: e('osoba') };
  }));
  return ui.panel({ title: TX.title, blocks: [ui.quote(TX.pick, e('pytajnik'))], rows: [ui.select('rv:kto', TX.placeholder, opcje)], ephemeral: true, footer: STOPKA });
}

// ───────────── ZNIŻKA ZA OPINIĘ (Panel Ownera) ─────────────
const MAX = { pct: 50, days: 60 };
const okienkoNagrody = (guildId) => {
  const { pct, days } = ustawienia.wez(guildId, 'nagroda');
  return ui.modal('rv:nagroda', TX.rewardTitle, [
    { id: 'pct', label: 'Zniżka (%)', description: 'Wpisz 0, żeby wyłączyć', placeholder: 'np. 5', value: String(pct), max: 3 },
    { id: 'days', label: 'Ile Dni Ważny Jest Kod?', placeholder: 'np. 7', value: String(days), max: 3 },
  ]);
};
async function zapiszNagrode(i) {
  if (!ids.isBoss(i.member)) return i.reply(ODP(config.texts.errors.noOwner, 'err'));
  const liczba = (id) => (/^\d+$/.test(ui.wartosc(i, id).replace('%', '').trim()) ? Number(ui.wartosc(i, id).replace('%', '')) : NaN);
  const [pct, days] = [liczba('pct'), liczba('days')];
  if (!(pct <= MAX.pct && days >= 1 && days <= MAX.days)) return i.reply(ODP(ui.fill(TX.rewardBad, { min: ui.code(0), max: ui.code(MAX.pct), dmin: ui.code(1), dmax: ui.code(MAX.days) }), 'err'));
  await i.deferReply({ flags: ui.EPH });
  await ustawienia.ustaw(i.guildId, 'nagroda', { pct, days });
  registry.refreshSoon(i.guild, 'reviews', 500);
  await log(i.guild, 'serwer', TX.rewardTitle, [ui.row('Zniżka', ui.code(pct ? `-${pct}%` : 'Wyłączona'), e('procent')), pct ? ui.row('Ważna', ui.code(ui.odm(days, 'dzień', 'dni', 'dni')), e('zegar')) : null], { user: i.user });
  return i.editReply(ui.forReply(ODP(pct ? ui.fill(TX.rewardOn, { pct: ui.code(`-${pct}%`), days: ui.code(ui.odm(days, 'dzień', 'dni', 'dni')) }) : TX.rewardOff)));
}
// jedna zniżka na jedną wymianę: liczy się tylko wymiana zrobiona po ostatniej nagrodzonej opinii
async function nagroda(guildId, r) {
  const { pct, days } = ustawienia.wez(guildId, 'nagroda');
  if (!pct) return null;
  const ost = await Review.findOne({ guildId, userId: r.userId, rewarded: true }, { createdAt: 1 }).sort({ createdAt: -1 }).lean();
  if (!(await Ticket.exists(zakonczone(guildId, { userId: r.userId, ...(ost ? { realizedAt: { $gt: ost.createdAt } } : {}) })))) return null;
  await Review.updateOne({ _id: r._id }, { rewarded: true });
  return kody.osobisty(guildId, r.userId, pct, days * 24);
}
function kartaNagrody(guildId, k) {
  const url = ids.channelUrl(guildId, 'tickets');
  return ui.panel({
    title: TX.rewardTitle,
    blocks: [ui.zaczepka({ body: ui.fill(TX.reward, { pct: k.pct }), cta: '**Wpisz** kod przy najbliższej __wymianie__!' }, 'konfetti', ui.row('Prowizja Niższa O', ui.code(`${k.pct}%`), e('procent')), ui.row('Kod', ui.code(k.code), e('klucz')), ui.row('Ważny Do', ui.ts(k.expiresAt, 'f'), e('zegar')))],
    rows: url ? [ui.buttons(ui.linkButton(url, config.texts.tickets.title, e('ticket')))] : [],
    ephemeral: true,
    footer: STOPKA,
  });
}

async function handle(i) {
  const [, akcja, arg] = i.customId.split(':');
  if (akcja === 'nagroda') return zapiszNagrode(i);
  if (!['new', 'kto', 'form'].includes(akcja)) return null;
  const lista = await exchangerzy(i.guildId, i.user.id);
  const stop = await odmowa(i, lista);
  if (stop) return i.reply(ODP(stop, 'err'));
  if (akcja === 'new') return lista.length > 1 ? i.reply(await wybor(i.guild, lista)) : i.showModal(okienko(lista[0]));
  const sellerId = akcja === 'kto' ? i.values[0] : arg;
  if (!lista.includes(sellerId)) return i.reply(ODP(config.texts.errors.old, 'info'));
  if (akcja === 'kto') return i.showModal(okienko(sellerId));
  const id = ids.channelId(i.guildId, 'reviews');
  const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
  if (!ch) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
  const ratings = Object.fromEntries(OCENY.map((o) => [o.id, Number(ui.wartosc(i, o.id))]));
  if (Object.values(ratings).some((n) => !(n >= 1 && n <= 5))) return i.reply(ODP('**Wybierz** wszystkie __oceny__ z listy.', 'err'));
  await i.deferReply({ flags: ui.EPH });
  const number = await Counter.nastepny(`${i.guildId}:review`);
  const r = await Review.create({ guildId: i.guildId, number, userId: i.user.id, sellerId, text: ui.wartosc(i, 'text'), improve: ui.wartosc(i, 'improve'), ratings, channelId: ch.id });
  const msg = await ch.send(karta(r, i.user));
  await Review.updateOne({ _id: r._id }, { messageId: msg.id });
  for (const k of R.reactions) await msg.react(e(k)).catch(() => {});
  sticky.poWiadomosci(ch, 'reviews', 1500);
  await liczniki.odswiez(i.guild, 'reviews');
  const kod = await nagroda(i.guildId, r).catch((err) => console.error('⚠️ Zniżka Za Opinię:', err.message)); // opinia już wisi, więc błąd nie może jej popsuć
  await log(i.guild, 'lc', `Opinia #${number}`, [ui.row('Klient', kto(i.user), e('osoba')), ui.row('Exchanger', `<@${sellerId}>`, e('kadra')), ...oceny(ratings), kod ? ui.row('Zniżka', ui.code(`${kod.code} (-${kod.pct}%)`), e('procent')) : null, ui.row('Wiadomość', msg.url, e('link'))], { user: i.user });
  return i.editReply(ui.forReply(kod ? kartaNagrody(i.guildId, kod) : ODP(TX.thanks)));
}

// ktoś pisze na kanale opinii → panel wraca na dół; usunięta karta → znika z bazy i licznika
async function messageCreate(msg) {
  if (msg.guild && !msg.author?.bot && msg.channelId === ids.channelId(msg.guild.id, 'reviews')) sticky.poWiadomosci(msg.channel, 'reviews');
}
async function messageDelete(msg) {
  if (!msg.guild || msg.channelId !== ids.channelId(msg.guild.id, 'reviews')) return;
  if (!(await Review.findOneAndDelete({ guildId: msg.guild.id, messageId: msg.id }))) return;
  await liczniki.odswiez(msg.guild, 'reviews');
}

module.exports = { name: 'opinie', prefix: 'rv', handle, okienkoNagrody, events: { messageCreate, messageDelete } };
