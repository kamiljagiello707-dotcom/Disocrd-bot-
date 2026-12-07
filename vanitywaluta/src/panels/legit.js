// 💎 VanityWaluta ˈ SYSTEM LC Z TICKETAMI - sprawdzanie wzoru, reakcja ✅, licznik w nazwie kanału, panel zawsze na dole,
// rekord dnia, topka sprzedawców, a po LC klienta jego ticket zakupu zamyka się sam (LC dostaje numer ticketu)
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const counters = require('../counters.js');
const registry = require('./registry.js');

const T = () => config.texts.legit;
const infoMsg = (linie, o = {}) => ui.info(linie, { footer: 'Legit Check', ...o }); // krótka wiadomość ze stopką sekcji
const L = () => db.load('legit');
const zapisz = () => db.save('legit');
const dzisiaj = () => new Date().toLocaleDateString('sv-SE', { timeZone: config.timezone }); // RRRR-MM-DD

// „+rep @sprzedawca Kupiłem [260 000$] za [20 PLN] [Anarchia LF]” – nawiasy są mile widziane,
// ale wystarczy „+rep @osoba” i opis z liczbą (gracze nie zawsze trzymają się wzoru co do znaku)
const WZOR = /^\+rep\s+<@!?(\d{17,20})>\s+(.*\d.*)$/is;
const parse = (tresc) => {
  const m = WZOR.exec(String(tresc || '').trim());
  if (!m) return null;
  const nawiasy = [...m[2].matchAll(/\[([^\]]+)\]/g)].map((x) => x[1].trim().slice(0, 40));
  return { sellerId: m[1], text: m[2].trim().slice(0, 200), waluta: nawiasy[0] || null, kwota: nawiasy[1] || null, serwer: nawiasy[2] || null };
};

// ───────────── panel ─────────────
function buildLegitPanel() {
  const l = L();
  return ui.panel({
    title: T().title,
    blocks: [
      `${ui.quote(ui.e('legit'), T().p1)}\n\`\`\`\n${config.legit.template}\n\`\`\``,
      [ui.row(ui.e('chart'), 'Łącznie', ui.code(l.count)), ui.row(ui.e('calendar'), 'Dzisiaj', ui.code(l.days[dzisiaj()] || 0)), ui.row(ui.e('medal'), 'Rekord Dnia', ui.code(l.record.n))].join('\n'),
      ui.cta(T().cta),
    ],
    rows: [ui.buttons(ui.button('lc:wzor', 'Skopiuj Wzór', ui.e('pencil')), ui.button('lc:top', 'Topka Sprzedawców', ui.e('crown')))],
    banner: 'legit',
    footer: T().footer,
  });
}
registry.register('legit', () => buildLegitPanel());

function buildTop() {
  const licz = {};
  for (const x of L().entries) licz[x.sellerId] = (licz[x.sellerId] || 0) + 1;
  const top = Object.entries(licz)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  const medal = (i) => config.medals[i] || ui.e('medal');
  return ui.panel({
    title: 'Topka Sprzedawców',
    blocks: [top.length ? top.map(([id, n], i) => ui.quote(medal(i), `<@${id}> . ${ui.code(`${n} LC`)}`)).join('\n') : ui.quote(ui.e('info'), '**Jeszcze** nikt nie ma __legit checków__.')],
    footer: T().footer,
    ephemeral: true,
  });
}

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

// licznik w nazwie kanału („✅ • lɛgıt·chɛck→123”) - przez wspólną kolejkę (Discord: 2 zmiany nazwy / 10 min)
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
    const blad = lc ? 'Nie możesz wystawić **legit checka** __samemu sobie__ 😅' : T().wrong;
    const odp = await message.channel
      .send(infoMsg([ui.quote(ui.e('warn'), `<@${message.author.id}> ${blad}`), `\`\`\`\n${config.legit.template}\n\`\`\``], { mentions: { users: [message.author.id] } }))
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
    rekord = l.record.day !== dzien && l.record.n > 0; // ogłaszamy raz dziennie - gdy pierwszy raz bijemy poprzedni rekord
    l.record = { n: l.days[dzien], day: dzien };
  }
  zapisz();
  if (rekord) await message.channel.send(infoMsg(ui.quote(ui.e('fire'), ui.fill(T().record, { liczba: l.days[dzien] })))).catch(() => {});
  odswiezLicznik(message.channel);
  przyklejPanel(message.channel);
  registry.refreshSoon(message.client, 'admin');
  if (onLegit) {
    const t = await onLegit(message.guild, message.author.id).catch((e) => console.error('⚠️ LC → ticket:', e.message));
    if (t?.id) {
      wpis.ticketId = t.id;
      zapisz();
    }
  }
}

// ───────────── przyciski ─────────────
async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (akcja === 'wzor')
    return interaction.reply(
      ui.panel({
        title: 'Wzór Legit Checka',
        blocks: [`${ui.quote(ui.e('pencil'), '**Wzór:**')}\n\`\`\`\n${config.legit.template}\n\`\`\`\n${ui.quote(ui.e('info'), '**Przykład:**')}\n\`\`\`\n${config.legit.example}\n\`\`\``],
        footer: T().footer,
        ephemeral: true,
      }),
    );
  if (akcja === 'top') return interaction.reply(buildTop());
  return null;
}

// /lc ustaw - ręczna zmiana licznika
async function ustawLicznik(guild, liczba) {
  L().count = Math.max(0, liczba);
  zapisz();
  counters.odswiez(guild.client, 'legit');
  await registry.refresh(guild.client, 'legit');
}

module.exports = { parse, buildLegitPanel, buildTop, onMessage, handle, ustawLicznik, odswiezLicznik };
