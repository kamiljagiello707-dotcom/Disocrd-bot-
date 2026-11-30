// 👤 PANEL KLIENTA – ile wydałem, historia zakupów, topka klientów (+ rola Klient po zakupie)
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, select, ok, err, L, k, ph, SEP } = require('../ui/panel');
const m = require('../core/miejsca');
const u = require('../core/util');

const db = store('zakupy', { counter: 0, list: [] });
const zakupy = (userId) => db.data.list.filter((z) => !z.removed && z.userId === userId).sort((a, b) => b.at - a.at);
const suma = (userId) => zakupy(userId).reduce((s, z) => s + z.amount, 0);

function topka() {
  const mapa = {};
  for (const z of db.data.list.filter((x) => !x.removed)) {
    mapa[z.userId] = mapa[z.userId] || { userId: z.userId, suma: 0, ile: 0 };
    mapa[z.userId].suma += z.amount;
    mapa[z.userId].ile += 1;
  }
  return Object.values(mapa).sort((a, b) => b.suma - a.suma);
}

async function dodajZakup(guild, { userId, amount, product, ticket, by }) {
  const z = { num: db.data.counter + 1, userId, amount, product: u.clean(product, 100), ticket: ticket || null, by, at: u.now() };
  db.data.counter = z.num;
  db.data.list.push(z);
  db.save();
  const rola = m.rolaId('klient');
  if (rola) {
    const member = await guild?.members.fetch(userId).catch(() => null);
    if (member) await member.roles.add(rola).catch(() => {});
  }
  return z;
}

function panelKlienta() {
  return panel()
    .banner('panel')
    .header('Panel klienta')
    .sep()
    .q(L('wallet', '**Ciekawi Cię** ile wydałeś **u nas** łącznie? Albo **chcesz zobaczyć** topkę **naszych** __najlepszych__ klientów?'))
    .q(L('arrow', '**Wybierz** interesującą Cię **opcję** __poniżej__!'))
    .sep()
    .row(
      select('kl:menu', ph('Wybierz opcję, którą jesteś zainteresowany...'), [
        { label: 'Ile wydałem?', value: 'wydane', description: 'Suma, ilość zamówień, miejsce w topce', emoji: 'wallet' },
        { label: 'Historia zakupów', value: 'historia', description: 'Twoje ostatnie zamówienia', emoji: 'box' },
        { label: 'Topka klientów', value: 'topka', description: 'Kto wydał u nas najwięcej', emoji: 'trophy' },
      ]),
    )
    .foot('Panel Klienta');
}

function widokWydane(user) {
  const lista = zakupy(user.id);
  const s = suma(user.id);
  const miejsce = topka().findIndex((x) => x.userId === user.id) + 1;
  return panel()
    .banner('panel')
    .header('Ile wydałeś')
    .sep()
    .section(
      lista.length
        ? [
            L('wallet', `**Łącznie** wydałeś __u nas__: ${k(u.money(s))}`),
            L('box', `**Zamówień:** ${k(lista.length)} • **Średnio:** ${k(u.money(s / lista.length))}`),
            L('trophy', `**Miejsce** w __topce__: ${k(`#${miejsce}`)}`),
            L('calendar', `**Pierwszy** zakup: <t:${lista.at(-1).at}:R>`),
          ]
        : [L('eyes', '**Jeszcze nic** u nas __nie kupiłeś__ 👀 Zerknij do cennika – **coś na pewno** wpadnie Ci w oko!')],
      user.displayAvatarURL({ size: 256, extension: 'png' }),
    )
    .foot('Panel Klienta');
}

function widokHistoria(user) {
  const lista = zakupy(user.id);
  const P = panel().banner('panel').header('Historia zakupów').sep();
  if (!lista.length) P.q(L('eyes', '**Pusto** tu jak w portfelu po Black Friday 😅 Twoje __zamówienia__ pojawią się **tutaj**.'));
  else {
    P.q(lista.slice(0, 10).map((z) => `• ${L('cart', `${z.product} — ${k(u.money(z.amount))} • <t:${z.at}:R>`)}`));
    if (lista.length > 10) P.q(`-# …i jeszcze ${lista.length - 10} starszych`);
  }
  return P.foot('Panel Klienta');
}

async function widokTopka(user) {
  const t = topka();
  const MEDALE = ['🥇', '🥈', '🥉'];
  const P = panel().banner('panel').header('Topka klientów').sep();
  if (!t.length) return P.q(L('trophy', '**Topka** jest jeszcze __pusta__ – możesz być **pierwszy**! 😎')).foot('Panel Klienta');
  const lider = await client.users.fetch(t[0].userId).catch(() => null);
  P.section(
    t.slice(0, 10).map((x, n) => `${MEDALE[n] || `\`${n + 1}.\``} ${SEP} <@${x.userId}> — ${k(u.money(x.suma))} • ${k(`${x.ile} ${u.plural(x.ile, 'zamówienie', 'zamówienia', 'zamówień')}`)}`),
    lider?.displayAvatarURL({ size: 256, extension: 'png' }),
  );
  const moje = t.findIndex((x) => x.userId === user.id) + 1;
  P.sep().q(L('user', moje ? `**Twoje** miejsce: ${k(`#${moje}`)} • ${k(u.money(t[moje - 1].suma))}` : '**Nie ma Cię** jeszcze w __topce__ – pierwszy zakup i **wbijasz**! 🚀'));
  return P.foot('Panel Klienta');
}

module.exports = {
  id: 'kl',
  db,
  dodajZakup,
  suma,
  panelKlienta,
  selects: {
    menu: async (i) => {
      i.message?.edit(panelKlienta().edit()).catch(() => {});
      const widok = { wydane: widokWydane, historia: widokHistoria, topka: widokTopka }[i.values[0]];
      return i.reply((await widok(i.user)).eph());
    },
  },
  commands: {
    zakup: async (i) => {
      if (!m.isStaff(i.member)) return i.reply(err('Hola hola 😅 – to **tylko dla __administracji__**.'));
      const sub = i.options.getSubcommand();
      if (sub === 'dodaj') {
        const user = i.options.getUser('klient');
        const amount = u.parseMoney(String(i.options.getNumber('kwota')));
        if (!amount) return i.reply(err('Ups, coś tu nie gra 😅 – kwota musi być __większa od zera__.'));
        const z = await dodajZakup(i.guild, { userId: user.id, amount, product: i.options.getString('produkt') || 'Zakup', by: i.user.id });
        require('./statystyki').dodaj('obrot', amount);
        return i.reply(ok(`Dodano zakup ${k(`#${u.pad(z.num)}`)} dla <@${user.id}> — ${k(u.money(amount))}`, 'Zakupy'));
      }
      if (sub === 'usun') {
        const z = db.data.list.find((x) => x.num === i.options.getInteger('numer') && !x.removed);
        if (!z) return i.reply(err('Ups, nie ma __zakupu__ o takim numerze 😅'));
        z.removed = true;
        db.save();
        return i.reply(ok(`Usunięto zakup ${k(`#${u.pad(z.num)}`)} (<@${z.userId}>, ${k(u.money(z.amount))}).`, 'Zakupy'));
      }
      return null;
    },
  },
};
