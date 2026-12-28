// 🦀 CrabCommunity︲LICZENIE (#liczenie): każda osoba wpisuje następną liczbę, nikt dwa razy pod rząd. Pomyłka = od nowa, okrągła liczba = muszelki.
// Ostatnia liczba i rekord siedzą w MongoDB, więc po restarcie liczy się dalej; rekord widać też w nazwie kanału.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const liczniki = require('../services/liczniki.js');
const muszelki = require('../services/muszelki.js');
const { oznacz } = require('../services/moderacja.js');
const { Counting } = require('../db/models');

const { e } = ui;
const L = config.counting;
const TX = config.texts.counting;
const LISTA = ['blacklisted', 'scammer'];
const RAZEM_MS = 4000; // dwie osoby wpisały tę samą liczbę prawie naraz – to nie jest pomyłka
const ostatnia = new Map(); // guildId → { id, value } ostatniej dobrej wiadomości
const usun = (msg) => {
  oznacz(msg.id); // bez wpisu „usunięta wiadomość” w logach
  return msg.delete().catch(() => {});
};
const karta = (ch, linie, kolor, userId) => ch.send(ui.panel({ title: TX.title, blocks: [linie.filter(Boolean).join('\n')], color: kolor, mentions: { users: userId ? [userId] : [] } })).catch(() => {});

async function messageCreate(msg) {
  if (!msg.guild || msg.author?.bot || msg.system || msg.channelId !== ids.channelId(msg.guild.id, 'counting')) return null;
  const guildId = msg.guild.id;
  const m = /^\s*(\d{1,9})(?:\s|$)/.exec(msg.content || '');
  if (!m) return ids.isTeam(msg.member) ? null : usun(msg); // na tym kanale są same liczby
  if (ids.maRole(msg.member, LISTA)) return usun(msg);
  const n = Number(m[1]);
  const id = msg.author.id;
  // dobra liczba: jeden zapis z warunkiem, więc dwie osoby naraz nie zaliczą tej samej
  if (n === 1) await Counting.updateOne({ guildId }, { $setOnInsert: { value: 0 } }, { upsert: true }).catch(() => {});
  const przed = n > 0 && (await Counting.findOneAndUpdate({ guildId, value: n - 1, ...(n > 1 ? { lastUserId: { $ne: id } } : {}) }, { value: n, lastUserId: id, $max: { record: n } }).lean());
  if (przed) {
    ostatnia.set(guildId, { id: msg.id, value: n });
    await msg.react(ui.reakcja('tak', '✅')).catch(() => {});
    if (n % L.every) return null;
    await muszelki.dodaj(guildId, id, L.shells);
    await karta(msg.channel, [ui.quote(ui.fill(TX.reward, { user: `<@${id}>`, shells: muszelki.tekst(L.shells) }), e('konfetti'))], ui.KOLORY.ok, id);
    return liczniki.odswiez(msg.guild, 'counting');
  }
  const teraz = await Counting.findOne({ guildId }).lean();
  if (!teraz?.value || (n === teraz.value && teraz.lastUserId !== id && Date.now() - new Date(teraz.updatedAt).getTime() < RAZEM_MS)) return usun(msg);
  const reset = await Counting.updateOne({ guildId, value: teraz.value }, { value: 0, lastUserId: '' });
  if (!reset.modifiedCount) return usun(msg); // ktoś w tej samej chwili policzył dalej
  ostatnia.delete(guildId);
  await msg.react(ui.reakcja('nie', '❌')).catch(() => {});
  const dwaRazy = teraz.lastUserId === id && n === teraz.value + 1;
  await karta(msg.channel, [ui.quote(ui.fill(dwaRazy ? TX.twice : TX.wrong, { user: `<@${id}>`, n: ui.code(teraz.value) }), e('nie')), ui.quote(ui.fill(TX.record, { n: ui.code(teraz.record) }), e('topka'))], ui.KOLORY.err, id);
  return liczniki.odswiez(msg.guild, 'counting');
}
// ktoś skasował albo zmienił ostatnią liczbę, żeby inni się pomylili → bot ją przypomina
async function zmieniona(msg) {
  const o = msg.guild && ostatnia.get(msg.guild.id);
  if (!o || o.id !== msg.id || msg.channelId !== ids.channelId(msg.guild.id, 'counting')) return;
  ostatnia.delete(msg.guild.id);
  await karta(msg.channel, [ui.quote(ui.fill(TX.last, { n: ui.code(o.value), next: ui.code(o.value + 1) }), e('liczenie'))]);
}
const messageDelete = (msg) => zmieniona(msg);
const messageUpdate = async (_, msg) => (msg.content !== undefined && ostatnia.get(msg.guild?.id)?.id === msg.id && !new RegExp(`^\\s*${ostatnia.get(msg.guild.id).value}(?:\\s|$)`).test(msg.content) ? zmieniona(msg) : null);

module.exports = { name: 'liczenie', events: { messageCreate, messageDelete, messageUpdate } };
