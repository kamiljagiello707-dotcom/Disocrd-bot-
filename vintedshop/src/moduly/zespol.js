// 👥 NASZ ZESPÓŁ – lista ekipy + karta osoby (tickety, zrealizowane, obrót, ocena obsługi od klientów)
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, select, ok, err, L, D, k, ph, SEP } = require('../ui/panel');
const { e } = require('../ui/emoji');
const m = require('../core/miejsca');
const u = require('../core/util');

const db = store('zespol', { members: {} });
const lista = () => Object.values(db.data.members).sort((a, b) => a.od - b.od);

function staty(userId) {
  const tickety = Object.values(require('./tickety').db.data.tickets).filter((t) => t.claimedBy === userId);
  const zrealizowane = tickety.filter((t) => t.status === 'zrealizowane');
  const oceny = tickety.filter((t) => t.rating).map((t) => t.rating);
  return {
    tickety: tickety.length,
    zrealizowane: zrealizowane.length,
    obrot: zrealizowane.reduce((s, t) => s + (t.amount || 0), 0),
    ocen: oceny.length,
    srednia: oceny.length ? oceny.reduce((a, b) => a + b, 0) / oceny.length : 0,
  };
}

function panelZespolu() {
  const ekipa = lista();
  const P = panel()
    .banner('team')
    .header('Nasz zespół')
    .sep()
    .q(L('users', 'Ekipa, która ogarnia Twoje **zamówienia**.'));
  P.q(ekipa.map((x) => `<@${x.userId}>${SEP}${k(x.stanowisko)}`)).sep();
  P.row(
    ekipa.length
      ? select(
          'ze:view',
          ph('Wybierz osobę...', 'users'),
          ekipa.slice(0, 25).map((x) => ({ label: x.name, value: x.userId, description: x.stanowisko, emoji: x.emoji || 'user' })),
        )
      : select('ze:view', ph('Ekipa w drodze...', 'users'), [{ label: 'Brak osób', value: '0' }], { disabled: true }),
  );
  return P.foot('Nasz Zespół');
}

async function karta(userId) {
  const x = db.data.members[userId];
  const s = staty(userId);
  const user = await client.users.fetch(userId).catch(() => null);
  return panel()
    .header('Karta zespołu')
    .sep()
    .section(
      [D('Osoba', `<@${userId}>`), D('Stanowisko', k(x.stanowisko)), D('W zespole od', `<t:${x.od}:D>`)],
      user?.displayAvatarURL({ size: 256, extension: 'png' }),
    )
    .sep()
    .q(
      D('Tickety', k(s.tickety)),
      D('Zrealizowane', k(s.zrealizowane)),
      D('Obrót', k(u.money(s.obrot))),
      D('Ocena', s.ocen ? `${k(u.gwiazdki(s.srednia))} ${k(`${s.srednia.toFixed(2)}/5`)}` : k('brak ocen')),
    )
    .foot('Nasz Zespół');
}

// „01.11.2026” → UNIX
function data(str) {
  const d = /^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})$/.exec(String(str || '').trim());
  if (!d) return null;
  const t = new Date(Number(d[3]), Number(d[2]) - 1, Number(d[1]), 12).getTime();
  return Number.isFinite(t) ? Math.floor(t / 1000) : null;
}

module.exports = {
  id: 'ze',
  db,
  panelZespolu,
  selects: {
    view: async (i) => {
      i.message?.edit(panelZespolu().edit()).catch(() => {});
      if (!db.data.members[i.values[0]]) return i.reply(err('Tej osoby **już nie ma** w zespole'));
      return i.reply((await karta(i.values[0])).eph());
    },
  },
  commands: {
    zespol: async (i) => {
      if (!m.isAdmin(i.member)) return i.reply(err('Hola hola – to **tylko dla administracji**.'));
      const sub = i.options.getSubcommand();
      const user = i.options.getUser('osoba');
      if (sub === 'dodaj') {
        const odStr = i.options.getString('od');
        const od = odStr ? data(odStr) : u.now();
        if (!od) return i.reply(err('Ups, coś tu nie gra – datę wpisz jak 01.11.2026.'));
        const emoji = (i.options.getString('emoji') || '').trim();
        if (emoji && !/^<a?:\w+:\d+>$/.test(emoji) && !/^\p{Extended_Pictographic}/u.test(emoji)) return i.reply(err('Ups, coś tu nie gra – w polu emoji wklej **jedną emotkę**, np.'));
        const member = await i.guild.members.fetch(user.id).catch(() => null);
        db.data.members[user.id] = {
          userId: user.id,
          name: member?.displayName || user.globalName || user.username,
          stanowisko: i.options.getString('stanowisko'),
          emoji,
          od,
        };
        db.save();
        await m.refreshPanel('zespol', panelZespolu().edit());
        return i.reply(ok(`<@${user.id}> **wbił** do zespołu jako ${k(db.data.members[user.id].stanowisko)}`, 'Zespół'));
      }
      if (sub === 'usun') {
        if (!db.data.members[user.id]) return i.reply(err(`<@${user.id}> **nie jest** w zespole.`));
        delete db.data.members[user.id];
        db.save();
        await m.refreshPanel('zespol', panelZespolu().edit());
        return i.reply(ok(`<@${user.id}> **wyleciał** z zespołu.`, 'Zespół'));
      }
      return null;
    },
  },
};
