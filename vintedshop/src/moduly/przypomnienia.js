// ⏰ PRZYPOMNIENIA – z ustawień ticketu albo komendą /przypomnij
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, ok, err, L, k } = require('../ui/panel');
const m = require('../core/miejsca');
const u = require('../core/util');

const db = store('przypomnienia', { list: [] });

function dodaj({ channelId, at, text, by, ping = [] }) {
  const r = { id: u.shortId(), channelId, at, text: u.clean(text, 300), by, ping: [...new Set(ping)], createdAt: u.now() };
  db.data.list.push(r);
  db.save();
  return r;
}

async function sprawdz() {
  const due = db.data.list.filter((r) => r.at <= Date.now());
  if (!due.length) return;
  db.data.list = db.data.list.filter((r) => r.at > Date.now());
  db.save();
  for (const r of due) {
    const P = panel()
      .allow({ users: r.ping })
      .header('Przypomnienie')
      .sep()
      .q(L('clock', `${r.ping.map((x) => `<@${x}>`).join(' ')} **Przypominajka!** ⏰ ${k(r.text)}`), L('user', `**Ustawił(a):** <@${r.by}> • <t:${r.createdAt}:R>`))
      .foot('Przypomnienia');
    const ch = await client.channels.fetch(r.channelId).catch(() => null);
    if (ch) await ch.send(P.msg()).catch(() => {});
    else (await client.users.fetch(r.by).catch(() => null))?.send(P.msg()).catch(() => {});
  }
}

module.exports = {
  id: 'pr',
  db,
  dodaj,
  sprawdz,
  commands: {
    przypomnij: (i) => {
      if (!m.isStaff(i.member)) return i.reply(err('Hola hola 😅 – to **tylko dla __administracji__**.'));
      const ms = u.parseDuration(i.options.getString('za'));
      if (!ms || ms < 60000 || ms > 30 * 86400000) return i.reply(err('Ups, coś tu nie gra 😅 – czas wpisz jak __30m__, __2h__ albo __1d 12h__.'));
      const osoba = i.options.getUser('osoba');
      const r = dodaj({ channelId: i.channelId, at: Date.now() + ms, text: i.options.getString('tresc'), by: i.user.id, ping: [i.user.id, ...(osoba ? [osoba.id] : [])] });
      return i.reply(ok(`Przypomnę __tutaj__ <t:${Math.floor(r.at / 1000)}:R>: ${k(r.text)} ⏰`, 'Przypomnienie'));
    },
  },
};
