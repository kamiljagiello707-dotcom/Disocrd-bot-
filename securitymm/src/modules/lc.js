// 🛡️ SecurityMm™︲LEGIT CHECKI: po każdej zakończonej transakcji bot sam wystawia kartę na #legit-check – nikt nie wpisuje jej ręcznie,
// więc każdy legit check to prawdziwa transakcja. Obie strony mogą dodać ocenę (przycisk na tickecie albo Panel Klienta) i pojawia się ona na karcie.
// Ręczne usunięcie karty przez administrację usuwa też legit check z licznika.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const T = require('../services/transakcje.js');
const liczniki = require('../services/liczniki.js');
const ustawienia = require('../services/ustawienia.js');
const daily = require('./daily.js');
const { LegitCheck, Counter } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const TX = config.texts.lc;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);
const at = (id) => `<@${id}>`;
const strony = (lc) => ['buyer', 'seller'].map((s) => ({ s, uid: lc[`${s}Id`] }));
const linkKarty = (lc) => (lc.messageId ? `https://discord.com/channels/${lc.guildId}/${lc.channelId}/${lc.messageId}` : null);
const potwierdzenie = (lc) => (lc.both ? TX.both : lc.kind === 'swap' ? TX.one : TX.buyer);
const odswiezLiczby = (guild) => {
  liczniki.odswiez(guild, 'lc').catch(() => {});
  registry.refreshSoon(guild, 'stats');
  daily.zaplanuj(guild);
};

// ───────────── KARTA ─────────────
async function karta(guild, lc) {
  const mm = await guild.client.users.fetch(lc.mmId).catch(() => null);
  const oceny = strony(lc).filter(({ s }) => lc.ratings?.[s]).map(({ s, uid }) => ui.row('Ocena', `${ui.code(ui.stars(lc.ratings[s].stars))} od ${at(uid)}${lc.ratings[s].text ? ` - ${ui.code(lc.ratings[s].text)}` : ''}`, e('gwiazda')));
  return ui.panel({
    title: `${TX.title} #${lc.number}`,
    blocks: [
      { text: [ui.row('Middleman', at(lc.mmId), e('middleman')), ...strony(lc).map(({ s, uid }) => ui.row(T.nazwaStrony(lc, s), at(uid), e('osoba')))].join('\n'), thumbnail: mm?.displayAvatarURL?.({ size: 256 }) || undefined },
      'sep',
      [
        ui.row('Przedmiot', ui.code(T.przedmiot(lc)), e('paczka')),
        ui.row(lc.kind === 'swap' ? 'Wartość' : 'Kwota', ui.code(ui.zl(lc.amountGr)), e('pieniadze')),
        lc.method ? ui.row('Metoda', ui.code(lc.method), e('karta')) : null,
      ].filter(Boolean).join('\n'),
      'sep',
      [...oceny, ...(oceny.length ? [''] : []), ui.cta(potwierdzenie(lc), e('legit'))].join('\n'),
    ],
    banner: 'lc',
  });
}
async function wiadomosc(guild, lc) {
  const ch = lc.messageId && (await guild.channels.fetch(lc.channelId).catch(() => null));
  return ch ? ch.messages.fetch(lc.messageId).catch(() => null) : null;
}

// ───────────── NOWY LEGIT CHECK ─────────────
// jedna transakcja = jeden legit check; numer zajęty (ktoś zmienił liczbę startową) → bierzemy następny
async function utworz(guild, d) {
  const start = Number(ustawienia.wez(guild.id, 'lcStart') || 0);
  for (let n = 0; n < 200; n += 1) {
    const number = start + (await Counter.nastepny(`${guild.id}:lc`));
    try {
      return await LegitCheck.create({
        guildId: guild.id, number, dealCode: d.code, kind: d.kind, mmId: d.mmId, buyerId: d.buyerId, sellerId: d.sellerId, item: d.item, item2: d.item2 || '',
        amountGr: d.amountGr, method: d.method ? ustawienia.nazwaMetody(d.method) : '', both: !d.auto, day: ui.dzien(d.doneAt),
      });
    } catch (err) {
      if (err.code !== 11000) throw err;
      if (err.keyPattern?.dealCode) return LegitCheck.findOne({ guildId: guild.id, dealCode: d.code });
    }
  }
  throw new Error('Nie udało się nadać numeru legit checka');
}
// (transakcja rozstrzygnięta przez administrację nie jest legit checkiem)
async function wystaw(guild, d) {
  if (d.decidedBy) return null;
  const lc = (await LegitCheck.findOne({ guildId: guild.id, dealCode: d.code })) || (await utworz(guild, d));
  if (lc.messageId) return lc;
  const id = ids.channelId(guild.id, 'lc');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  const msg = await ch?.send(await karta(guild, lc));
  if (msg) {
    Object.assign(lc, { channelId: ch.id, messageId: msg.id });
    await LegitCheck.updateOne({ _id: lc._id }, { channelId: ch.id, messageId: msg.id });
    await msg.react(ui.reakcja('legit', '✅')).catch(() => {});
  }
  odswiezLiczby(guild);
  await log(guild, 'lc', TX.title, [
    ui.row('Numer', ui.code(`#${lc.number}`), e('hashtag')),
    ui.row('ID Transakcji', ui.code(lc.dealCode), e('ticket')),
    ui.row('Middleman', at(lc.mmId), e('middleman')),
    ...strony(lc).map(({ s, uid }) => ui.row(T.nazwaStrony(lc, s), at(uid), e('osoba'))),
    ui.row(lc.kind === 'swap' ? 'Wartość' : 'Kwota', ui.code(ui.zl(lc.amountGr)), e('pieniadze')),
    msg ? ui.row('Karta', linkKarty(lc), e('link')) : null,
  ]);
  return lc;
}

