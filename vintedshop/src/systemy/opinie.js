// ⭐ OPINIE – panel ze średnią i rozkładem ocen (zawsze na dole), opinia ze zdjęciem zakupu
const config = require('../../config');
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, btn, ok, okLink, err, bar, stars, C, EPH } = require('../core/ui');
const m = require('../core/miejsca');
const u = require('../core/util');
const f = require('../core/formularz');
const { przeslane, pobierzZdjecia } = require('../core/pliki');
const { naDole, licznikWNazwie } = require('../core/nadole');

const db = store('opinie', { counter: 0, list: [], cooldowns: {} });
const aktywne = () => db.data.list.filter((o) => !o.removed);

function staty() {
  const list = aktywne();
  const n = list.length;
  const avg = n ? list.reduce((s, o) => s + o.rating, 0) / n : 0;
  const rozklad = [5, 4, 3, 2, 1].map((r) => ({ r, ile: list.filter((o) => o.rating === r).length }));
  return { n, avg, rozklad };
}

function panelOpinii() {
  const s = staty();
  const P = panel(C.warn).banner('opinie').title('⭐', 'Opinie', `${config.shopName} • Twoje zdanie pomaga innym kupującym`).sep();
  if (s.n) {
    P.text(`## ${s.avg.toFixed(2).replace('.', ',')} / 5 ${stars(s.avg)}`, `-# na podstawie **${s.n}** ${u.plural(s.n, 'opinii', 'opinii', 'opinii')}`);
    P.text(s.rozklad.map(({ r, ile }) => `\`${r}★\` ${bar(ile / s.n, 12)} **${Math.round((ile / s.n) * 100)}%**`));
  } else P.text('Jeszcze nikt nie wystawił opinii – **bądź pierwszy!** 🏆');
  return P.sep()
    .text('Kupiłeś coś u nas? Kliknij poniżej i napisz kilka słów – możesz dodać **zdjęcie zakupu** 📸')
    .row(btn('op:open', 'Wystaw opinię', '⭐', 'Success'))
    .foot(`jedna opinia co ${config.opinions.cooldownHours} h`);
}

function kartaOpinii(o) {
  const P = panel(C.warn).section(
    [`## ${stars(o.rating)}`, `**${u.clean(o.name, 40)}** • ${u.productEmoji(o.product)} ${u.clean(o.product, 80)}`, o.verified ? '-# ✅ Zweryfikowany zakup' : null],
    o.avatar,
  );
  P.sep().text(u.quote(o.text, 1200));
  if (o.images?.length) P.gallery(o.images.map((x) => `attachment://${x}`));
  return P.text(`-# 💬 Opinia #${u.pad(o.num)} • ${o.rating}/5 • <t:${o.at}:R>`);
}

module.exports = {
  id: 'op',
  db,
  staty,
  panelOpinii,

  buttons: {
    open: async (i) => {
      if (require('./blacklista').naBliscie(i.user.id)) return i.reply(err('Osoby z blacklisty nie mogą wystawiać opinii.'));
      const klient = require('./klient');
      const kupil = klient.zakupyUzytkownika(i.user.id).length > 0 || i.member.roles.cache.has(m.rolaId('klient') || '-');
      if (config.opinions.onlyClients && !kupil) return i.reply(err('Opinię może wystawić osoba, która coś u nas kupiła 🙂'));
      const last = db.data.cooldowns[i.user.id] || 0;
      const next = last + config.opinions.cooldownHours * 3600;
      if (u.now() < next) return i.reply(err(`Kolejną opinię wystawisz <t:${next}:R> ⏳`));
      return i.showModal(
        f.modal(
          'op:m',
          '⭐ Wystaw opinię',
          f.wybor(
            'Ocena',
            'ocena',
            [5, 4, 3, 2, 1].map((n) => ({ label: `${'⭐'.repeat(n)}  ${n}/5`, value: String(n), description: ['', 'Słabo', 'Może być', 'Dobrze', 'Bardzo dobrze', 'Rewelacja!'][n] })),
          ),
          f.pole('Co kupiłeś?', 'produkt', { placeholder: 'np. Nike Air Max 90', max: 80 }),
          f.pole('Twoja opinia', 'tresc', { dlugie: true, placeholder: 'Jak przebiegł zakup? Jak produkt? Jak wysyłka?', max: 1000, min: 10 }),
          f.zdjecia('Zdjęcie zakupu (opcjonalnie)', 'zdjecia', { max: 3, opis: 'Pochwal się, co do Ciebie przyszło 📸' }),
        ),
      );
    },
  },

  modals: {
    m: async (i) => {
      await i.deferReply({ flags: EPH });
      const last = db.data.cooldowns[i.user.id] || 0;
      if (u.now() < last + config.opinions.cooldownHours * 3600) return i.editReply(err('Już wystawiłeś opinię – dzięki! 💙'));
      const ch = (await m.kanal(i.guild, 'opinie')) || i.channel;
      const num = db.data.counter + 1;
      const { files } = await pobierzZdjecia(przeslane(i, 'zdjecia'), `opinia-${num}`, i.guild);
      const o = {
        num,
        userId: i.user.id,
        name: i.member?.displayName || i.user.globalName || i.user.username,
        avatar: i.user.displayAvatarURL({ size: 256, extension: 'png' }),
        rating: Math.max(1, Math.min(5, Number(f.wybrane(i, 'ocena')[0]) || 5)),
        product: f.tekst(i, 'produkt'),
        text: f.tekst(i, 'tresc'),
        images: files.map((x) => x.name),
        verified: require('./klient').zakupyUzytkownika(i.user.id).length > 0,
        at: u.now(),
      };
      const msg = await ch.send({ ...kartaOpinii(o).msg(), files }).catch((e) => e);
      if (msg instanceof Error) return i.editReply(err(`Nie udało się wysłać opinii (\`${msg.message}\`).`));
      db.data.counter = num;
      o.channelId = ch.id;
      o.messageId = msg.id;
      db.data.list.push(o);
      db.data.cooldowns[i.user.id] = u.now();
      db.save();
      msg.react('💙').catch(() => {});
      naDole(ch, () => panelOpinii().msg(), '"custom_id":"op:open"', 1500);
      if (config.opinions.counterInName) licznikWNazwie(ch, staty().n);
      console.log(`⭐ Opinia #${u.pad(num)} od ${i.user.username} (${o.rating}/5)`);
      return i.editReply(okLink('Dzięki wielkie za opinię! 💙 Bardzo nam to pomaga.', 'Opinia dodana', msg.url, 'Zobacz opinię', '⭐'));
    },
  },

  commands: {
    opinia: async (i) => {
      if (!m.isStaff(i.member)) return i.reply(err('To może zrobić tylko obsługa sklepu.'));
      const o = db.data.list.find((x) => x.num === i.options.getInteger('numer') && !x.removed);
      if (!o) return i.reply(err('Nie ma opinii o takim numerze.'));
      o.removed = true;
      db.save();
      const ch = await client.channels.fetch(o.channelId).catch(() => null);
      if (ch) {
        await ch.messages.delete(o.messageId).catch(() => {});
        naDole(ch, () => panelOpinii().msg(), '"custom_id":"op:open"', 500);
        if (config.opinions.counterInName) licznikWNazwie(ch, staty().n);
      }
      return i.reply(ok(`Usunięto opinię **#${u.pad(o.num)}** od <@${o.userId}>.`));
    },
  },
};
