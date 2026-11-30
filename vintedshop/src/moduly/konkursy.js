// 🎉 KONKURSY – dołączanie jednym kliknięciem, wymagania (rola / min. wydane), losowanie, reroll
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, btn, ok, err, info, L, k, EPH } = require('../ui/panel');
const m = require('../core/miejsca');
const u = require('../core/util');

const db = store('konkursy', { list: {} });

function karta(g) {
  const ile = g.users.length;
  const wym = [g.rola ? `rola <@&${g.rola}>` : null, g.minWydane ? `wydane min. ${u.money(g.minWydane)}` : null].filter(Boolean);
  const P = panel()
    .banner('giveaway')
    .header(g.ended ? 'Konkurs zakończony' : 'Konkurs')
    .sep()
    .q(
      L('gift', `**Nagrodą** w __konkursie__ jest: ${k(g.nagroda)}`),
      L('users', `**Nagrodę** __może wygrać__: ${k(`${g.zwyciezcy} ${u.plural(g.zwyciezcy, 'osoba', 'osoby', 'osób')}`)}`),
      L('calendar', `**Koniec:** <t:${g.koniec}:R> (<t:${g.koniec}:F>)`),
      wym.length ? L('lock', `**Wymagania:** ${wym.join(' • ')}`) : L('unlock', `**Wymagania:** ${k('brak – wbija każdy!')}`),
      g.opis ? L('info', g.opis) : null,
    );
  if (g.ended) {
    P.q(
      g.wygrani?.length
        ? L('trophy', `**Mamy zwycięzców!** 🎉 Gratulacje dla ${g.wygrani.map((x) => `<@${x}>`).join(', ')} – __odbierzcie nagrodę__ na tickecie!`)
        : L('cross', 'Nikt się nie zapisał 😢 Następnym razem **wbijajcie**!'),
    );
  } else P.q(L('party', '**Wbijaj** do konkursu jednym __kliknięciem__ – im więcej osób, tym **większa zabawa**! 🎉'));
  return P.sep()
    .row(btn(`gw:join:${g.id}`, g.ended ? 'Konkurs zakończony' : 'Kliknij, aby dołączyć do konkursu!', 'gift', 'Secondary', g.ended))
    .row(btn(`gw:list:${g.id}`, `W konkursie ${g.ended ? 'wzięło' : 'bierze'} udział ${ile} ${u.plural(ile, 'osoba', 'osoby', 'osób')}!`, 'users'))
    .foot('Konkurs');
}

const losuj = (pula, n) => {
  const a = [...pula];
  for (let x = a.length - 1; x > 0; x--) {
    const j = Math.floor(Math.random() * (x + 1));
    [a[x], a[j]] = [a[j], a[x]];
  }
  return a.slice(0, n);
};

async function zakoncz(g, reroll = false) {
  const pula = reroll ? g.users.filter((x) => !(g.wygrani || []).includes(x)) : g.users;
  g.ended = true;
  if (g.koniec > u.now()) g.koniec = u.now();
  g.wygrani = losuj(pula, g.zwyciezcy);
  db.save();
  const ch = await client.channels.fetch(g.channelId).catch(() => null);
  if (!ch) return g;
  await ch.messages.edit(g.messageId, karta(g).edit()).catch(() => {});
  await ch
    .send(
      panel()
        .allow({ users: g.wygrani })
        .header(reroll ? 'Nowe losowanie' : 'Wyniki konkursu')
        .sep()
        .q(
          g.wygrani.length
            ? L('trophy', `**Mamy zwycięzców!** 🎉 Gratulacje dla ${g.wygrani.map((x) => `<@${x}>`).join(', ')} – __odbierzcie nagrodę__ na tickecie!`)
            : L('cross', 'Nikt się nie zapisał 😢 Następnym razem **wbijajcie**!'),
          L('gift', `**Nagroda:** ${k(g.nagroda)}`),
        )
        .foot('Konkurs')
        .msg(),
    )
    .catch(() => {});
  return g;
}

async function sprawdz() {
  for (const g of Object.values(db.data.list)) if (!g.ended && g.koniec <= u.now()) await zakoncz(g).catch((e) => console.error('Konkurs:', e.message));
}

