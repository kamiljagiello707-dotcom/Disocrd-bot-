// 🐒 JungleExchange︲ANTY SCAM: na każdym kanale (także na ticketach) bot kasuje fałszywe Nitro i Steam, strony zbierające IP i groźne pliki, a gdy ktoś w minutę
// wrzuca to samo na kilka kanałów, to znak, że konto jest przejęte. Klient dostaje przerwę i PV z radą, a ktoś z ekipy – kwarantannę, bo jego konto widzi tickety.
// Webhook, który woła @everyone albo reklamuje, znika razem z wiadomością. Handel, zwykłe linki i spam na czacie pilnuje modules/automod.js.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const filtr = require('../services/filtr.js');
const scam = require('../services/scam.js');
const straz = require('../services/straz.js');
const ustawienia = require('../services/ustawienia.js');
const { KARY, oznacz } = require('../services/moderacja.js');
const automod = require('./automod.js');
const { Strike, Ticket } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const C = config.guard.copies;
const TX = config.texts.guard;
const MIN = 60 * 1000;
const { tresc, zalatwione } = automod;
const pliki = (msg) => [...(msg.attachments?.values() || []), ...[...(msg.messageSnapshots?.values?.() || [])].flatMap((m) => [...(m.attachments?.values?.() || [])])];
const usun = async (msg) => {
  zalatwione.add(msg.id);
  oznacz(msg.id);
  await msg.delete().catch(() => {});
};

// ───────────── to samo na kilku kanałach ─────────────
const kopie = new Map(); // „serwer:osoba” → [{ at, co, channelId, msg }]
// → { msgs, scam }: scam = z linkiem, plikiem albo @everyone, a sam tekst to zwykły spam
async function przejete(msg, tekst, ekipa) {
  const zal = pliki(msg).map((a) => `${a.name}:${a.size}`).join('|');
  const lapie = zal || filtr.everyone(tekst) || filtr.zaproszenia(tekst).length || filtr.linki(tekst).length;
  if (ekipa ? !lapie : !zal && tekst.trim().length < 6) return null;
  const klucz = `${msg.guild.id}:${msg.author.id}`;
  const co = `${tekst.trim().toLowerCase()}#${zal}`;
  const teraz = Date.now();
  const lista = [...(kopie.get(klucz) || []), { at: teraz, co, channelId: msg.channelId, msg }].filter((x) => teraz - x.at < C.seconds * 1000);
  kopie.set(klucz, lista);
  let takie = lista.filter((x) => x.co === co);
  const ile = () => new Set(takie.map((x) => x.channelId)).size;
  const prog = ekipa ? C.teamChannels : C.channels;
  if (ile() < prog) return null;
  // to samo na kilku ticketach jest w porządku (link do płatności, dowód wpłaty)
  const tickety = new Set(await Ticket.distinct('channelId', { guildId: msg.guild.id, channelId: { $in: takie.map((x) => x.channelId) } }));
  takie = takie.filter((x) => !tickety.has(x.channelId));
  if (ile() < prog) return null;
  kopie.delete(klucz);
  return { msgs: takie.map((x) => x.msg), scam: Boolean(lapie) };
}

// ───────────── KARA ─────────────
async function ukarz(msg, powod, wiadomosci, ekipa) {
  const { guild, author } = msg;
  await Promise.all(wiadomosci.map(usun));
  const tekst = tresc(msg) || pliki(msg).map((p) => p.name).join(', ');
  const wiersze = [
    ui.row('Osoba', kto(author), e('osoba')),
    ui.row('Powód', ui.code(powod), e('oszust')),
    ui.row(wiadomosci.length > 1 ? 'Kanały' : 'Kanał', [...new Set(wiadomosci.map((m) => `<#${m.channelId}>`))].join(' '), e('hashtag')),
    ui.row('Treść', ui.code(ui.tnij(tekst, 600)), e('czat')),
  ];
  author.send(ui.panel({ title: TX.hacked, blocks: [ui.quote(TX.hackedDm, e('uwaga'))], color: ui.KOLORY.err, footer: 'Ochrona Serwera' })).catch(() => {});
  if (ekipa) {
    const r = await straz.zamknij(guild, author.id, TX.hacked);
    return straz.alarm(guild, TX.hacked, [...wiersze, ui.row('Kara', ui.code(r?.kara || 'Brak'), e('klodka'))], { user: author, rows: r?.kara === 'Kwarantanna' ? straz.przyciski(author.id) : [], pv: true });
  }
  await Strike.create({ guildId: guild.id, userId: author.id, kind: 'scam', points: config.automod.points.scam, text: tekst.slice(0, 500) });
  const member = msg.member || (await guild.members.fetch(author.id).catch(() => null));
  const ms = config.automod.atOnce.scam * MIN;
  const kara = member && KARY.timeout.moze(member) ? await KARY.timeout.zrob(member, powod, ms).then(() => `Przerwa ${ui.trwanie(ms)}`, () => 'Bot nie ma uprawnień') : 'Bot nie ma uprawnień';
  return log(guild, 'ochrona', TX.hacked, [...wiersze, ui.row('Kara', ui.code(kara), e('mlotek'))], { user: author, color: ui.KOLORY.err });
}

// ───────────── WEBHOOKI ─────────────
async function webhook(msg, tekst) {
  if (msg.applicationId || !(filtr.everyone(tekst) || filtr.zaproszenia(tekst).length || scam.oszustwo(tekst))) return null;
  const w = await msg.fetchWebhook().catch(() => null);
  if (!w || (w.owner && straz.pomijany(msg.guild, w.owner.id))) return null;
  await usun(msg);
  await w.delete(`${config.name} – ${config.texts.ochrona.items.scam.name}`).catch(() => {});
  return straz.alarm(msg.guild, TX.webhook, [ui.row('Webhook', ui.code(w.name), e('link')), ui.row('Kanał', `<#${msg.channelId}>`, e('hashtag')), ui.row('Treść', ui.code(ui.tnij(tekst, 600)), e('czat'))]);
}

async function sprawdz(msg, nowa = true) {
  if (!msg.guild || !msg.author || msg.author.id === msg.client.user.id || !ustawienia.ochrona(msg.guild.id).scam) return null;
  const tekst = tresc(msg);
  if (msg.webhookId) return webhook(msg, tekst);
  if (msg.author.bot || msg.system || straz.zaufany(msg.guild, msg.author.id)) return null;
  const ekipa = ids.isTeam(msg.member);
  const plik = !ekipa && scam.groznyPlik(pliki(msg).map((p) => p.name));
  if (plik) return automod.ukarz(msg, 'plik');
  const co = tekst && scam.oszustwo(tekst, { ekipa, allow: ustawienia.ochrona(msg.guild.id).allow });
  if (co) return ukarz(msg, co, [msg], ekipa);
  const wszedzie = nowa && (await przejete(msg, tekst, ekipa));
  if (!wszedzie) return null;
  return wszedzie.scam ? ukarz(msg, 'To Samo Na Wielu Kanałach', wszedzie.msgs, ekipa) : automod.ukarz(msg, 'spam', wszedzie.msgs);
}
const messageUpdate = (stara, nowa) => (nowa.partial || stara.content === nowa.content ? null : sprawdz(nowa, false));
async function tick() {
  for (const [k, l] of kopie) if (Date.now() - l.at(-1).at > C.seconds * 1000) kopie.delete(k);
}

module.exports = { name: 'anty scam', tick, events: { messageCreate: (msg) => sprawdz(msg), messageUpdate } };
