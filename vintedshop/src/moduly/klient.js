// 👤 PANEL KLIENTA – zamówienia, wydatki, poziom lojalności (rabaty), status paczek, topka klientów
const config = require('../core/config');
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, select, ok, err, L, D, k, ph, SEP } = require('../ui/panel');
const m = require('../core/miejsca');
const u = require('../core/util');

const db = store('zakupy', { counter: 0, list: [] });
const LVL = config.loyalty;
const zakupy = (userId) => db.data.list.filter((z) => z.userId === userId && !z.removed).sort((a, b) => b.at - a.at);
const suma = (userId) => zakupy(userId).reduce((s, z) => s + z.amount, 0);

function poziom(userId) {
  const s = suma(userId);
  let idx = 0;
  LVL.forEach((l, n) => {
    if (s >= l.min) idx = n;
  });
  const teraz = LVL[idx];
  const nastepny = LVL[idx + 1] || null;
  return { suma: s, teraz, nastepny, idx, brakuje: nastepny ? Math.max(0, nastepny.min - s) : 0, frac: nastepny ? (s - teraz.min) / (nastepny.min - teraz.min) : 1 };
}
function topka() {
  const mapa = {};
  for (const z of db.data.list.filter((x) => !x.removed)) {
    mapa[z.userId] = mapa[z.userId] || { userId: z.userId, suma: 0, ile: 0 };
    mapa[z.userId].suma += z.amount;
    mapa[z.userId].ile += 1;
  }
  return Object.values(mapa).sort((a, b) => b.suma - a.suma);
}
const pasek = (frac, len = 10) => {
  const n = Math.max(0, Math.min(len, Math.round((Number(frac) || 0) * len)));
  return '▰'.repeat(n) + '▱'.repeat(len - n);
};

async function dodajZakup(guild, { userId, amount, product, ticket, by }) {
  const przed = poziom(userId).idx;
  const z = { num: db.data.counter + 1, userId, amount, product: u.clean(product, 100), ticket: ticket || null, by, at: u.now() };
  db.data.counter = z.num;
  db.data.list.push(z);
  db.save();
  const rola = m.rolaId('klient');
  const member = await guild?.members.fetch(userId).catch(() => null);
  if (member && rola) await member.roles.add(rola).catch(() => {});
  const po = poziom(userId);
  if (po.idx > przed) {
    const user = await client.users.fetch(userId).catch(() => null);
    user
      ?.send(panel().header('Level up').sep().q(L('trophy', `**Level up!** Nowy poziom: ${k(po.teraz.name)}`), D('Bonus', k(po.teraz.perk))).foot('Panel Klienta').msg())
      .catch(() => {});
  }
  return z;
}

function panelKlienta() {
  return panel()
    .banner('panel')
    .header('Panel klienta')
    .sep()
    .q(L('wallet', 'Sprawdź swoje **zamówienia**, wydatki i poziom.'), L('trophy', 'Im więcej kupujesz, tym **większy rabat**.'))
    .sep()
    .row(
      select('kl:menu', ph('Wybierz opcję...'), [
        { label: 'Moje zamówienia', value: 'zamowienia', description: 'Historia Twoich zakupów', emoji: 'box' },
        { label: 'Ile wydałem?', value: 'wydatki', description: 'Suma, średnia, ten miesiąc', emoji: 'wallet' },
        { label: 'Mój poziom', value: 'poziom', description: 'Rabat i postęp do kolejnego', emoji: 'trophy' },
        { label: 'Gdzie moja paczka?', value: 'status', description: 'Status aktywnych zamówień', emoji: 'truck' },
        { label: 'Topka klientów', value: 'topka', description: 'Kto wydał u nas najwięcej', emoji: 'chart' },
      ]),
    )
    .foot('Panel Klienta');
}

const awatar = (user) => user.displayAvatarURL({ size: 256, extension: 'png' });

