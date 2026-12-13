// 💎 FalityShop︲LEGIT CHECK na #legit-check – wzór „+rep @sprzedawca Kupiłem [Ile $ Serwer Tryb] [Metoda] [Kwota]”, turkusowa reakcja,
// licznik w nazwie kanału, panel Wzór/Przykład zawsze na dole, blacklista się nie liczy, rekord dnia, a po LC klienta jego ticket zamyka się sam
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const counters = require('../counters.js');
const registry = require('./registry.js');
const S = require('../settings.js');

const T = () => config.texts.legit;
const infoMsg = (linie, o = {}) => ui.info(linie, { footer: 'Legit Check', ...o }); // krótka wiadomość ze stopką sekcji
const L = () => db.load('legit');
const zapisz = () => db.save('legit');
const dzisiaj = () => new Date().toLocaleDateString('sv-SE', { timeZone: config.timezone }); // RRRR-MM-DD
const naBlackliscie = (uid) => Boolean(db.load('blacklist').list?.[uid]);

// „+rep @Kuba Kupiłem [1.5M$ Anarchia LifeSteal] [BLIK] [10.00 PLN]” – klienci nie zawsze trzymają się wzoru co do znaku,
// więc wystarczy „+rep @osoba” + opis z liczbą. Z nawiasów: kwota = ostatni nawias z liczbą, produkt = pierwszy z pozostałych.
const WZOR = /^\+rep\s+<@!?(\d{17,20})>\s+(.*\d.*)$/is;
function parse(tresc) {
  const m = WZOR.exec(String(tresc || '').trim());
  if (!m) return null;
  const reszta = m[2].trim();
  const nawiasy = [...reszta.matchAll(/\[([^\]]+)\]/g)].map((x) => x[1].trim().slice(0, 40));
  const kwotaTxt = [...nawiasy].reverse().find((x) => /\d/.test(x)) || null;
  const metoda = nawiasy.find((x) => x !== kwotaTxt) || null;
  let opis = reszta.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
  const ile = /^x\s?(\d{1,4})\b\s*/i.exec(opis) || /^(\d{1,4})\s?x\b\s*/i.exec(opis);
  if (ile) opis = opis.slice(ile[0].length).trim();
  return {
    sellerId: m[1],
    text: reszta.slice(0, 200),
    ilosc: ile ? Math.max(1, Number(ile[1])) : 1,
    produkt: (metoda || opis || 'Zakup').slice(0, 60), // co kupił: „1.5M$ Anarchia LifeSteal”
    metoda,
    kwota: kwotaTxt ? S.kwotaZ(kwotaTxt) || 0 : 0,
  };
}

