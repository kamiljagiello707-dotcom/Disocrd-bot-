// ⚡ VoltCode ▸ LEGIT CHECK – sprawdzanie wzoru, reakcja ✅, licznik w nazwie kanału, panel zawsze na dole,
// rekord dnia, topka sprzedawców, a po LC klienta jego zrealizowany ticket zamyka się sam
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const counters = require('../counters.js');
const registry = require('./registry.js');

const T = () => config.texts.legit;
const L = () => db.load('legit');
const zapisz = () => db.save('legit');
const dzisiaj = () => new Date().toLocaleDateString('sv-SE', { timeZone: config.timezone });

// „+rep @sprzedawca kupiłem [Sklep] za [349.99 PLN]” – nawiasy mile widziane, ale wystarczy +rep @osoba i kilka słów
const WZOR = /^\+rep\s+<@!?(\d{17,20})>\s+(.{3,})$/is;
const parse = (tresc) => {
  const m = WZOR.exec(String(tresc || '').trim());
  if (!m) return null;
  const nawiasy = [...m[2].matchAll(/\[([^\]]+)\]/g)].map((x) => x[1].trim().slice(0, 60));
  return { sellerId: m[1], text: m[2].trim().slice(0, 200), produkt: nawiasy[0] || null, kwota: nawiasy[1] || null };
};

function buildLegitPanel() {
  const l = L();
  return ui.panel({
    title: T().title,
    lead: T().lead,
    blocks: [
      [ui.row(ui.e('legit'), 'Łącznie', ui.code(l.count)), ui.row(ui.e('calendar'), 'Dzisiaj', ui.code(l.days[dzisiaj()] || 0)), ui.row(ui.e('medal'), 'Rekord dnia', ui.code(l.record.n))].join('\n'),
      `\`\`\`\n${config.legit.template}\n\`\`\``,
      ui.cta(T().cta),
    ],
    rows: [ui.buttons(ui.button('lc:wzor', 'Przykład', ui.e('pencil')), ui.button('lc:top', 'Topka sprzedawców', ui.e('crown')))],
    banner: 'legit',
    footer: 'Legit Check',
  });
}
registry.register('legit', () => buildLegitPanel());

function buildTop() {
  const licz = {};
  for (const x of L().entries) licz[x.sellerId] = (licz[x.sellerId] || 0) + 1;
  const top = Object.entries(licz).sort((a, b) => b[1] - a[1]).slice(0, 10);
  return ui.panel({
    title: 'Topka Sprzedawców',
    section: 'Legit Check',
    lead: top.length ? 'Kto ma najwięcej +repów?' : 'Jeszcze nikt nie ma legit checków.',
    blocks: [top.map(([id, n], i) => ui.item(i + 1, `<@${id}>`, ui.code(`${n} LC`))).join('\n')],
    footer: 'Legit Check',
    ephemeral: true,
  });
}

// panel zawsze na dole kanału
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

counters.register('legit', () => L().count);

async function onMessage(message, { onLegit } = {}) {
  if (!message.guild || message.author.bot || message.channelId !== ids.channelId('legit')) return;
  const tresc = message.content || '';
  if (ids.isStaff(message.member) && config.legit.staffCanChat && !/^\+rep/i.test(tresc.trim())) return;
  const lc = parse(tresc);
  if (!lc || lc.sellerId === message.author.id) {
    await message.delete().catch(() => {});
    const blad = lc ? 'Nie wystawisz **legit checka** samemu sobie 😅' : T().wrong;
    const odp = await message.channel.send(ui.info([`${ui.e('warn')} <@${message.author.id}> ${blad}`, `\`\`\`\n${config.legit.template}\n\`\`\``], { footer: 'Legit Check', mentions: { users: [message.author.id] } })).catch(() => null);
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
    rekord = l.record.day !== dzien && l.record.n > 0;
    l.record = { n: l.days[dzien], day: dzien };
  }
  zapisz();
  if (rekord) await message.channel.send(ui.info(`${ui.e('rocket')} ${ui.fill(T().record, { liczba: l.days[dzien] })}`, { footer: 'Legit Check' })).catch(() => {});
  counters.odswiez(message.client, 'legit');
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

async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (akcja === 'wzor')
    return interaction.reply(ui.panel({ title: 'Przykład', section: 'Legit Check', lead: 'Skopiuj, podmień i wyślij na kanale.', blocks: [`\`\`\`\n${config.legit.example}\n\`\`\``], footer: 'Legit Check', ephemeral: true, thumb: false }));
  if (akcja === 'top') return interaction.reply(buildTop());
  return null;
}

async function ustawLicznik(guild, liczba) {
  L().count = Math.max(0, liczba);
  zapisz();
  counters.odswiez(guild.client, 'legit');
  await registry.refresh(guild.client, 'legit');
}

module.exports = { parse, buildLegitPanel, buildTop, onMessage, handle, ustawLicznik };
