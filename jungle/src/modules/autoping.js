// 🐒 JungleExchange︲AUTO PING: zaraz po „Wymiana Zrealizowana” klient dostaje ping na #legit·checki, #opinie·klientów, #zaznacz·reakcje i #czy·legit –
// od razu widzi, gdzie zostawić legit checka, wystawić opinię i zostawić reakcję. Ping znika po 1 s, więc na kanałach nic nie zostaje.
// Kanały i włącznik: Panel Ownera → Auto Ping (na start to, co w config.autoPing).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const ustawienia = require('../services/ustawienia.js');
const { pingnij, sprzatnij } = require('../services/ping.js');
const { log } = require('../logs.js');

const { e } = ui;
const A = config.autoPing;
const TX = config.texts.autoPing;
// kanały do wyboru: [{ key, icon, name: „Legit Checki” }]
const DO_WYBORU = Object.entries(A.pick).map(([key, icon]) => ({ key, icon, name: (config.categories.flatMap((k) => k.channels).find((c) => c.key === key)?.name || key).replace(/(^|\s)\S/g, (x) => x.toUpperCase()) }));
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj, TX.title);
const stan = (guildId) => ustawienia.wez(guildId, 'autoPing');
const sekund = () => ui.odm(A.seconds, 'sekundzie', 'sekundach', 'sekundach');

// ping na wszystkich wybranych kanałach naraz → na ilu się udało (osoby, która kanału nie widzi, tam nie pingujemy)
async function wyslij(guild, userId, klucze) {
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!member) return 0;
  const wynik = await Promise.all(
    klucze.map(async (key) => {
      const id = ids.channelId(guild.id, key);
      const ch = id && (await guild.channels.fetch(id).catch(() => null));
      if (!ch || ch.permissionsFor(member)?.has('ViewChannel') === false) return null;
      return pingnij(ch, { users: [userId] }, A.seconds * 1000);
    }),
  );
  return wynik.filter(Boolean).length;
}
// po „Wymiana Zrealizowana” (modules/tickets.js → zakoncz, leci raz na wymianę)
async function poWymianie(guild, userId) {
  const s = stan(guild.id);
  return s.on ? wyslij(guild, userId, s.channels) : 0;
}

// ───────────── PANEL OWNERA → AUTO PING ─────────────
function widok(guildId) {
  const s = stan(guildId);
  const gdzie = s.channels.map((k) => ids.channelMention(guildId, k)).join(' ');
  return ui.panel({
    title: TX.title,
    blocks: [
      ui.zaczepka(
        { body: ui.fill(TX.body, { time: sekund() }), cta: TX.cta }, 'dzwonek',
        ui.row('Status', ui.code(s.on ? 'Włączony' : 'Wyłączony'), e(s.on ? 'tak' : 'nie')),
        gdzie ? ui.row('Kanały', gdzie, e('hashtag')) : null,
      ),
    ],
    rows: [
      ui.select('ap:gdzie', TX.placeholder, DO_WYBORU.map((c) => ({ label: c.name, value: c.key, emoji: e(c.icon), default: s.channels.includes(c.key) })), { min: 1, max: DO_WYBORU.length }),
      ui.buttons(ui.button('ap:on', s.on ? 'Wyłącz' : 'Włącz', e(s.on ? 'nie' : 'tak')), ui.button('ap:test', 'Sprawdź Na Sobie', e('dzwonek'))),
    ],
    ephemeral: true,
    footer: config.texts.owner.title,
  });
}
async function handle(i) {
  if (!ids.isBoss(i.member)) return i.reply(ODP(config.texts.errors.noOwner, 'err'));
  const akcja = i.customId.split(':')[1];
  const s = stan(i.guildId);
  if (akcja === 'test') {
    await i.deferReply({ flags: ui.EPH });
    const n = await wyslij(i.guild, i.user.id, s.channels);
    return i.editReply(ui.forReply(n ? ODP(ui.fill(TX.sent, { n: ui.code(ui.odm(n, 'kanale', 'kanałach', 'kanałach')) })) : ODP(TX.none, 'err')));
  }
  if (akcja !== 'on' && akcja !== 'gdzie') return null;
  const nowe = akcja === 'on' ? { ...s, on: !s.on } : { ...s, channels: DO_WYBORU.map((c) => c.key).filter((k) => i.values.includes(k)) };
  await i.deferUpdate();
  await ustawienia.ustaw(i.guildId, 'autoPing', nowe);
  await i.editReply(ui.forEdit(widok(i.guildId)));
  return log(i.guild, 'serwer', TX.title, [ui.row('Status', ui.code(nowe.on ? 'Włączony' : 'Wyłączony'), e(nowe.on ? 'tak' : 'nie')), ui.row('Kanały', nowe.channels.map((k) => ids.channelMention(i.guildId, k)).join(' '), e('hashtag')), ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user: i.user });
}

module.exports = { name: 'auto ping', prefix: 'ap', handle, tick: sprzatnij, poWymianie, widok };
