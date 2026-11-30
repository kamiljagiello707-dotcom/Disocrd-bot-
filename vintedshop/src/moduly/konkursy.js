// 🎉 KONKURSY – dołączanie jednym kliknięciem, wymagania (rola / min. wydane), losowanie, reroll
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, btn, ok, err, info, L, D, k, EPH } = require('../ui/panel');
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
      D('Nagroda', k(g.nagroda)),
      D('Zwycięzców', k(g.zwyciezcy)),
      D('Koniec', `<t:${g.koniec}:R>`),
      wym.length ? D('Wymagania', wym.join(' ')) : null,
      g.opis ? L('info', g.opis) : null,
    );
  if (g.ended) {
    P.q(
      g.wygrani?.length
        ? L('trophy', `**Wygrywa** ${g.wygrani.map((x) => `<@${x}>`).join(', ')} – odbierz nagrodę na tickecie.`)
        : L('cross', 'Nikt się nie zapisał.'),
    );
  }
  return P.sep()
    .row(btn(`gw:join:${g.id}`, g.ended ? 'Zakończony' : 'Dołącz', 'gift', 'Secondary', g.ended))
    .row(btn(`gw:list:${g.id}`, `Uczestnicy: ${ile}`, 'users'))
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
            ? L('trophy', `**Wygrywa** ${g.wygrani.map((x) => `<@${x}>`).join(', ')} – odbierz nagrodę na tickecie.`)
            : L('cross', 'Nikt się nie zapisał.'),
          D('Nagroda', `${k(g.nagroda)}`),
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
      if (!g || g.ended) return i.reply(info('Ten konkurs **już się skończył** – wypatruj kolejnego!', 'Konkurs'));
      const jest = g.users.includes(i.user.id);
      if (!jest && require('./blacklista').naBliscie(i.user.id)) return i.reply(err('Ojj, osoby z **blacklisty** nie biorą udziału w konkursach', 'Konkurs'));
      if (!jest) {
        const brak = [];
        if (g.rola && !i.member.roles.cache.has(g.rola)) brak.push(`rola <@&${g.rola}>`);
        if (g.minWydane && require('./klient').suma(i.user.id) < g.minWydane) brak.push(`wydane min. ${k(u.money(g.minWydane))}`);
        if (brak.length) return i.reply(err(`Sorki, **nie spełniasz** jeszcze wymagań. Potrzebujesz: ${brak.join(' • ')}`, 'Konkurs'));
      }
      g.users = jest ? g.users.filter((x) => x !== i.user.id) : [...g.users, i.user.id];
      db.save();
      await i.update(karta(g).edit());
      return i.followUp(jest ? info('**Wypisałeś się** z konkursu. Zmienisz zdanie? Kliknij jeszcze raz!', 'Konkurs') : ok('**Jesteś w grze!** Trzymamy kciuki', 'Konkurs'));
    },
    list: (i, id) => {
      const g = db.data.list[id];
      if (!g) return i.reply(err('Ups, nie ma takiego konkursu'));
      return i.reply(
        panel()
          .header('Uczestnicy')
          .sep()
          .q(D('Bierze udział', `${k(g.users.length)}`), g.users.length ? g.users.slice(0, 60).map((x) => `<@${x}>`).join(' ') : L('eyes', '**Jeszcze nikt** – bądź pierwszy!'))
          .foot('Konkurs')
          .eph(),
      );
    },
  },
  commands: {
    konkurs: async (i) => {
      if (!m.isStaff(i.member)) return i.reply(err('Hola hola – to **tylko dla administracji**.'));
      const sub = i.options.getSubcommand();
      if (sub === 'start') {
        const ms = u.parseDuration(i.options.getString('czas'));
        if (!ms || ms < 60000) return i.reply(err('Ups, coś tu nie gra – czas wpisz jak 1d 12h albo 30m.'));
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
        if (msg instanceof Error) return i.editReply(err('Ups, **coś się wysypało**. Sprawdź, czy bot może pisać na kanale konkursów.'));
        g.messageId = msg.id;
        db.data.list[g.id] = g;
        db.save();
        return i.editReply(ok(`Konkurs ${k(g.id)} **wystartował**. Losowanie <t:${g.koniec}:R>.`, 'Konkurs'));
      }
      const g = db.data.list[String(i.options.getString('id') || '').toUpperCase()];
      if (!g) return i.reply(err('Ups, nie ma konkursu o takim ID'));
      if (sub === 'zakoncz') {
        if (g.ended) return i.reply(info('Ten konkurs **już się skończył** – użyj /konkurs reroll.', 'Konkurs'));
        await zakoncz(g);
        return i.reply(ok(`Konkurs ${k(g.id)} **zakończony**`, 'Konkurs'));
      }
      if (sub === 'reroll') {
        if (!g.ended) return i.reply(err('Spokojnie, konkurs **jeszcze trwa**', 'Konkurs'));
        await zakoncz(g, true);
        return i.reply(ok(`**Nowe losowanie** zrobione ${g.wygrani.map((x) => `<@${x}>`).join(', ') || 'brak chętnych'}`, 'Konkurs'));
      }
      return null;
    },
  },
};