// ───────────── panel (Wzór / Przykład) ─────────────
// wzór i przykład w szarej pigułce pod etykietą (jak w LeafShop)
const kod = (t) => ui.code(t);
const wzorBlok = () => `${ui.quote(ui.e('settings'), T().wzor)}\n${kod(config.legit.template)}\n\n${ui.quote(ui.e('search'), T().przyklad)}\n${kod(config.legit.example)}`;
function buildLegitPanel() {
  return ui.panel({
    title: T().title,
    blocks: [ui.quote(ui.e('legit'), T().p1), wzorBlok()],
    banner: 'legit',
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
  stickyTimer.unref?.();
}

// licznik w nazwie kanału („🎁 ＼ opınıɛ→123”) – przez wspólną kolejkę (Discord: 2 zmiany nazwy / 10 min)
counters.register('legit', () => L().count);
const odswiezLicznik = (channel) => counters.odswiez(channel.client, 'legit');

// reakcja: turkusowa emotka „legit” z aplikacji, a jak się nie da – zwykły ✅
async function reaguj(message) {
  const e = ui.e('legit');
  if (e.startsWith('<')) {
    const ok = await message.react(e).then(() => true).catch(() => false);
    if (ok) return;
  }
  await message.react('✅').catch(() => {});
}

// podpowiedź po złym wzorze – znika sama
async function podpowiedz(message, blad, zWzorem = true) {
  await message.delete().catch(() => {});
  const linie = [ui.quote(ui.e('warn'), `<@${message.author.id}> ${blad}`)];
  if (zWzorem) linie.push(`${ui.quote(ui.e('settings'), T().wzor)}\n${kod(config.legit.template)}`);
  const odp = await message.channel.send(infoMsg(linie, { mentions: { users: [message.author.id] } })).catch(() => null);
  if (odp) setTimeout(() => odp.delete().catch(() => {}), config.legit.wrongDelete * 1000).unref?.();
}

// ───────────── wiadomości na kanale LC ─────────────
async function onMessage(message, { onLegit } = {}) {
  if (!message.guild || message.author.bot || message.channelId !== ids.channelId('legit')) return;
  const tresc = message.content || '';
  const staff = ids.isStaff(message.member);
  if (staff && config.legit.staffCanChat && !/^\+rep/i.test(tresc.trim())) return;
  if (naBlackliscie(message.author.id)) return podpowiedz(message, T().blacklisted, false);
  const lc = parse(tresc);
  if (!lc) return podpowiedz(message, T().wrong);
  if (lc.sellerId === message.author.id) return podpowiedz(message, T().self, false);
  await reaguj(message);
  const l = L();
  const dzien = dzisiaj();
  l.count += 1;
  l.days[dzien] = (l.days[dzien] || 0) + 1;
  const wpis = { ...lc, userId: message.author.id, messageId: message.id, at: ui.now(), ticketId: null };
  l.entries = [...l.entries, wpis].slice(-3000);
  let rekord = false;
  if (l.days[dzien] > l.record.n) {
    rekord = l.record.day !== dzien && l.record.n > 0; // ogłaszamy raz dziennie – gdy pierwszy raz bijemy poprzedni rekord
    l.record = { n: l.days[dzien], day: dzien };
  }
  zapisz();
  if (rekord) await message.channel.send(infoMsg(ui.quote(ui.e('fire'), ui.fill(T().record, { liczba: l.days[dzien] })))).catch(() => {});
  odswiezLicznik(message.channel);
  przyklejPanel(message.channel);
  for (const k of ['admin', 'stats', 'team', 'daily', 'settle']) registry.refreshSoon(message.client, k);
  if (onLegit) {
    const t = await onLegit(message.guild, message.author.id).catch((e) => console.error('⚠️ LC → ticket:', e.message));
    if (t?.id) {
      wpis.ticketId = t.id;
      zapisz();
    }
  }
  // LC poza ticketem też nabija rangi i rolę Klient
  if (!wpis.ticketId && wpis.kwota > 0) await require('../sales.js').syncRanks(message.guild, message.author.id).catch(() => {});
}

// usunięty LC (np. fałszywy) – zdejmujemy go z liczników
async function onDelete(message) {
  if (!message.guildId || message.channelId !== ids.channelId('legit')) return;
  const l = L();
  const i = l.entries.findIndex((x) => x.messageId === message.id);
  if (i < 0) return;
  const [x] = l.entries.splice(i, 1);
  l.count = Math.max(0, l.count - 1);
  const d = new Date(x.at * 1000).toLocaleDateString('sv-SE', { timeZone: config.timezone });
  if (l.days[d]) l.days[d] -= 1;
  zapisz();
  if (message.client) {
    counters.odswiez(message.client, 'legit');
    for (const k of ['admin', 'stats', 'team', 'daily', 'settle']) registry.refreshSoon(message.client, k);
  }
}

// ───────────── przyciski ─────────────
async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (akcja === 'wzor')
    return interaction.reply(
      ui.panel({
        title: 'Wzór Legit Checka',
        blocks: [wzorBlok()],
        ephemeral: true,
      }),
    );
  return null;
}

// /lc ustaw – ręczna zmiana licznika
async function ustawLicznik(guild, liczba) {
  L().count = Math.max(0, liczba);
  zapisz();
  counters.odswiez(guild.client, 'legit');
  await registry.refresh(guild.client, 'legit');
}

module.exports = { parse, buildLegitPanel, onMessage, onDelete, handle, ustawLicznik, odswiezLicznik, dzisiaj };
