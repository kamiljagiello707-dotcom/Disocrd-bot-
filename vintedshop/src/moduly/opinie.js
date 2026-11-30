// ⭐ OPINIE – panel ze średnią i rozkładem ocen (zawsze na dole), opinia ze zdjęciem zakupu,
// znaczek „zweryfikowany zakup”, licznik „opinie→N”
const config = require('../core/config');
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, btn, ok, err, L, k, EPH } = require('../ui/panel');
const m = require('../core/miejsca');
const u = require('../core/util');
const f = require('../core/formularz');
const { przeslane, pobierzZdjecia } = require('../core/pliki');
const { naDole, licznik } = require('../core/nadole');

const db = store('opinie', { counter: 0, list: [], cooldowns: {} });
const aktywne = () => db.data.list.filter((o) => !o.removed);
const pasek = (frac, len = 10) => {
  const n = Math.max(0, Math.min(len, Math.round((Number(frac) || 0) * len)));
  return '▰'.repeat(n) + '▱'.repeat(len - n);
};

function panelOpinii() {
  const list = aktywne();
  const n = list.length;
  const avg = n ? list.reduce((s, o) => s + o.rating, 0) / n : 0;
  const P = panel()
    .banner('reviews')
    .header('Wystaw opinię')
    .sep()
    .q(
      L('arrow', '**Wystawiając** nam __opinię__ dajesz **innym** znać, co Cię u nas **__zadowoliło__**.'),
      L('arrow', '**Będziemy super** __wdzięczni__ za każdą **__wystawioną__ opinię** – to buduje __zaufanie__ do naszego sklepu!'),
      L('camera', '**Pochwal się** zakupem – możesz dorzucić __zdjęcie__ tego, co **przyszło** 📸'),
    );
  if (n) {
    P.q(
      L('star', `**Średnia:** ${k(`${avg.toFixed(2)}/5`)} ${k(u.gwiazdki(avg))} • **Opinii:** ${k(n)}`),
      [5, 4, 3, 2, 1].map((r) => {
        const ile = list.filter((o) => o.rating === r).length;
        return `${k(`${r}★`)} ${pasek(ile / n, 12)} ${k(`${Math.round((ile / n) * 100)}%`)}`;
      }),
    );
  } else P.q(L('trophy', '**Jeszcze nikt** nie wystawił __opinii__ – **bądź pierwszy**! 🏆'));
  return P.q(L('arrow', '**Opinię** możesz napisać __klikając__ w przycisk **poniżej**.'))
    .sep()
    .row(btn('op:open', 'Kliknij, aby wystawić opinię!', 'pencil'))
    .foot('Opinie');
}

function kartaOpinii(o) {
  const P = panel()
    .header('Opinia')
    .sep()
    .section(
      [
        L('user', `**Autor:** <@${o.userId}>`),
        L('pencil', `**Opinia:** ${k(o.text)}`),
        L('tag', `**Produkt:** ${k(o.product)}`),
        L('star', `**Ocena:** ${k(u.gwiazdki(o.rating))}`),
        o.verified ? L('check', `**Zweryfikowany** __zakup__ ✅`) : null,
      ],
      o.avatar,
    );
  if (o.images?.length) P.sep().gallery(o.images.map((x) => `attachment://${x}`));
  return P.foot(`Opinia #${u.pad(o.num)}`);
}

module.exports = {
  id: 'op',
  db,
  panelOpinii,
  buttons: {
    open: (i) => {
      if (require('./blacklista').naBliscie(i.user.id)) return i.reply(err('Ojj, osoby z **__blacklisty__** nie wystawiają opinii ⛔'));
      const kupil = require('./klient').zakupy(i.user.id).length > 0;
      if (config.opinions?.onlyClients && !kupil) return i.reply(err('Opinię wystawia **osoba po zakupie** 🙂 Najpierw __upoluj__ coś w katalogu!'));
      const next = (db.data.cooldowns[i.user.id] || 0) + (config.opinions?.cooldownHours || 12) * 3600;
      if (u.now() < next) return i.reply(err(`Wolniej, wolniej 😄 Kolejną opinię wystawisz <t:${next}:R>.`, 'Opinie'));
      return i.showModal(
        f.modal(
          'op:m',
          '⭐ Wystaw opinię',
          f.wybor(
            'Ocena',
            'ocena',
            [5, 4, 3, 2, 1].map((n) => ({ label: `${u.gwiazdki(n)}  ${n}/5`, value: String(n), description: ['', 'Słabo', 'Może być', 'Dobrze', 'Bardzo dobrze', 'Sztos!'][n] })),
          ),
          f.pole('Co kupiłeś?', 'produkt', { placeholder: 'np. Nike Air Max 90', max: 80 }),
          f.pole('Twoja opinia', 'tresc', { dlugie: true, placeholder: 'Jak przebiegł zakup? Jak produkt? Jak wysyłka?', max: 600, min: 5 }),
          f.zdjecia('Zdjęcie zakupu (opcjonalnie)', 'zdjecia', { max: 3, opis: 'Pochwal się, co do Ciebie przyszło 📸' }),
        ),
      );
    },
  },
  modals: {
    m: async (i) => {
      await i.deferReply({ flags: EPH });
      const ch = (await m.kanal(i.guild, 'opinie')) || i.channel;
      const num = db.data.counter + 1;
      const { files } = await pobierzZdjecia(przeslane(i, 'zdjecia'), `opinia-${num}`, i.guild);
      const o = {
        num,
        userId: i.user.id,
        avatar: i.user.displayAvatarURL({ size: 256, extension: 'png' }),
        rating: Math.max(1, Math.min(5, Number(f.wybrane(i, 'ocena')[0]) || 5)),
        product: f.tekst(i, 'produkt'),
        text: f.tekst(i, 'tresc'),
        images: files.map((x) => x.name),
        verified: require('./klient').zakupy(i.user.id).length > 0,
        at: u.now(),
      };
      const P = kartaOpinii(o).msg();
      const msg = await ch.send({ ...P, files: [...P.files, ...files] }).catch((e) => e);
      if (msg instanceof Error) return i.editReply(err('Ups, **coś się wysypało** 😬 Spróbuj __za chwilę__, a jak dalej nie działa – pisz na ticket.'));
      db.data.counter = num;
      Object.assign(o, { channelId: ch.id, messageId: msg.id });
      db.data.list.push(o);
      db.data.cooldowns[i.user.id] = u.now();
      db.save();
      msg.react('💙').catch(() => {});
      naDole(ch, () => panelOpinii().msg(), '"custom_id":"op:open"', 1500);
      licznik(ch, aktywne().length);
      console.log(`⭐ Opinia #${u.pad(num)} od ${i.user.username} (${o.rating}/5)`);
      return i.editReply(ok('**Dzięki wielkie** za __opinię__! 💙 To dla nas **serio dużo** znaczy.', 'Opinie'));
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
        naDole(ch, () => panelOpinii().msg(), '"custom_id":"op:open"', 500);
        licznik(ch, aktywne().length);
      }
      return i.reply(ok(`Usunięto opinię ${k(`#${u.pad(o.num)}`)} od <@${o.userId}>.`, 'Opinie'));
    },
  },
};
