// ✅ LEGIT CHECK – kanał na „+rep …” (sprawdzanie wzoru, ✅, licznik w nazwie, panel ze wzorem na dole,
// auto-zamknięcie ticketu klienta) + panel „Czy jesteśmy LEGIT?” z reakcjami ✅ / ❌
const config = require('../core/config');
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, L, k } = require('../ui/panel');
const m = require('../core/miejsca');
const u = require('../core/util');
const { naDole, licznik } = require('../core/nadole');

const db = store('legit', { count: 0, reakcje: 0 });
const LG = config.legit || {};

function panelLegit() {
  return panel()
    .banner('vouch')
    .header('Legit check')
    .sep()
    .q(L('pencil', '**Wzór:**'), k(LG.template))
    .q(L('info', '**Przykład:**'), k(LG.example))
    .q(L('arrow', '**Wystaw** legit checka __po zakupie__ – to **buduje zaufanie** do sklepu 🧡'))
    .foot('Legit Check');
}

function panelReakcji() {
  return panel()
    .banner('legit')
    .header('Czy jesteśmy legit')
    .sep()
    .q(
      L('check', 'Uważasz, że **jesteśmy __LEGIT__**? Zostaw reakcję ✅ __pod__ **tą wiadomością!**'),
      L('cross', 'Twierdzisz, że __nie__ **jesteśmy __LEGIT__**? Zareaguj ❌ __pod__ **tą wiadomością!**'),
    )
    .q(L('arrow', `**Wystawienie** reakcji ❌ __bez dowodu__ skutkuje **natychmiastową przerwą na ${LG.punishDays || 7} dni**!`))
    .foot('Zaznacz Reakcje');
}

// „+rep @osoba … 25.00 PLN …”
const dobryWzor = (s) => /^\s*\+\s*rep\b/i.test(s) && /<@!?\d{17,20}>/.test(s) && /\d+([.,]\d{1,2})?\s*(pln|zł|zl)/i.test(s);

async function wiadomosc(msg) {
  if (msg.author.bot || msg.channelId !== m.kanalId('legit')) return;
  if (m.isStaff(msg.member) && !/^\s*\+\s*rep/i.test(msg.content || '')) return; // zespół może pisać normalnie
  // bez Message Content Intent treść jest pusta – wtedy przyjmujemy każdą wiadomość
  if (msg.content && !dobryWzor(msg.content)) {
    msg.delete().catch(() => {});
    const hint = await msg.channel
      .send(
        panel()
          .allow({ users: [msg.author.id] })
          .q(L('cross', `<@${msg.author.id}> Coś się **nie zgadza** we wzorze 🤔 Zerknij na __przykład__ i spróbuj jeszcze raz!`), k(LG.example))
          .msg(),
      )
      .catch(() => null);
    if (hint) setTimeout(() => hint.delete().catch(() => {}), 12000);
    return;
  }
  msg.react('✅').catch(() => {});
  db.data.count += 1;
  db.save();
  licznik(msg.channel, db.data.count);
  require('./statystyki').dodaj('lc');
  naDole(msg.channel, () => panelLegit().msg(), 'LEGIT CHECK', 2500);
  require('./tickety')
    .poLegicie(msg)
    .catch((e) => console.error('Auto-zamknięcie:', e.message));
}

// reakcje pod panelem „Czy jesteśmy LEGIT?”
async function reakcja(r, user, dodana) {
  if (user.bot) return;
  const p = m.getPanel('legitReakcje');
  if (!p || r.message.id !== p.messageId) return;
  if (r.partial) await r.fetch().catch(() => {});
  const emoji = r.emoji.name;
  if (emoji === '✅') {
    if (dodana) require('./statystyki').dodaj('reakcje');
    db.data.reakcje = Math.max(0, (r.count || 1) - 1);
    db.save();
    const ch = await client.channels.fetch(p.channelId).catch(() => null);
    licznik(ch, db.data.reakcje);
  }
  if (emoji === '❌' && dodana) {
    const guild = r.message.guild || (await client.channels.fetch(p.channelId).catch(() => null))?.guild;
    const log = await m.kanal(guild, 'logi');
    log
      ?.send(
        panel()
          .header('Legit reakcje')
          .sep()
          .q(L('cross', `<@${user.id}> (${k(user.username)}) **zareagował** ❌ pod __LEGIT__ – sprawdź, czy ma **dowody**.`), L('clock', `<t:${u.now()}:R>`))
          .foot('Logi')
          .msg(),
      )
      .catch(() => {});
  }
}

module.exports = { id: 'lg', db, panelLegit, panelReakcji, wiadomosc, reakcja, dobryWzor };
