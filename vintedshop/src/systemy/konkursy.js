// 🎉 KONKURSY – dołączanie jednym kliknięciem, automatyczne losowanie, reroll
const config = require('../../config');
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, btn, ok, okLink, err, info, C, EPH } = require('../core/ui');
const m = require('../core/miejsca');
const u = require('../core/util');
const f = require('../core/formularz');

const db = store('konkursy', { list: {} });

function karta(g) {
  const P = panel(g.ended ? C.dark : C.xmas)
    .banner('konkurs')
    .text(g.ended ? '# 🏁 KONKURS ZAKOŃCZONY' : '# 🎉 KONKURS', `## 🎁 ${u.clean(g.prize, 120)}`)
    .sep();
  if (g.desc) P.text(u.quote(g.desc, 600));
  P.text(
    `🏆 **Zwycięzców:** ${g.winners}`,
    g.ended ? `⏱️ **Zakończony:** <t:${g.endedAt || g.endsAt}:f>` : `⏳ **Koniec:** <t:${g.endsAt}:R> • <t:${g.endsAt}:f>`,
    `👥 **Uczestników:** ${g.users.length}`,
    `🎟️ **Organizator:** <@${g.by}>`,
  );
  if (g.ended) {
    P.sep().text(g.winnersIds?.length ? `### 🏆 Wygrywa: ${g.winnersIds.map((x) => `<@${x}>`).join(' ')}` : '### 😕 Brak uczestników – nikt nie wygrał');
  }
  P.row(btn(`gw:join:${g.id}`, g.ended ? 'Zakończony' : 'Dołącz / wypisz się', '🎉', 'Success', g.ended), btn(`gw:list:${g.id}`, 'Uczestnicy', '👥'));
  return P.foot(`konkurs #${g.id}`);
}

const losuj = (pula, n) => {
  const a = [...pula];
  for (let k = a.length - 1; k > 0; k--) {
    const j = Math.floor(Math.random() * (k + 1));
    [a[k], a[j]] = [a[j], a[k]];
  }
  return a.slice(0, n);
};

async function zakoncz(g, reroll = false) {
  const pula = reroll ? g.users.filter((x) => !(g.winnersIds || []).includes(x)) : g.users;
  g.ended = true;
  g.endedAt = Math.min(u.now(), Math.max(g.endsAt, g.createdAt || 0)) || u.now();
  g.winnersIds = losuj(pula, g.winners);
  db.save();
  const ch = await client.channels.fetch(g.channelId).catch(() => null);
  if (!ch) return g;
  await ch.messages.edit(g.messageId, karta(g).edit()).catch(() => {});
  if (g.winnersIds.length) {
    const tk = m.kanalId('tickety');
    await ch
      .send(
        panel(C.xmas)
          .allow({ users: g.winnersIds })
          .text(
            `## 🎉 ${reroll ? 'Nowe losowanie!' : 'Mamy zwycięzców!'}`,
            `Gratulacje ${g.winnersIds.map((x) => `<@${x}>`).join(' ')}! Wygrywasz **${u.clean(g.prize, 120)}** 🎁`,
            tk ? `Odbierz nagrodę w <#${tk}> (kategoria: Pytanie) – masz na to 48 h.` : null,
          )
          .foot(`konkurs #${g.id}`)
          .msg(),
      )
      .catch(() => {});
  }
  return g;
}

async function sprawdz() {
  for (const g of Object.values(db.data.list)) if (!g.ended && g.endsAt <= u.now()) await zakoncz(g).catch((e) => console.error('Konkurs:', e.message));
}

