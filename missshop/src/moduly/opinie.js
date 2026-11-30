// ⭐ OPINIE – panel „Wystaw opinię” (zawsze na dole), formularz z 3 ocenami, karta z awatarem,
// licznik w nazwie kanału („opinie→128”)
const config = require('../core/config');
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, btn, ok, err, L, k, EPH } = require('../ui/panel');
const m = require('../core/miejsca');
const u = require('../core/util');
const f = require('../core/formularz');
const { naDole, licznik } = require('../core/nadole');

const db = store('opinie', { counter: 0, list: [], cooldowns: {} });
const aktywne = () => db.data.list.filter((o) => !o.removed);
const srednia = (o) => (o.czas + o.przebieg + o.jakosc) / 3;

function panelOpinii() {
  const lista = aktywne();
  const avg = lista.length ? lista.reduce((s, o) => s + srednia(o), 0) / lista.length : 0;
  return panel()
    .banner('reviews')
    .header('Wystaw opinię')
    .sep()
    .q(
      L('arrow', '**Wystawiając** nam __opinię__ dajesz **innym** znać, co Cię u nas **__zadowoliło__**.'),
      L('arrow', '**Będziemy super** __wdzięczni__ za każdą **__wystawioną__ opinię** – to buduje __zaufanie__ do naszego sklepu!'),
      L('arrow', '**Opinię** możesz napisać __klikając__ w przycisk **poniżej**.'),
    )
    .q(L('star', `**Średnia** ocen: ${k(lista.length ? `${avg.toFixed(2)}/5` : 'jeszcze brak')} • **Opinii:** ${k(lista.length)}`))
    .sep()
    .row(btn('op:open', 'Kliknij, aby wystawić opinię!', 'pencil'))
    .foot('Opinie');
}

function kartaOpinii(o) {
  return panel()
    .banner('reviews')
    .header('Opinia')
    .sep()
    .section([L('user', `**Autor:** <@${o.userId}>`), L('pencil', `**Opinia:** ${k(o.tekst)}`), L('cart', `**Produkt:** ${k(o.produkt)}`)], o.avatar)
    .sep()
    .q(
      L('clock', `**Czas realizacji:** ${k(u.gwiazdki(o.czas))}`),
      L('chart', `**Przebieg transakcji:** ${k(u.gwiazdki(o.przebieg))}`),
      L('box', `**Jakość produktu:** ${k(u.gwiazdki(o.jakosc))}`),
    )
    .foot(`Opinia #${u.pad(o.num)}`);
}

const ocena = (nazwa, id) =>
  f.wybor(
    nazwa,
    id,
    [5, 4, 3, 2, 1].map((n) => ({ label: `${u.gwiazdki(n)}  ${n}/5`, value: String(n) })),
  );

module.exports = {
  id: 'op',
  db,
  panelOpinii,
  buttons: {
    open: (i) => {
      const next = (db.data.cooldowns[i.user.id] || 0) + (config.reviews?.cooldownHours || 12) * 3600;
      if (u.now() < next) return i.reply(err(`Wolniej, wolniej 😄 Kolejną opinię wystawisz <t:${next}:R>.`, 'Opinie'));
      return i.showModal(
        f.modal(
          'op:m',
          '⭐ Wystaw opinię',
          f.pole('Co kupiłeś?', 'produkt', { max: 80, placeholder: 'np. Nitro Gift 1M' }),
          f.pole('Twoja opinia', 'tekst', { dlugie: true, max: 400, min: 5, placeholder: 'np. Szybko, sprawnie, polecam! 🔥' }),
          ocena('Czas realizacji', 'czas'),
          ocena('Przebieg transakcji', 'przebieg'),
          ocena('Jakość produktu', 'jakosc'),
        ),
      );
    },
  },
  modals: {
    m: async (i) => {
      await i.deferReply({ flags: EPH });
      const n = (id) => Math.max(1, Math.min(5, Number(f.wybrane(i, id)[0]) || 5));
      const ch = (await m.kanal(i.guild, 'opinie')) || i.channel;
      const o = {
        num: db.data.counter + 1,
        userId: i.user.id,
        avatar: i.user.displayAvatarURL({ size: 256, extension: 'png' }),
        produkt: f.tekst(i, 'produkt'),
        tekst: f.tekst(i, 'tekst'),
        czas: n('czas'),
        przebieg: n('przebieg'),
        jakosc: n('jakosc'),
        at: u.now(),
      };
      const msg = await ch.send(kartaOpinii(o).msg()).catch((e) => e);
      if (msg instanceof Error) return i.editReply(err('Ups, **coś się wysypało** 😬 Spróbuj __za chwilę__, a jak dalej nie działa – pisz na ticket.'));
      db.data.counter = o.num;
      o.channelId = ch.id;
      o.messageId = msg.id;
      db.data.list.push(o);
      db.data.cooldowns[i.user.id] = u.now();
      db.save();
      msg.react('💜').catch(() => {});
      naDole(ch, () => panelOpinii().msg(), '"custom_id":"op:open"', 1500);
      licznik(ch, aktywne().length);
      require('./statystyki').dodaj('opinie');
      console.log(`⭐ Opinia #${u.pad(o.num)} od ${i.user.username}`);
      return i.editReply(ok('**Dzięki wielkie** za __opinię__! 🧡 To dla nas **serio dużo** znaczy.', 'Opinie'));
    },
  },
  commands: {
    opinia: async (i) => {
      if (!m.isStaff(i.member)) return i.reply(err('Hola hola 😅 – to **tylko dla __administracji__**.'));
      const o = db.data.list.find((x) => x.num === i.options.getInteger('numer') && !x.removed);
      if (!o) return i.reply(err('Ups, nie ma __opinii__ o takim numerze 😅'));
      o.removed = true;
      db.save();
      const ch = await client.channels.fetch(o.channelId).catch(() => null);
      if (ch) {
        await ch.messages.delete(o.messageId).catch(() => {});
        licznik(ch, aktywne().length);
      }
      return i.reply(ok(`Usunięto opinię ${k(`#${u.pad(o.num)}`)} od <@${o.userId}>.`, 'Opinie'));
    },
  },
};
