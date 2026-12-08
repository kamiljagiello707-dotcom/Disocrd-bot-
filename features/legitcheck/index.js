// Funkcja: Legit checki (+rep) i Dzienne LC.
const config = require('../../config');
const db = require('../../database');
const shop = require('../../database/shop');
const builder = require('../../utils/messageBuilder');
const emojis = require('../../utils/emojis');
const f = require('../../utils/format');
const { seller, staff, sendTo } = require('../../utils/feature');
const service = require('./service');

const TITLE = 'Legit Check';
const DAILY_TITLE = 'Dzienne LC';
const cfg = () => config.legitcheck;
const RENAME_EVERY = 10 * 60 * 1000; // Discord pozwala zmienić nazwę kanału 2 razy na 10 min

function panel(guild) {
  return builder.build({
    guild, title: TITLE,
    blocks: [
      [f.title(':legit_check:', 'Wzór'), f.code('+rep @sprzedawca x1 Produkt [Metoda płatności] [Kwota zł]')].join('\n'),
      [f.title(':lupa:', 'Przykład'), f.code('+rep @Mikołaj x1 Netflix Premium 1M [BLIK] [12,99 zł]'), f.hint(':info:', 'Wiadomości w innym formacie są usuwane.')].join('\n'),
    ],
    image: cfg().banner,
  });
}

const REASONS = {
  format: 'Zły format. Skopiuj **wzór** z ostatniej wiadomości na kanale i uzupełnij go.',
  amount: 'Podaj kwotę w nawiasie, np. `[19,99 zł]`.',
  qty: 'Ilość musi być większa od zera, np. `x1`.',
  seller: 'Oznaczona osoba nie jest **sprzedawcą**. Oznacz osobę, która zrealizowała zamówienie.',
  self: 'Nie możesz wystawić legit checka samemu sobie.',
  text: 'Na tym kanale można wstawiać tylko **legit checki**.',
};

function warning(guild, userId, reason) {
  return builder.build({ guild, title: TITLE, pings: [{ user: userId }], blocks: [`> :nie: ︲ ${REASONS[reason]}\n${f.hint(':zegar:', 'Ta wiadomość zniknie za 15 sekund.')}`] });
}

function dailyView(guild, s) {
  const medals = [':nr1:', ':nr2:', ':nr3:'];
  const diff = s.diff === 0 ? 'tyle samo co wczoraj' : `${s.diff > 0 ? '+' : ''}${s.diff} względem wczoraj`;
  const main = [
    f.title(':statystyki:', 'Podsumowanie dnia'),
    f.field(':kalendarz:', 'Dzień', new Date(s.date).toLocaleDateString('pl-PL')),
    f.field(':legit_check:', 'Legit checki', `${f.number(s.count)} (${diff})`),
    f.field(':pieniadze:', 'Wartość', f.money(s.total)),
  ];
  if (s.topProduct) main.push(f.field(':medal:', 'Najczęściej kupowane', f.esc(s.topProduct)));
  const top = [f.title(':topka:', 'Sprzedawcy dnia')];
  if (s.topSellers.length) s.topSellers.forEach((t, i) => top.push(`> ${medals[i]} ︲ <@${t.sellerId}> · __${t.count} LC__ · __${f.money(t.total)}__`));
  else top.push(f.line(':info:', 'Dziś nie było legit checków.'));
  top.push(f.hint(':gwiazda:', `Wszystkich legit checków: ${f.number(s.allTime)}`));
  return builder.build({ guild, title: DAILY_TITLE, blocks: [main.join('\n'), top.join('\n')] });
}

// Wzór zawsze jako ostatnia wiadomość na kanale.
async function repostPanel(channel) {
  const saved = db.get('panel:legitcheck');
  if (saved?.messageId) await channel.messages.fetch(saved.messageId).then((m) => m.delete()).catch(() => {});
  const msg = await channel.send(panel(channel.guild));
  db.set('panel:legitcheck', { channelId: channel.id, messageId: msg.id });
}

let renameTimer = null;
function scheduleRename(channel) {
  if (!cfg().channelNameTemplate || renameTimer) return;
  const last = db.get('legitcheck:lastRename', 0);
  const wait = Math.max(0, last + RENAME_EVERY - Date.now());
  renameTimer = setTimeout(async () => {
    renameTimer = null;
    const name = cfg().channelNameTemplate.replace('{count}', shop.legitChecks().length);
    db.set('legitcheck:lastRename', Date.now());
    if (channel.name !== name) await channel.setName(name).catch((e) => console.warn('[legitcheck] Zmiana nazwy:', e.message));
  }, wait);
  renameTimer.unref?.();
}

async function reject(message, reason) {
  await message.delete().catch(() => {});
  const warn = await message.channel.send(warning(message.guild, message.author.id, reason)).catch(() => null);
  if (warn) setTimeout(() => warn.delete().catch(() => {}), 15000).unref?.();
  return { ok: false, reason };
}

async function messageCreate(message) {
  if (!cfg().channelId || message.channelId !== cfg().channelId || message.author.bot || !message.guild) return null;
  if (!/^\+rep\b/i.test(message.content.trim())) {
    if (staff(message.member)) return null; // obsługa może pisać normalnie
    return reject(message, 'text');
  }
  const lc = service.parse(message.content);
  if (lc.error) return reject(message, lc.error);
  if (lc.sellerId === message.author.id) return reject(message, 'self');
  const sellerMember = message.guild.members.cache.get(lc.sellerId) ?? await message.guild.members.fetch(lc.sellerId).catch(() => null);
  if (!seller(sellerMember)) return reject(message, 'seller');

  const entry = shop.addLegitCheck({ ...lc, authorId: message.author.id, messageId: message.id });
  const tick = emojis.component('tak');
  await message.react(tick.id ?? tick.name).catch(() => {});
  await repostPanel(message.channel);
  scheduleRename(message.channel);
  return { ok: true, entry };
}

async function postDaily(client, now = Date.now()) {
  const guild = client.guilds.cache.get(config.guildId) ?? client.guilds.cache.first();
  db.set('legitcheck:lastDaily', service.startOfDay(now));
  return sendTo(client, cfg().dailyChannelId || cfg().channelId, dailyView(guild, service.dailySummary(now)));
}

function botReady(client) {
  if (!cfg().channelId) return console.warn('[legitcheck] Brak ID kanału opinii w config.');
  client.channels.fetch(cfg().channelId).then((ch) => ch && repostPanel(ch)).catch(() => {});
  setInterval(() => {
    if (service.dailyDue(Date.now(), cfg().dailyTime, db.get('legitcheck:lastDaily'))) postDaily(client).catch((e) => console.warn('[dzienne LC]', e.message));
  }, 60 * 1000).unref?.();
}

module.exports = {
  name: 'legitcheck',
  title: TITLE,
  views: { panel, dailyView },
  postDaily,
  commands: [],
  interactions: {},
  events: { botReady, messageCreate },
};