// ───────────── OCENY ─────────────
const SKALA = ['Świetnie', 'Dobrze', 'W Porządku', 'Słabo', 'Źle'];
const okienko = (lc) =>
  ui.modal(`lc:rateM:${lc.dealCode}`, 'Ocena Middlemana', [
    { id: 'stars', label: 'Jak Oceniasz Transakcję?', type: 'select', placeholder: 'Wybierz ocenę...', options: SKALA.map((s, n) => ({ label: `${ui.stars(5 - n)} ${s}`, value: String(5 - n) })) },
    { id: 'text', label: 'Komentarz (Opcjonalnie)', placeholder: 'np. szybko i bez problemów', required: false, max: 200 },
  ]);
const strona = (lc, uid) => strony(lc).find((x) => x.uid === uid)?.s || null;
// transakcje, których ta osoba jeszcze nie oceniła
const doOceny = (guildId, uid) =>
  LegitCheck.find({ guildId, $or: [{ buyerId: uid, 'ratings.buyer': null }, { sellerId: uid, 'ratings.seller': null }] }).sort({ createdAt: -1 }).limit(25).lean();

async function ocen(i, code) {
  const lc = await LegitCheck.findOne({ guildId: i.guildId, dealCode: code }).lean();
  if (!lc) return i.reply(ODP('**Legit check** właśnie się __tworzy__. Kliknij ponownie **za chwilę**.', 'info'));
  const s = strona(lc, i.user.id);
  if (!s) return i.reply(ODP('Ocenę wystawiają tylko **strony** tej __transakcji__.', 'err'));
  if (lc.ratings?.[s]) return i.reply(ODP('**Twoja ocena** tej transakcji jest już __zapisana__.', 'info'));
  return i.showModal(okienko(lc));
}
async function zapiszOcene(i, code) {
  const stars = Number(ui.wartosc(i, 'stars'));
  const text = ui.clean(ui.wartosc(i, 'text')).slice(0, 200);
  const lc = await LegitCheck.findOne({ guildId: i.guildId, dealCode: code });
  const s = lc && strona(lc, i.user.id);
  if (!s || !(stars >= 1 && stars <= 5)) return i.reply(ODP(config.texts.errors.old, 'info'));
  await i.deferReply({ flags: ui.EPH });
  const n = await LegitCheck.findOneAndUpdate({ _id: lc._id, [`ratings.${s}`]: null }, { $set: { [`ratings.${s}`]: { stars, text, at: new Date() } } }, { new: true, runValidators: true });
  if (!n) return i.editReply(ui.forEdit(ODP('**Twoja ocena** tej transakcji jest już __zapisana__.', 'info')));
  const msg = await wiadomosc(i.guild, n);
  if (msg) await ui.edytuj(msg, await karta(i.guild, n)).catch((err) => console.error('⚠️ Karta LC:', err.message));
  registry.refreshSoon(i.guild, 'stats');
  await log(i.guild, 'lc', 'Ocena', [
    ui.row('Osoba', kto(i.user), e('osoba')),
    ui.row('Middleman', at(n.mmId), e('middleman')),
    ui.row('Ocena', `${ui.code(ui.stars(stars))}${text ? ` - ${ui.code(text)}` : ''}`, e('gwiazda')),
    linkKarty(n) ? ui.row('Karta', linkKarty(n), e('link')) : null,
  ], { user: i.user, color: stars <= 2 ? ui.KOLORY.err : undefined });
  return i.editReply(ui.forEdit(ODP('**Dziękujemy** za Twoją __ocenę__!')));
}

async function handle(i) {
  const [, akcja, code] = i.customId.split(':');
  if (akcja === 'rate') return ocen(i, code);
  if (akcja === 'pick') return ocen(i, i.values[0]);
  if (akcja === 'rateM') return zapiszOcene(i, code);
  return null;
}

// administracja usunęła kartę z kanału → legit check znika też z bazy i z licznika
async function messageDelete(msg) {
  const guild = msg.guild;
  if (!guild || msg.channelId !== ids.channelId(guild.id, 'lc')) return;
  const lc = await LegitCheck.findOneAndDelete({ guildId: guild.id, messageId: msg.id }).lean();
  if (!lc) return;
  odswiezLiczby(guild);
  await log(guild, 'lc', 'Legit Check Usunięty', [ui.row('Numer', ui.code(`#${lc.number}`), e('hashtag')), ui.row('ID Transakcji', ui.code(lc.dealCode), e('ticket')), ui.row('Middleman', at(lc.mmId), e('middleman')), ui.row('Kwota', ui.code(ui.zl(lc.amountGr)), e('pieniadze'))], { color: ui.KOLORY.err });
}

module.exports = { name: 'legit check', prefix: 'lc', handle, events: { messageDelete }, wystaw, doOceny, okienko, karta };
