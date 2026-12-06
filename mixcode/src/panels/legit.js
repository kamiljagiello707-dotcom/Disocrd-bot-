// 💠 MixCode︲SYSTEM LC Z TICKETAMI – sprawdzanie wzoru, reakcja ✅, licznik w nazwie kanału, panel zawsze na dole,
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

// „+rep @realizator Produkt [Kwota]”
const WZOR = /^\+rep\s+<@!?(\d{17,20})>\s+(.+?)\s*\[([^\]]+)\]\s*$/is;
const parse = (tresc) => {
  const m = WZOR.exec(String(tresc || '').trim());
  return m ? { sellerId: m[1], product: m[2].trim().slice(0, 100), amount: m[3].trim().slice(0, 40) } : null;
};

// ───────────── panel ─────────────
function buildLegitPanel() {
  const l = L();
  return ui.panel({
    title: T().title,
    blocks: [
      [
        ui.quote(ui.e('legit'), T().p1),
        `\`\`\`\n${config.legit.template}\n\`\`\``,
        ui.dane('Przykład', ui.code(config.legit.example)),
        ui.dane('Łącznie', ui.code(l.count)),
        ui.dane('Dzisiaj', ui.code(l.days[dzisiaj()] || 0)),
        ui.dane('Rekord Dnia', ui.code(l.record.n)),
        '',
        ui.cta(T().cta),
      ].join('\n'),
    ],
    banner: 'legit',
    footer: T().footer,
  });
}
registry.register('legit', () => buildLegitPanel());

// panel zawsze na dole kanału (po każdym LC wraca pod spód)
let stickyTimer = null;
function przyklejPanel(channel) {
  clearTimeout(stickyTimer);
  stickyTimer = setTimeout(async () => {
    const panele = db.load('panels');
    const stary = panele.legit?.channelId === channel.id && (await channel.messages.fetch(panele.legit.messageId).catch(() => null));
    const nowy = await channel.send(buildLegitPanel()).catch(() => null);
    if (!nowy) return;
    if (stary) await stary.delete().catch(() => {});
    panele.legit = { channelId: channel.id, messageId: nowy.id };
    db.save('panels');
  }, config.legit.stickyDelay * 1000);
}

// licznik w nazwie kanału („✅︲legit-check→123”) – przez wspólną kolejkę (Discord: 2 zmiany nazwy / 10 min)
counters.register('legit', () => L().count);
const odswiezLicznik = (channel) => counters.odswiez(channel.client, 'legit');

// ───────────── wiadomości na kanale LC ─────────────
async function onMessage(message, { onLegit } = {}) {
  if (!message.guild || message.author.bot || message.channelId !== ids.channelId('legit')) return;
  const tresc = message.content || '';
  const staff = ids.isStaff(message.member);
  if (staff && config.legit.staffCanChat && !/^\+rep/i.test(tresc.trim())) return;
  const lc = parse(tresc);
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
  if (rekord) await message.channel.send(ui.info(ui.quote(ui.e('party'), ui.fill(T().record, { liczba: l.days[dzien] })))).catch(() => {});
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

// /lc ustaw – ręczna zmiana licznika
async function ustawLicznik(guild, liczba) {
  L().count = Math.max(0, liczba);
  zapisz();
  counters.odswiez(guild.client, 'legit');
  await registry.refresh(guild.client, 'legit');
}

module.exports = { parse, buildLegitPanel, onMessage, ustawLicznik, odswiezLicznik };