function widokZamowienia(user, obcy = false) {
  const lista = zakupy(user.id);
  const kat = m.kanalId('katalog');
  const P = panel().header(obcy ? `Zamówienia ${user.username}` : 'Twoje zamówienia').sep();
  P.section(
    lista.length
      ? [D('Zamówień', k(lista.length)), D('Razem', k(u.money(suma(user.id)))), '', ...lista.slice(0, 10).map((z) => `${z.product}${SEP}${k(u.money(z.amount))} <t:${z.at}:R>`)]
      : [L('eyes', `Na razie **pusto**.${kat ? ` Zajrzyj do <#${kat}>.` : ''}`)],
    awatar(user),
  );
  if (lista.length > 10) P.q(`-# …i jeszcze ${lista.length - 10} starszych`);
  return P.foot('Panel Klienta');
}

function widokWydatki(user) {
  const lista = zakupy(user.id);
  const s = suma(user.id);
  const P = panel().header('Ile wydałeś').sep();
  if (!lista.length) return P.section([L('eyes', 'Jeszcze **nic** u nas nie kupiłeś.')], awatar(user)).foot('Panel Klienta');
  const d = new Date();
  const miesiac = Math.floor(new Date(d.getFullYear(), d.getMonth(), 1).getTime() / 1000);
  const max = lista.reduce((a, b) => (b.amount > a.amount ? b : a));
  const miejsce = topka().findIndex((x) => x.userId === user.id) + 1;
  return P.section(
    [
      D('Łącznie', k(u.money(s))),
      D('Zamówień', k(lista.length)),
      D('Średnio', k(u.money(s / lista.length))),
      D('Największy zakup', k(u.money(max.amount))),
      D('Ten miesiąc', k(u.money(lista.filter((z) => z.at >= miesiac).reduce((a, z) => a + z.amount, 0)))),
      D('Miejsce w topce', k(`#${miejsce}`)),
    ],
    awatar(user),
  ).foot('Panel Klienta');
}

function widokPoziom(user) {
  const p = poziom(user.id);
  const P = panel()
    .header('Twój poziom')
    .sep()
    .section([D('Poziom', k(p.teraz.name)), D('Bonus', k(p.teraz.perk)), D('Twoje zakupy', k(u.money(p.suma)))], awatar(user))
    .sep();
  if (p.nastepny) P.q(D(`Do ${p.nastepny.name}`, `${k(`${pasek(p.frac)} ${Math.floor(p.frac * 100)}%`)} brakuje ${k(u.money(p.brakuje))}`));
  else P.q(L('crown', 'Masz **najwyższy** poziom!'));
  P.q(LVL.map((l, n) => `${n === p.idx ? `**${l.name}**` : l.name}${SEP}od ${k(u.money(l.min))}${n === p.idx ? ' ←' : ''}`));
  return P.foot('Panel Klienta');
}

function widokStatus(user) {
  const tk = require('./tickety');
  const aktywne = Object.values(tk.db.data.tickets).filter((t) => !t.closed && t.ownerId === user.id && t.cat === 'zakup');
  const P = panel().header('Gdzie moja paczka').sep();
  if (!aktywne.length) return P.q(L('eyes', 'Nie masz teraz **aktywnych** zamówień.')).foot('Panel Klienta');
  for (const t of aktywne.slice(0, 4)) {
    P.q(
      D('Ticket', `${k(`#${u.pad(t.num)}`)} ${k(t.product?.name || 'Zamówienie')} <#${t.channelId}>`),
      D('Status', tk.osCzasu(t)),
      t.tracking ? D('Przesyłka', `${k(`${t.carrierLabel} ${t.tracking}`)}${t.trackUrl ? ` [śledź](${t.trackUrl})` : ''}`) : null,
    );
  }
  return P.foot('Panel Klienta');
}

async function widokTopka(user) {
  const t = topka();
  const P = panel().header('Topka klientów').sep();
  if (!t.length) return P.q(L('trophy', 'Topka jest jeszcze **pusta**.')).foot('Panel Klienta');
  const lider = await client.users.fetch(t[0].userId).catch(() => null);
  P.section(
    t.slice(0, 10).map((x, n) => `**${n + 1}.** <@${x.userId}>${SEP}${k(u.money(x.suma))}`),
    lider?.displayAvatarURL({ size: 256, extension: 'png' }),
  );
  const moje = t.findIndex((x) => x.userId === user.id) + 1;
  P.sep().q(D('Twoje miejsce', moje ? k(`#${moje}`) : k('brak')));
  return P.foot('Panel Klienta');
}

module.exports = {
  id: 'kl',
  db,
  poziom,
  suma,
  dodajZakup,
  zakupy,
  panelKlienta,
  selects: {
    menu: async (i) => {
      i.message?.edit(panelKlienta().edit()).catch(() => {});
      const widok = { zamowienia: widokZamowienia, wydatki: widokWydatki, poziom: widokPoziom, status: widokStatus, topka: widokTopka }[i.values[0]];
      return i.reply((await widok(i.user)).eph());
    },
  },
  commands: {
    zakup: async (i) => {
      if (!m.isStaff(i.member)) return i.reply(err('Hola hola – to **tylko dla administracji**.'));
      const sub = i.options.getSubcommand();
      if (sub === 'dodaj') {
        const user = i.options.getUser('klient');
        const amount = u.parseMoney(String(i.options.getNumber('kwota')));
        if (!amount) return i.reply(err('Ups, coś tu nie gra – kwota musi być większa od zera.'));
        const z = await dodajZakup(i.guild, { userId: user.id, amount, product: i.options.getString('produkt') || 'Zakup', by: i.user.id });
        const lvl = poziom(user.id);
        return i.reply(ok(`Dodano zakup ${k(`#${u.pad(z.num)}`)} dla <@${user.id}> — ${k(u.money(amount))}\n${D('Poziom klienta', k(lvl.teraz.name))}`, 'Zakupy'));
      }
      if (sub === 'usun') {
        const z = db.data.list.find((x) => x.num === i.options.getInteger('numer') && !x.removed);
        if (!z) return i.reply(err('Ups, nie ma zakupu o takim numerze'));
        z.removed = true;
        db.save();
        return i.reply(ok(`Usunięto zakup ${k(`#${u.pad(z.num)}`)} (<@${z.userId}>, ${k(u.money(z.amount))}).`, 'Zakupy'));
      }
      if (sub === 'historia') return i.reply(widokZamowienia(i.options.getUser('osoba'), true).eph());
      return null;
    },
  },
};
