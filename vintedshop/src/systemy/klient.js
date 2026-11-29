// 👤 PANEL KLIENTA – zamówienia, wydatki, poziom lojalności i status aktywnych zamówień
const config = require('../../config');
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, select, ok, err, bar, C } = require('../core/ui');
const m = require('../core/miejsca');
const u = require('../core/util');

const db = store('zakupy', { counter: 0, list: [] });
const LVL = config.loyalty;

const zakupyUzytkownika = (userId) => db.data.list.filter((z) => z.userId === userId && !z.removed).sort((a, b) => b.at - a.at);
const suma = (userId) => zakupyUzytkownika(userId).reduce((s, z) => s + z.amount, 0);

function poziom(userId) {
  const s = suma(userId);
  let idx = 0;
  LVL.forEach((l, n) => {
    if (s >= l.min) idx = n;
  });
  const teraz = LVL[idx];
  const nastepny = LVL[idx + 1] || null;
  return {
    suma: s,
    teraz,
    nastepny,
    idx,
    brakuje: nastepny ? Math.max(0, nastepny.min - s) : 0,
    frac: nastepny ? (s - teraz.min) / (nastepny.min - teraz.min) : 1,
  };
}

// role: Klient + rola poziomu (niższe poziomy zdejmowane)
async function nadajRole(guild, userId) {
  const member = await guild?.members.fetch(userId).catch(() => null);
  if (!member) return;
  const klientRola = m.rolaId('klient');
  if (klientRola) await member.roles.add(klientRola).catch(() => {});
  const { idx } = poziom(userId);
  for (const [n, l] of LVL.entries()) {
    if (!u.isId(l.roleId)) continue;
    if (n === idx) await member.roles.add(l.roleId).catch(() => {});
    else if (member.roles.cache.has(l.roleId)) await member.roles.remove(l.roleId).catch(() => {});
  }
}

async function dodajZakup(guild, { userId, amount, product, ticket, by }) {
  const przed = poziom(userId).idx;
  db.data.counter += 1;
  const z = { num: db.data.counter, userId, amount, product: u.clean(product, 100), ticket: ticket || null, by, at: u.now() };
  db.data.list.push(z);
  db.save();
  await nadajRole(guild, userId);
  const po = poziom(userId);
  if (po.idx > przed) {
    const user = await client.users.fetch(userId).catch(() => null);
    user
      ?.send(
        panel(C.warn)
          .text(`## 🎖️ Nowy poziom: ${po.teraz.emoji} ${po.teraz.name}!`, `Gratulacje! Twoje zakupy w **${config.shopName}** to już **${u.money(po.suma)}**.`, po.teraz.perk ? `🎁 **Twój bonus:** ${po.teraz.perk}` : null)
          .foot('poziom lojalności')
          .msg(),
      )
      .catch(() => {});
  }
  return z;
}

// ── panel ──
function panelKlienta() {
  return panel(C.main)
    .banner('klient')
    .title('👤', 'Panel klienta', 'Twoje zakupy, poziom i paczki w jednym miejscu')
    .sep()
    .text(
      '📦 **Moje zamówienia** – historia zakupów',
      '💸 **Podsumowanie wydatków** – ile, kiedy, ile średnio',
      '🎖️ **Poziom lojalności** – im więcej kupujesz, tym większy rabat',
      '🔎 **Status zamówienia** – co się dzieje z Twoją paczką',
    )
    .sep()
    .text(`**🎖️ Poziomy:** ${LVL.map((l) => `${l.emoji} ${l.name}${l.min ? ` (${u.money(l.min)})` : ''}`).join(' • ')}`)
    .row(
      select('kl:menu', '👤 Co chcesz sprawdzić?', [
        { label: 'Moje zamówienia', value: 'zamowienia', description: 'Historia Twoich zakupów', emoji: '📦' },
        { label: 'Podsumowanie wydatków', value: 'wydatki', description: 'Ile wydałeś i kiedy', emoji: '💸' },
        { label: 'Poziom lojalności', value: 'poziom', description: 'Twój rabat i postęp', emoji: '🎖️' },
        { label: 'Status zamówienia', value: 'status', description: 'Gdzie jest Twoja paczka', emoji: '🔎' },
      ]),
    )
    .foot('odpowiedzi widzisz tylko Ty');
}

function widokZamowienia(user, obcy = false) {
  const lista = zakupyUzytkownika(user.id);
  const kat = m.kanalId('katalog');
  const P = panel(C.main).section(
    [`## 📦 ${obcy ? `Zamówienia: ${u.clean(user.username)}` : 'Twoje zamówienia'}`, `-# ${lista.length} ${u.plural(lista.length, 'zakup', 'zakupy', 'zakupów')} • razem ${u.money(suma(user.id))}`],
    user.displayAvatarURL({ size: 128, extension: 'png' }),
  );
  P.sep();
  if (!lista.length) P.text('Nie ma tu jeszcze żadnych zakupów 👀', kat ? `Zajrzyj do <#${kat}> – może coś wpadnie Ci w oko!` : null);
  else {
    P.text(lista.slice(0, 12).map((z) => `\`#${u.pad(z.num)}\` ${u.productEmoji(z.product)} **${u.clean(z.product, 60)}** — ${u.money(z.amount)} • <t:${z.at}:d>`));
    if (lista.length > 12) P.text(`-# …i jeszcze ${lista.length - 12} starszych`);
  }
  return P.foot(obcy ? 'widok dla obsługi' : 'widzisz tylko Ty');
}

