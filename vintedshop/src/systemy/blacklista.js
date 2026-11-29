// ⛔ BLACKLISTA – wpis na stałe albo na czas, dowody, blokada ticketów i opinii, sprawdzanie osoby
const config = require('../../config');
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, btn, ok, okLink, err, C, EPH } = require('../core/ui');
const m = require('../core/miejsca');
const u = require('../core/util');
const f = require('../core/formularz');
const { przeslane, pobierzZdjecia } = require('../core/pliki');
const { naDole } = require('../core/nadole');

const db = store('blacklista', { counter: 0, list: {} });

const CZAS = [
  { label: 'Na zawsze', value: '0', emoji: '♾️' },
  { label: '7 dni', value: '7', emoji: '📅' },
  { label: '14 dni', value: '14', emoji: '📅' },
  { label: '30 dni', value: '30', emoji: '📅' },
  { label: '90 dni', value: '90', emoji: '📅' },
];

function naBliscie(userId) {
  const b = db.data.list[userId];
  if (!b || b.removed) return null;
  if (b.until && b.until <= u.now()) return null;
  return b;
}
const aktywne = () => Object.values(db.data.list).filter((b) => naBliscie(b.userId));

function kartaWpisu(b) {
  const zdjeta = b.removed;
  const P = panel(zdjeta ? C.dark : C.danger).section(
    [
      zdjeta ? `## ✅ Blacklista zdjęta︱#${u.pad(b.num)}` : `## ⛔ Blacklista︱#${u.pad(b.num)}`,
      `**Osoba:** <@${b.userId}> (\`${u.clean(b.tag, 40)}\`)`,
      `**ID:** \`${b.userId}\``,
    ],
    b.avatar,
  );
  P.sep().text(
    '**📄 Powód:**',
    u.quote(b.reason, 800),
    `**⏳ Do kiedy:** ${b.until ? `<t:${b.until}:f> (<t:${b.until}:R>)` : 'na zawsze'}`,
    `**🛡️ Dodał(a):** <@${b.by}> • <t:${b.at}:d>`,
  );
  if (b.proofs?.length) P.gallery(b.proofs.map((x) => `attachment://${x}`));
  if (zdjeta) P.sep().text(`✅ **Zdjęta:** ${b.removedBy === 'system' ? 'automatycznie – minął czas' : `przez <@${b.removedBy}>`} <t:${b.removedAt}:R>${b.removedReason ? ` • ${u.clean(b.removedReason, 200)}` : ''}`);
  return P.text(zdjeta ? '-# Osoba może znowu korzystać ze sklepu' : '-# ⛔ Osoba z blacklisty nie może otwierać ticketów ani wystawiać opinii');
}

function panelBlacklisty() {
  const n = aktywne().length;
  return panel(C.danger)
    .banner('blacklista')
    .title('⛔', 'Blacklista', `${config.shopName} • osoby, z którymi nie handlujemy`)
    .sep()
    .text(
      'Trafiają tu osoby, które **nie zapłaciły**, próbowały **oszukać** albo łamały regulamin.',
      '🔍 Chcesz sprawdzić, czy ktoś tu jest? Kliknij przycisk – sprawdzimy też listę **oszustów** 🚨',
    )
    .text(`📊 **Aktywne wpisy:** ${n}`)
    .row(btn('bl:check', 'Sprawdź osobę', '🔍', 'Primary'))
    .foot('masz zastrzeżenia do wpisu? otwórz ticket');
}