module.exports = {
  id: 'gw',
  db,
  sprawdz,
  buttons: {
    join: async (i, id) => {
      const g = db.data.list[id];
      if (!g || g.ended) return i.reply(info('Ten konkurs **już się skończył** – wypatruj __kolejnego__! 👀', 'Konkurs'));
      const jest = g.users.includes(i.user.id);
      if (!jest && require('./blacklista').naBliscie(i.user.id)) return i.reply(err('Ojj, osoby z **__blacklisty__** nie biorą udziału w __konkursach__ ⛔', 'Konkurs'));
      if (!jest) {
        const brak = [];
        if (g.rola && !i.member.roles.cache.has(g.rola)) brak.push(`rola <@&${g.rola}>`);
        if (g.minWydane && require('./klient').suma(i.user.id) < g.minWydane) brak.push(`wydane min. ${k(u.money(g.minWydane))}`);
        if (brak.length) return i.reply(err(`Sorki, **nie spełniasz** jeszcze __wymagań__ 😕 Potrzebujesz: ${brak.join(' • ')}`, 'Konkurs'));
      }
      g.users = jest ? g.users.filter((x) => x !== i.user.id) : [...g.users, i.user.id];
      db.save();
      await i.update(karta(g).edit());
      return i.followUp(jest ? info('**Wypisałeś się** z konkursu. Zmienisz zdanie? Kliknij __jeszcze raz__!', 'Konkurs') : ok('**Jesteś w grze!** 🎉 Trzymamy kciuki 🤞', 'Konkurs'));
    },
    list: (i, id) => {
      const g = db.data.list[id];
      if (!g) return i.reply(err('Ups, nie ma takiego __konkursu__ 😅'));
      return i.reply(
        panel()
          .header('Uczestnicy')
          .sep()
          .q(L('users', `**Bierze udział:** ${k(g.users.length)}`), g.users.length ? g.users.slice(0, 60).map((x) => `<@${x}>`).join(' ') : L('eyes', '**Jeszcze nikt** – bądź __pierwszy__! 🚀'))
          .foot('Konkurs')
          .eph(),
      );
    },
  },
  commands: {
    konkurs: async (i) => {
      if (!m.isStaff(i.member)) return i.reply(err('Hola hola 😅 – to **tylko dla __administracji__**.'));
      const sub = i.options.getSubcommand();
      if (sub === 'start') {
        const ms = u.parseDuration(i.options.getString('czas'));
        if (!ms || ms < 60000) return i.reply(err('Ups, coś tu nie gra 😅 – czas wpisz jak __1d 12h__ albo __30m__.'));
        await i.deferReply({ flags: EPH });
        const ch = (await m.kanal(i.guild, 'konkursy')) || i.channel;
        const g = {
          id: u.shortId(),
          nagroda: i.options.getString('nagroda'),
          zwyciezcy: i.options.getInteger('zwyciezcy') || 1,
          opis: i.options.getString('opis') || '',
          rola: i.options.getRole('rola')?.id || null,
          minWydane: i.options.getNumber('min_wydane') || 0,
          koniec: u.now() + Math.round(ms / 1000),
          users: [],
          channelId: ch.id,
          by: i.user.id,
          ended: false,
        };
        const msg = await ch.send(karta(g).msg()).catch((e) => e);
        if (msg instanceof Error) return i.editReply(err('Ups, **coś się wysypało** 😬 Sprawdź, czy bot może __pisać__ na kanale konkursów.'));
        g.messageId = msg.id;
        db.data.list[g.id] = g;
        db.save();
        return i.editReply(ok(`Konkurs ${k(g.id)} **wystartował** 🎉 Losowanie <t:${g.koniec}:R>.`, 'Konkurs'));
      }
      const g = db.data.list[String(i.options.getString('id') || '').toUpperCase()];
      if (!g) return i.reply(err('Ups, nie ma __konkursu__ o takim ID 😅'));
      if (sub === 'zakoncz') {
        if (g.ended) return i.reply(info('Ten konkurs **już się skończył** – użyj __/konkurs reroll__.', 'Konkurs'));
        await zakoncz(g);
        return i.reply(ok(`Konkurs ${k(g.id)} **zakończony** 🏁`, 'Konkurs'));
      }
      if (sub === 'reroll') {
        if (!g.ended) return i.reply(err('Spokojnie, konkurs **jeszcze trwa** ⏳', 'Konkurs'));
        await zakoncz(g, true);
        return i.reply(ok(`**Nowe losowanie** zrobione 🎲 ${g.wygrani.map((x) => `<@${x}>`).join(', ') || 'brak chętnych'}`, 'Konkurs'));
      }
      return null;
    },
  },
};
