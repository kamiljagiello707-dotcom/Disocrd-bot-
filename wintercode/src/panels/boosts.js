// ❄️ WinterCode︲NAGRODY ZA BOOSTY – ktoś zboostuje serwer → podziękowanie na kanale boostów, ranga za boosta
// i jednorazowy kod rabatowy na PV. Koniec boosta = ranga znika (jak tak ustawisz). Wszystko ustawiasz w panelu
// „Ustawienia Bota” – bez wchodzenia na hosting. Stan boosterów w data/boosts.json (restart niczego nie dubluje).
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const settings = require('../settings.js');
const { log } = require('../logs.js');

const T = () => config.texts.boosts;
const S = () => settings.get('boost');
const D = () => db.load('boosts');
const zapisz = () => db.save('boosts');

const ce = (k) => {
  const v = ui.e(k);
  return /^<a?:\w+:\d+>$/.test(v) ? v : null;
};
const linia = (k, tekst) => (ce(k) ? ui.quote(ce(k), tekst) : `> ${tekst}`);
const wiersz = (etykieta, wartosc, k) => `> ${ce(k) ? `${ce(k)}${ui.sep()}` : ''}**${etykieta}:** ${wartosc}`;

const boostuje = (m) => Boolean(m?.premiumSinceTimestamp || m?.premiumSince);
const odKiedy = (m) => Math.floor((m?.premiumSinceTimestamp || new Date(m?.premiumSince || Date.now()).getTime()) / 1000);

// po starcie: obecni boosterzy trafiają do bazy po cichu (bez nagród) – żeby restart nie dziękował drugi raz
async function przygotuj(client) {
  const d = D();
  let zmiana = false;
  for (const g of client.guilds.cache.values()) {
    const lista = await g.members.fetch().catch(() => g.members.cache);
    for (const m of lista.values()) {
      if (!boostuje(m) || m.user?.bot || d.users[m.id]?.active) continue;
      d.users[m.id] = { ...(d.users[m.id] || {}), active: true, since: odKiedy(m), cicho: true };
      zmiana = true;
    }
  }
  if (zmiana) zapisz();
}

// zmiana członka: zaczął / skończył boostować (porównujemy z bazą, nie ze starym obiektem – ten bywa niepełny)
async function onMemberUpdate(stary, nowy) {
  if (!nowy || nowy.user?.bot) return null;
  const u = D().users[nowy.id];
  if (boostuje(nowy) && !u?.active) return start(nowy);
  if (!boostuje(nowy) && u?.active) return koniec(nowy);
  return null;
}

async function start(m) {
  const s = S();
  const d = D();
  const swiezy = ui.now() - odKiedy(m) <= (s.newMinutes ?? 15) * 60;
  d.users[m.id] = { ...(d.users[m.id] || {}), active: true, since: odKiedy(m), razy: (d.users[m.id]?.razy || 0) + 1, cicho: !swiezy };
  d.total = (d.total || 0) + 1;
  zapisz();
  if (s.enabled === false || !swiezy) return null; // stary boost (np. bot był wyłączony) – bez nagród
  const guild = m.guild;
  const nagrody = [];
  const rola = s.rola && ids.roleId(s.rola);
  if (rola && !m.roles?.cache?.has(rola)) {
    const ok = await m.roles.add(rola, 'Nagroda za boosta').then(() => true).catch((e) => console.error('⚠️ Ranga za boosta:', e.message));
    if (ok) nagrody.push(`<@&${rola}>`);
  }
  let kod = null;
  let dm = false;
  if (s.proc > 0) {
    const codes = require('./codes.js');
    kod = codes.generuj({ prefix: 'BOOST', proc: s.proc, godz: (s.dni || 30) * 24, owner: m.id, auto: 'boost' });
    dm = await m
      .send(codes.buildKodPv(kod, { title: T().dmTitle, zdanie: ui.fill(T().dmP1, { rabat: codes.rabatTxt(kod), marka: ui.marka() }), guildId: guild.id }))
      .then(() => true)
      .catch(() => false);
    nagrody.push(ui.code(`kod ${codes.rabatTxt(kod)} na PV`));
  }
  const chId = ids.channelId('boosts');
  const ch = chId && (await guild.channels.fetch(chId).catch(() => null));
  if (ch) {
    const linie = [
      linia('rocket', ui.fill(T().thanks, { user: `<@${m.id}>`, marka: ui.marka() })),
      '',
      wiersz('Boosty Serwera', ui.code(guild.premiumSubscriptionCount ?? '—'), 'rocket'),
      wiersz('Poziom Serwera', ui.code(guild.premiumTier ?? 0), 'chart'),
      nagrody.length ? wiersz('Nagroda', nagrody.join(' + '), 'gift') : null,
    ].filter((x) => x !== null);
    await ch.send(ui.maly(linie, { footer: T().title })).catch((e) => console.error('⚠️ Boosty (kanał):', e.message));
  }
  return log(guild, 'Nowy Boost', [
    ui.row(ui.e('user'), 'Kto', `<@${m.id}>`),
    ui.row(ui.e('rocket'), 'Boosty Serwera', ui.code(guild.premiumSubscriptionCount ?? '—')),
    ui.row(ui.e('gift'), 'Ranga', rola ? `<@&${rola}>` : ui.code('brak')),
    ui.row(ui.e('ticket'), 'Kod', kod ? ui.code(`${kod.kod} (${dm ? 'PV wysłane' : 'PV zablokowane'})`) : ui.code('brak')),
  ]).catch(() => {});
}

async function koniec(m) {
  const s = S();
  const d = D();
  d.users[m.id] = { ...(d.users[m.id] || {}), active: false, endedAt: ui.now() };
  zapisz();
  const rola = s.rola && ids.roleId(s.rola);
  const zabrana = Boolean(rola && s.zabierz !== false && m.roles?.cache?.has(rola) && (await m.roles.remove(rola, 'Koniec boosta').then(() => true).catch(() => false)));
  return log(m.guild, 'Koniec Boosta', [ui.row(ui.e('user'), 'Kto', `<@${m.id}>`), ui.row(ui.e('minus'), 'Ranga Zabrana', ui.code(zabrana ? 'tak' : 'nie'))]).catch(() => {});
}

module.exports = { przygotuj, onMemberUpdate, start, koniec };