function widokWydatki(user) {
  const lista = zakupyUzytkownika(user.id);
  const s = suma(user.id);
  const P = panel(C.main).section(['## 💸 Podsumowanie wydatków', `-# ${config.shopName}`], user.displayAvatarURL({ size: 128, extension: 'png' }));
  P.sep();
  if (!lista.length) return P.text('Jeszcze nic u nas nie kupiłeś – pierwszy zakup zawsze najlepszy 😉').foot('widzisz tylko Ty');
  const max = lista.reduce((a, b) => (b.amount > a.amount ? b : a));
  const d = new Date();
  const miesiac = Math.floor(new Date(d.getFullYear(), d.getMonth(), 1).getTime() / 1000);
  const tenMiesiac = lista.filter((z) => z.at >= miesiac).reduce((a, z) => a + z.amount, 0);
  P.text(
    `💰 **Razem:** ${u.money(s)}`,
    `🧾 **Zamówień:** ${lista.length}`,
    `📊 **Średnio:** ${u.money(s / lista.length)}`,
    `🏆 **Największy zakup:** ${u.money(max.amount)} – ${u.clean(max.product, 50)}`,
    `📅 **Ten miesiąc:** ${u.money(tenMiesiac)}`,
    `🕐 **Pierwszy zakup:** <t:${lista.at(-1).at}:D>`,
  );
  return P.foot('widzisz tylko Ty');
}

function widokPoziom(user) {
  const p = poziom(user.id);
  const P = panel(C.warn).section(
    [`## 🎖️ Poziom: ${p.teraz.emoji} ${p.teraz.name}`, p.teraz.perk ? `🎁 **Twój bonus:** ${p.teraz.perk}` : null, `-# Twoje zakupy: ${u.money(p.suma)}`],
    user.displayAvatarURL({ size: 128, extension: 'png' }),
  );
  P.sep();
  if (p.nastepny) P.text(`**Do ${p.nastepny.emoji} ${p.nastepny.name}:** ${bar(p.frac)} ${Math.floor(p.frac * 100)}%`, `Brakuje jeszcze **${u.money(p.brakuje)}** – ${p.nastepny.perk ? `potem: _${p.nastepny.perk}_` : ''}`);
  else P.text('💎 Masz najwyższy poziom – jesteś legendą sklepu! Dzięki 💙');
  P.sep();
  P.text(LVL.map((l, n) => `${n < p.idx ? '✅' : n === p.idx ? '➡️' : '🔒'} ${l.emoji} **${l.name}** — od ${u.money(l.min)}${l.perk && l.min ? ` • ${l.perk}` : ''}`));
  return P.foot('widzisz tylko Ty');
}

function widokStatus(user) {
  const tk = require('./tickety');
  const aktywne = Object.values(tk.db.data.tickets).filter((t) => !t.closed && t.ownerId === user.id && t.cat === 'zakup');
  const kat = m.kanalId('katalog');
  const P = panel(C.main).text('## 🔎 Twoje aktywne zamówienia');
  P.sep();
  if (!aktywne.length) return P.text('Nie masz teraz aktywnych zamówień.', kat ? `Chcesz coś kupić? 👉 <#${kat}>` : null).foot('widzisz tylko Ty');
  for (const t of aktywne.slice(0, 5)) {
    P.text(
      `**🎫 #${u.pad(t.num)}** • ${u.clean(t.product?.name || t.answers?.co || 'Zamówienie', 60)}${t.price ? ` • ${u.money(t.price)}` : ''}`,
      tk.osCzasu(t),
      `📍 ${tk.STATUS_TXT[t.status || 'zlozone']}`,
      t.tracking ? `🚚 ${t.carrierLabel} \`${u.clean(t.tracking, 40)}\`${t.trackUrl ? ` • [śledź](${t.trackUrl})` : ''}` : null,
      `💬 <#${t.channelId}>`,
    );
  }
  return P.foot('widzisz tylko Ty');
}

module.exports = {
  id: 'kl',
  db,
  poziom,
  dodajZakup,
  zakupyUzytkownika,
  panelKlienta,

  selects: {
    menu: (i) => {
      i.message?.edit(panelKlienta().edit()).catch(() => {});
      const v = i.values[0];
      const widok = { zamowienia: widokZamowienia, wydatki: widokWydatki, poziom: widokPoziom, status: widokStatus }[v];
      return i.reply(widok(i.user).eph());
    },
  },

  commands: {
    zakup: async (i) => {
      if (!m.isStaff(i.member)) return i.reply(err('To może zrobić tylko obsługa sklepu.'));
      const sub = i.options.getSubcommand();
      if (sub === 'dodaj') {
        const user = i.options.getUser('klient');
        const amount = u.parseMoney(String(i.options.getNumber('kwota')));
        if (!amount) return i.reply(err('Kwota musi być większa od zera.'));
        const z = await dodajZakup(i.guild, { userId: user.id, amount, product: i.options.getString('produkt') || 'Zakup', by: i.user.id });
        const lvl = poziom(user.id);
        return i.reply(ok(`Dodano zakup \`#${u.pad(z.num)}\` dla <@${user.id}>: **${u.clean(z.product)}** — ${u.money(amount)}\n🎖️ Poziom klienta: ${lvl.teraz.emoji} **${lvl.teraz.name}** (${u.money(lvl.suma)})`, 'Zakup zapisany'));
      }
      if (sub === 'usun') {
        const z = db.data.list.find((x) => x.num === i.options.getInteger('numer') && !x.removed);
        if (!z) return i.reply(err('Nie ma zakupu o takim numerze.'));
        z.removed = true;
        db.save();
        await nadajRole(i.guild, z.userId);
        return i.reply(ok(`Usunięto zakup \`#${u.pad(z.num)}\` (<@${z.userId}>, ${u.money(z.amount)}).`));
      }
      if (sub === 'historia') return i.reply(widokZamowienia(i.options.getUser('osoba'), true).eph());
      return null;
    },
  },
};