module.exports = {
  id: 'gw',
  db,
  sprawdz,
  buttons: {
    join: async (i, id) => {
      const g = db.data.list[id];
      if (!g || g.ended) return i.reply(info('Ten konkurs już się zakończył.'));
      if (require('./blacklista').naBliscie(i.user.id)) return i.reply(err('Osoby z blacklisty nie biorą udziału w konkursach.'));
      const jest = g.users.includes(i.user.id);
      g.users = jest ? g.users.filter((x) => x !== i.user.id) : [...g.users, i.user.id];
      db.save();
      await i.update(karta(g).edit());
      return i.followUp(jest ? info('Wypisano Cię z konkursu.') : ok(`Bierzesz udział! Losowanie <t:${g.endsAt}:R> 🍀`, 'Dołączono do konkursu'));
    },
    list: (i, id) => {
      const g = db.data.list[id];
      if (!g) return i.reply(err('Nie ma takiego konkursu.'));
      const lista = g.users.slice(0, 60).map((x) => `<@${x}>`).join(' ');
      return i.reply(panel(C.xmas).text(`### 👥 Uczestnicy (${g.users.length})`, lista || '_Jeszcze nikt – bądź pierwszy!_', g.users.length > 60 ? `-# …i ${g.users.length - 60} więcej` : null).eph());
    },
  },
  modals: {
    m: async (i) => {
      if (!m.isStaff(i.member)) return i.reply(err('Konkursy tworzy obsługa.'));
      const ms = u.parseDuration(f.tekst(i, 'czas'));
      if (!ms || ms < 60000) return i.reply(err('Zły czas – wpisz np. `1d 12h` albo `30m`.'));
      const winners = Math.max(1, Math.min(20, parseInt(f.tekst(i, 'ile'), 10) || 1));
      await i.deferReply({ flags: EPH });
      const ch = (await m.kanal(i.guild, 'konkursy')) || i.channel;
      const g = { id: u.shortId(), prize: f.tekst(i, 'nagroda'), desc: f.tekst(i, 'opis'), winners, endsAt: u.now() + Math.round(ms / 1000), users: [], by: i.user.id, channelId: ch.id, ended: false, createdAt: u.now() };
      const msg = await ch.send(karta(g).msg()).catch((e) => e);
      if (msg instanceof Error) return i.editReply(err(`Nie udało się wysłać konkursu (\`${msg.message}\`).`));
      g.messageId = msg.id;
      db.data.list[g.id] = g;
      db.save();
      return i.editReply(okLink(`**${u.clean(g.prize)}** – losowanie <t:${g.endsAt}:R>.`, 'Konkurs wystartował', msg.url, 'Zobacz konkurs', '🎉'));
    },
  },
  commands: {
    konkurs: async (i) => {
      if (!m.isStaff(i.member)) return i.reply(err('Konkursy tworzy obsługa.'));
      const sub = i.options.getSubcommand();
      if (sub === 'nowy') {
        return i.showModal(
          f.modal(
            'gw:m',
            '🎉 Nowy konkurs',
            f.pole('Nagroda', 'nagroda', { max: 100, placeholder: 'np. Bluza Nike Tech Fleece' }),
            f.pole('Opis (opcjonalnie)', 'opis', { dlugie: true, max: 500, wymagane: false, placeholder: 'Warunki, np. trzeba mieć rolę Klient' }),
            f.pole('Ilu zwycięzców?', 'ile', { max: 2, wartosc: '1' }),
            f.pole('Ile ma trwać?', 'czas', { max: 20, placeholder: 'np. 1d 12h, 3d, 30m' }),
          ),
        );
      }
      const g = db.data.list[String(i.options.getString('id') || '').toUpperCase()];
      if (!g) return i.reply(err('Nie ma konkursu o takim ID (jest w stopce konkursu).'));
      if (sub === 'zakoncz') {
        if (g.ended) return i.reply(info('Ten konkurs już się zakończył – użyj `/konkurs reroll`, żeby wylosować jeszcze raz.'));
        await zakoncz(g);
        return i.reply(ok(`Konkurs #${g.id} zakończony.`));
      }
      if (sub === 'reroll') {
        if (!g.ended) return i.reply(err('Konkurs jeszcze trwa.'));
        await zakoncz(g, true);
        return i.reply(ok(`Wylosowano ponownie: ${g.winnersIds.map((x) => `<@${x}>`).join(' ') || 'brak chętnych'}`));
      }
      return null;
    },
  },
};
