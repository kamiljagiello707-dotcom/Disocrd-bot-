// ⏰ PRZYPOMNIENIA – ustawiane w tickecie (menu „Zarządzaj”) albo komendą /przypomnij
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, ok, err, C } = require('../core/ui');
const m = require('../core/miejsca');
const u = require('../core/util');

const db = store('przypomnienia', { list: [] });

function dodaj({ channelId, guildId, at, text, by, ping = [] }) {
  const r = { id: u.shortId(), channelId, guildId, at, text: u.clean(text, 300), by, ping: [...new Set(ping)], createdAt: u.now() };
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
    const ch = await client.channels.fetch(r.channelId).catch(() => null);
    const P = panel(C.warn)
      .allow({ users: r.ping })
      .text('### ⏰ Przypomnienie', `${r.ping.map((x) => `<@${x}>`).join(' ')} ${u.clean(r.text, 300)}`)
      .text(`-# ustawione przez <@${r.by}> <t:${r.createdAt}:R>`);
    if (ch) await ch.send(P.msg()).catch(() => {});
    else {
      // kanał zniknął (np. zamknięty ticket) – przypomnienie idzie na PV osoby, która je ustawiła
      const user = await client.users.fetch(r.by).catch(() => null);
      user?.send(P.msg()).catch(() => {});
    }
  }
}

module.exports = {
  id: 'pr',
  db,
  dodaj,
  sprawdz,
  commands: {
    przypomnij: async (i) => {
      if (!m.isStaff(i.member)) return i.reply(err('Przypomnienia ustawia obsługa sklepu.'));
      const ms = u.parseDuration(i.options.getString('za'));
      if (!ms || ms < 60000 || ms > 30 * 86400000) return i.reply(err('Podaj czas od 1 minuty do 30 dni, np. `30m`, `2h`, `1d 12h`.'));
      const osoba = i.options.getUser('osoba');
      const r = dodaj({
        channelId: i.channelId,
        guildId: i.guildId,
        at: Date.now() + ms,
        text: i.options.getString('tresc'),
        by: i.user.id,
        ping: [i.user.id, ...(osoba ? [osoba.id] : [])],
      });
      return i.reply(ok(`Przypomnę tutaj <t:${Math.floor(r.at / 1000)}:R>: _${r.text}_`, 'Przypomnienie ustawione'));
    },
  },
};
