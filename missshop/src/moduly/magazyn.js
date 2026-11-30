// 📦 MAGAZYN + AUTO-WYSYŁKA – kody / konta na stanie, wydawanie w DM po realizacji, ogłoszenie restocku
const config = require('../core/config');
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, ok, err, info, btn, L, k, SEP } = require('../ui/panel');
const m = require('../core/miejsca');
const u = require('../core/util');
const f = require('../core/formularz');

const db = store('magazyn', { items: {}, wydane: [] });

const produkt = (id) => config.items.find((x) => x.id === id) || null;
const magazynowe = () => config.items.filter((x) => x.stock);
const stan = (id) => (db.data.items[id] || []).length;

// zdejmuje n kodów ze stanu (najstarsze pierwsze)
function wydaj(id, n, komu) {
  const lista = db.data.items[id] || [];
  const kody = lista.splice(0, Math.max(0, n));
  db.data.items[id] = lista;
  if (kody.length) db.data.wydane.push({ id, ile: kody.length, komu, at: u.now() });
  db.data.wydane = db.data.wydane.slice(-500);
  db.save();
  return kody;
}

// wiadomość z produktem (DM albo awaryjnie w tickecie)
function kartaProduktu(item, kody) {
  return panel()
    .header('Twój produkt')
    .sep()
    .q(L('gift', `**Trzymaj swój produkt!** 🎁 ${k(item.name)}${kody.length > 1 ? ` • ${k(`${kody.length} szt.`)}` : ''}`))
    .q(kody.map((x) => L('lock', k(x))))
    .q(L('pin', '**Zapisz go** gdzieś __bezpiecznie__. Coś nie działa? __Pisz na ticket__, **ogarniemy**!'))
    .foot('Twój produkt');
}

function kartaRestock(item) {
  const role = m.rolaId('restock');
  return panel()
    .banner('restock')
    .allow({ roles: role ? [role] : [] })
    .header('Restock')
    .sep()
    .q(
      L('box', `**Restock wjechał!** 📦 **${u.clean(item.name, 80)}** znowu __dostępne__ – kto pierwszy, ten lepszy 🔥`),
      L('money', `**Cena:** ${k(u.money(item.price))}`),
      L('box', `**Na stanie:** ${k(`${stan(item.id)} szt.`)}`),
    )
    .q(L('arrow', '**Kliknij** __poniżej__ i **zgarniaj**, zanim zniknie!'), role ? `-# ${SEP} <@&${role}>` : null)
    .sep()
    .row(btn(`cn:buy:${item.cat.id}`, 'Kup teraz', 'cart'))
    .foot('Restock');
}

const opcjeMagazynu = () =>
  magazynowe()
    .slice(0, 25)
    .map((x) => ({ label: x.name, value: x.id, description: `${u.money(x.price)} • na stanie: ${stan(x.id)} szt.`, emoji: x.cat.emoji }));

module.exports = {
  id: 'mg',
  db,
  stan,
  wydaj,
  produkt,
  kartaProduktu,

  modals: {
    m: async (i) => {
      if (!m.isStaff(i.member)) return i.reply(err('Hola hola 😅 – to **tylko dla __administracji__**.'));
      const item = produkt(f.wybrane(i, 'produkt')[0]);
      if (!item) return i.reply(err('Ups, nie znalazłem tego produktu w __config.json__ 😅'));
      const nowe = f
        .tekst(i, 'kody')
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean);
      if (!nowe.length) return i.reply(err('Ups, coś tu nie gra 😅 – wklej __kody__, każdy w **osobnej linii**.'));
      const byloZero = stan(item.id) === 0;
      db.data.items[item.id] = [...(db.data.items[item.id] || []), ...nowe];
      db.save();
      require('./cennik').odswiez();
      if (byloZero) {
        for (const guild of client.guilds.cache.values()) {
          const ch = await m.kanal(guild, 'restock');
          if (ch) await ch.send(kartaRestock(item).msg()).catch((e) => console.error('Restock:', e.message));
        }
      }
      console.log(`📦 Magazyn: +${nowe.length} × ${item.name}`);
      return i.reply(ok(`Dorzucone ${k(`${nowe.length} szt.`)} do **${u.clean(item.name, 80)}** – na stanie jest teraz ${k(`${stan(item.id)} szt.`)} 📦${byloZero ? '\nRestock **ogłoszony** na kanale 🔥' : ''}`, 'Magazyn'));
    },
  },

  commands: {
    magazyn: async (i) => {
      if (!m.isStaff(i.member)) return i.reply(err('Hola hola 😅 – to **tylko dla __administracji__**.'));
      const sub = i.options.getSubcommand();
      if (sub === 'dodaj') {
        if (!magazynowe().length) return i.reply(info('Żaden produkt nie ma `"stock": true` w __config.json__ – ustaw to przy produktach z auto-wysyłką.'));
        return i.showModal(
          f.modal(
            'mg:m',
            '📦 Dodaj do magazynu',
            f.wybor('Produkt', 'produkt', opcjeMagazynu()),
            f.pole('Kody / konta (każde w osobnej linii)', 'kody', { dlugie: true, max: 4000, placeholder: 'XXXX-XXXX-XXXX\nlogin@mail.pl:haslo123' }),
          ),
        );
      }
      if (sub === 'stan') {
        return i.reply(
          panel()
            .header('Magazyn')
            .sep()
            .q(L('box', '**Stan** produktów z __auto-wysyłką__:'))
            .q(magazynowe().map((x) => `• ${x.cat.emoji} ${SEP} ${x.name} — ${stan(x.id) ? k(`${stan(x.id)} szt.`) : `${k('brak')} ❌`}`))
            .q(L('arrow', 'Dorzucasz kody przez **/magazyn dodaj** – restock __ogłosi się sam__!'))
            .foot('Magazyn')
            .eph(),
        );
      }
      if (sub === 'wyczysc') {
        const item = produkt(i.options.getString('produkt'));
        if (!item) return i.reply(err('Ups, nie znam takiego produktu 😅'));
        const ile = stan(item.id);
        db.data.items[item.id] = [];
        db.save();
        require('./cennik').odswiez();
        return i.reply(ok(`Wyczyszczono ${k(`${ile} szt.`)} z **${u.clean(item.name, 80)}**.`, 'Magazyn'));
      }
      return null;
    },
  },
  autocomplete: {
    magazyn: (i) => {
      const q = String(i.options.getFocused() || '').toLowerCase();
      return i.respond(
        magazynowe()
          .filter((x) => !q || x.name.toLowerCase().includes(q))
          .slice(0, 25)
          .map((x) => ({ name: `${x.name} (${stan(x.id)} szt.)`.slice(0, 100), value: x.id })),
      );
    },
  },
};
