// ❄️ WinterCode︲SYSTEM LC Z TICKETAMI – sprawdzanie wzoru, reakcja ✅, licznik w nazwie kanału, panel zawsze na dole,
// rekord dnia, a po LC klienta jego zrealizowany ticket zamyka się sam (LC dostaje numer ticketu)
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const counters = require('../counters.js');
const registry = require('./registry.js');

const T = () => config.texts.legit;
const L = () => db.load('legit');
const zapisz = () => db.save('legit');
const dzisiaj = () => new Date().toLocaleDateString('sv-SE', { timeZone: config.timezone }); // RRRR-MM-DD

// „+rep @realizator Produkt [Kwota] [Metoda]” – realizator jako oznaczenie <@id> albo zwykły tekst @nick, metoda opcjonalna
const RESZTA = '\\s+(.+?)\\s*\\[([^\\]]+)\\](?:\\s*\\[([^\\]]+)\\])?\\s*$';
const WZOR = new RegExp(`^\\+rep\\s+<@!?(\\d{17,20})>${RESZTA}`, 'is');
const WZOR_NICK = new RegExp(`^\\+rep\\s+@([^\\s<>@]{2,32})${RESZTA}`, 'is');
const wpisZ = (sellerId, m) => ({ sellerId, product: m[2].trim().slice(0, 100), amount: m[3].trim().slice(0, 40), method: m[4]?.trim().slice(0, 40) || null });
const parse = (tresc) => {
  const m = WZOR.exec(String(tresc || '').trim());
  return m ? wpisZ(m[1], m) : null;
};
// @nick → osoba z serwera (nazwa użytkownika, pseudonim albo nazwa wyświetlana)
async function rozpoznaj(message) {
  const tresc = String(message.content || '').trim();
  const lc = parse(tresc);
  if (lc) return lc;
  const m = WZOR_NICK.exec(tresc);
  if (!m) return null;
  const nick = m[1].toLowerCase();
  const pasuje = (x) => [x.user?.username, x.displayName, x.user?.globalName, x.nickname].some((n) => n && n.toLowerCase() === nick);
  let osoba = message.guild.members.cache.find(pasuje);
  if (!osoba) {
    const znalezione = await message.guild.members.fetch({ query: m[1], limit: 10 }).catch(() => null);
    osoba = znalezione?.find?.(pasuje);
  }
  return osoba ? wpisZ(osoba.id, m) : null;
}

// ───────────── panel ─────────────
// jak w AquaCode: Wzór + Przykład w pigułkach, nic więcej (licznik jest w nazwie kanału)
function buildLegitPanel() {
  return ui.panel({
    title: T().title,
    blocks: [[ui.quote(ui.e('pencil'), `**${T().template}**`), ui.code(config.legit.template), ui.quote(ui.e('info'), `**${T().example}**`), ui.code(config.legit.example)].join('\n')],
    banner: 'legit',
    footer: T().footer,
  });
}
registry.register('legit', () => buildLegitPanel());

// panel zawsze na dole kanału (po każdym LC wraca pod spód)
const przyklejPanel = (channel) => registry.przyklej(channel, 'legit', config.legit.stickyDelay);

// licznik w nazwie kanału („✅︲legit-check→123”) – przez wspólną kolejkę (Discord: 2 zmiany nazwy / 10 min)
counters.register('legit', () => L().count);
const odswiezLicznik = (channel) => counters.odswiez(channel.client, 'legit');

// ───────────── wiadomości na kanale LC ─────────────
async function onMessage(message, { onLegit } = {}) {
  if (!message.guild || message.author.bot || message.channelId !== ids.channelId('legit')) return;
  const tresc = message.content || '';
  const staff = ids.isStaff(message.member);
  if (staff && config.legit.staffCanChat && !/^\+rep/i.test(tresc.trim())) return;
  const lc = await rozpoznaj(message);
  if (!lc || lc.sellerId === message.author.id) {
    await message.delete().catch(() => {});
    const blad = lc ? T().self : T().wrong;
    const odp = await message.channel
      .send(ui.info([ui.quote(ui.e('warn'), `<@${message.author.id}> ${blad}`), `\`\`\`\n${config.legit.template}\n\`\`\``], { mentions: { users: [message.author.id] } }))
      .catch(() => null);
    if (odp) setTimeout(() => odp.delete().catch(() => {}), config.legit.wrongDelete * 1000);
    return;
  }
  await message.react('✅').catch(() => {});
  const l = L();
  const dzien = dzisiaj();
  l.count += 1;
  l.days[dzien] = (l.days[dzien] || 0) + 1;
  const wpis = { ...lc, userId: message.author.id, messageId: message.id, at: ui.now(), ticketId: null };
  l.entries = [...l.entries, wpis].slice(-2000);
  let rekord = false;
  if (l.days[dzien] > l.record.n) {
    rekord = l.record.day !== dzien && l.record.n > 0; // ogłaszamy raz dziennie – gdy pierwszy raz bijemy poprzedni rekord
    l.record = { n: l.days[dzien], day: dzien };
  }
  zapisz();
  if (rekord) await message.channel.send(ui.info(ui.quote(ui.e('party'), ui.fill(T().record, { liczba: ui.code(l.days[dzien]) })))).catch(() => {});
  odswiezLicznik(message.channel);
  przyklejPanel(message.channel);
  if (onLegit) {
    const t = await onLegit(message.guild, message.author.id).catch((e) => console.error('⚠️ LC → ticket:', e.message));
    if (t?.id) {
      wpis.ticketId = t.id;
      zapisz();
    }
  }
}

// /licznik legit – ręczna zmiana licznika (nazwa kanału)
async function ustawLicznik(guild, liczba) {
  L().count = Math.max(0, liczba);
  zapisz();
  counters.odswiez(guild.client, 'legit');
}

module.exports = { parse, rozpoznaj, buildLegitPanel, onMessage, ustawLicznik, odswiezLicznik };