// wspólne sprawdzanie osoby: blacklista + zgłoszenia oszustów
function wynikSprawdzenia(userId, tekst) {
  const b = userId ? db.data.list[userId] : null;
  const bl = userId ? naBliscie(userId) : null;
  const zgl = require('./oszusci').szukaj(userId, tekst);
  const P = panel(bl || zgl.length ? C.danger : C.ok).text(`### 🔍 Wynik sprawdzenia`, userId ? `**Osoba:** <@${userId}> (\`${userId}\`)` : `**Szukano:** \`${u.clean(tekst, 60)}\``);
  P.sep();
  if (bl) P.text(`⛔ **Jest na blackliście** (#${u.pad(bl.num)}) ${bl.until ? `do <t:${bl.until}:f>` : 'na zawsze'}`, u.quote(bl.reason, 300));
  else if (b?.removed) P.text(`✅ Nie ma na blackliście (wpis #${u.pad(b.num)} został zdjęty <t:${b.removedAt}:R>)`);
  else P.text('✅ Nie ma na blackliście');
  if (zgl.length) {
    P.text(
      `🚨 **Zgłoszenia oszustwa: ${zgl.length}**`,
      zgl.slice(0, 5).map((r) => `• #${u.pad(r.num)} • ${r.loss ? `strata ${u.clean(r.loss, 20)} • ` : ''}<t:${r.at}:d>${r.publicMsg ? ` • [zobacz](https://discord.com/channels/${r.guildId}/${r.publicMsg.channelId}/${r.publicMsg.messageId})` : ''}`),
    );
  } else P.text('✅ Brak zgłoszeń oszustwa');
  return P.text(bl || zgl.length ? '-# ⚠️ Uważaj na tę osobę' : '-# Brak wpisów nie daje 100% pewności – i tak uważaj 😉').eph();
}

async function zdejmij(guild, b, byId, reason) {
  b.removed = true;
  b.removedBy = byId;
  b.removedAt = u.now();
  b.removedReason = reason || '';
  db.save();
  const ch = await client.channels.fetch(b.channelId).catch(() => null);
  if (ch) await ch.messages.edit(b.messageId, kartaWpisu(b).edit()).catch(() => {});
  const role = m.rolaId('blacklista');
  if (role) {
    const member = await guild?.members.fetch(b.userId).catch(() => null);
    if (member) await member.roles.remove(role).catch(() => {});
  }
  const user = await client.users.fetch(b.userId).catch(() => null);
  user
    ?.send(panel(C.ok).text('### ✅ Zdjęto Cię z blacklisty', `Możesz znowu korzystać ze sklepu **${config.shopName}**. Miłych zakupów! 🛍️`).foot('blacklista').msg())
    .catch(() => {});
}

// wygasłe wpisy czasowe (z harmonogramu)
async function sprawdzWygasle() {
  for (const b of Object.values(db.data.list)) {
    if (!b.removed && b.until && b.until <= u.now()) await zdejmij(client.guilds.cache.get(b.guildId), b, 'system', 'Minął czas blacklisty');
  }
}

const formularzDodaj = () =>
  f.modal(
    'bl:m',
    '⛔ Dodaj na blacklistę',
    f.osoba('Osoba z serwera', 'osoba', { opis: 'Albo wpisz ID poniżej, jeśli nie ma jej na serwerze' }),
    f.pole('ID osoby (jeśli nie ma na serwerze)', 'id', { max: 20, wymagane: false, placeholder: 'np. 123456789012345678' }),
    f.pole('Powód', 'powod', { dlugie: true, max: 600, placeholder: 'np. Nie zapłacił za zamówienie #0042' }),
    f.wybor('Na jak długo?', 'czas', CZAS),
    f.zdjecia('Dowody (opcjonalnie)', 'dowody', { max: 6 }),
  );

module.exports = {
  id: 'bl',
  db,
  naBliscie,
  panelBlacklisty,
  sprawdzWygasle,
  wynikSprawdzenia,

  buttons: {
    check: (i) =>
      i.showModal(
        f.modal('bl:checkm', '🔍 Sprawdź osobę', f.osoba('Osoba z serwera', 'osoba'), f.pole('…albo ID / nick / link Vinted', 'tekst', { max: 200, wymagane: false, placeholder: 'np. 123456789012345678 albo vinted.pl/member/…' })),
      ),
  },

  modals: {
    checkm: (i) => {
      const user = f.wybranaOsoba(i, 'osoba');
      const tekst = f.tekst(i, 'tekst');
      const id = user?.id || (u.isId(tekst.replace(/\D/g, '')) && tekst.replace(/\D/g, '').length >= 17 ? tekst.replace(/\D/g, '') : null);
      if (!id && tekst.length < 3) return i.reply(err('Wybierz osobę albo wpisz ID / nick (min. 3 znaki).'));
      return i.reply(wynikSprawdzenia(id, tekst));
    },
    m: async (i) => {
      if (!m.isStaff(i.member)) return i.reply(err('To może zrobić tylko obsługa sklepu.'));
      await i.deferReply({ flags: EPH });
      const userId = f.wybranaOsoba(i, 'osoba')?.id || f.tekst(i, 'id').replace(/\D/g, '');
      if (!u.isId(userId)) return i.editReply(err('Wybierz osobę albo wpisz poprawne ID.'));
      if (userId === i.user.id) return i.editReply(err('Siebie nie wpiszesz na blacklistę 😅'));
      if (naBliscie(userId)) return i.editReply(err(`<@${userId}> już jest na blackliście.`));
      const ch = (await m.kanal(i.guild, 'blacklista')) || i.channel;
      const user = await client.users.fetch(userId).catch(() => null);
      const num = db.data.counter + 1;
      const dni = Number(f.wybrane(i, 'czas')[0]) || 0;
      const { files } = await pobierzZdjecia(przeslane(i, 'dowody'), `blacklista-${num}`, i.guild);
      const b = {
        num,
        guildId: i.guildId,
        userId,
        tag: user?.username || 'nieznany',
        avatar: user?.displayAvatarURL({ size: 256, extension: 'png' }) || null,
        reason: f.tekst(i, 'powod'),
        until: dni ? u.now() + dni * 86400 : null,
        proofs: files.map((x) => x.name),
        by: i.user.id,
        at: u.now(),
      };
      const msg = await ch.send({ ...kartaWpisu(b).msg(), files }).catch((e) => e);
      if (msg instanceof Error) return i.editReply(err(`Nie udało się wysłać wpisu (\`${msg.message}\`).`));
      db.data.counter = num;
      b.channelId = ch.id;
      b.messageId = msg.id;
      db.data.list[userId] = b;
      db.save();
      naDole(ch, () => panelBlacklisty().msg(), '"custom_id":"bl:check"', 1500);
      const role = m.rolaId('blacklista');
      if (role) {
        const member = await i.guild.members.fetch(userId).catch(() => null);
        if (member) await member.roles.add(role).catch(() => {});
      }
      const dm = await user
        ?.send(
          panel(C.danger)
            .text(
              `### ⛔ Trafiłeś na blacklistę ${config.shopName}`,
              `**Powód:** ${u.clean(b.reason, 400)}`,
              `**Do kiedy:** ${b.until ? `<t:${b.until}:f>` : 'na zawsze'}`,
              '-# Nie możesz otwierać ticketów ani wystawiać opinii. Jeśli to pomyłka – napisz do administracji.',
            )
            .foot('blacklista')
            .msg(),
        )
        .then(() => true)
        .catch(() => false);
      console.log(`⛔ Blacklista #${u.pad(num)}: ${b.tag} (${userId})`);
      return i.editReply(okLink(`<@${userId}> trafił(a) na blacklistę (#${u.pad(num)}).${dm ? ' Dostał(a) PV z informacją.' : '\n-# Nie udało się wysłać PV (zablokowane wiadomości).'}`, 'Dodano na blacklistę', msg.url, 'Zobacz wpis', '⛔'));
    },
  },

  commands: {
    sprawdz: (i) => {
      const user = i.options.getUser('osoba');
      return i.reply(wynikSprawdzenia(user.id, user.username));
    },
    blacklista: async (i) => {
      const sub = i.options.getSubcommand();
      if (sub === 'sprawdz') {
        const user = i.options.getUser('osoba');
        return i.reply(wynikSprawdzenia(user.id, user.username));
      }
      if (!m.isStaff(i.member)) return i.reply(err('To może zrobić tylko obsługa sklepu.'));
      if (sub === 'dodaj') return i.showModal(formularzDodaj());
      if (sub === 'usun') {
        const user = i.options.getUser('osoba');
        const b = naBliscie(user.id);
        if (!b) return i.reply(err(`<@${user.id}> nie jest na blackliście.`));
        await i.deferReply({ flags: EPH });
        await zdejmij(i.guild, b, i.user.id, i.options.getString('powod'));
        return i.editReply(ok(`Zdjęto <@${user.id}> z blacklisty (#${u.pad(b.num)}).`));
      }
      return null;
    },
  },
};
