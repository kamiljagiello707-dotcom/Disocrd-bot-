// ⛔ BLACKLISTA – wpis na stałe albo na czas, dowody, PV, blokada ticketów / opinii / konkursów,
// przycisk „Sprawdź osobę” (blacklista + zgłoszenia oszustów)
const config = require('../core/config');
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, btn, link, ok, err, L, k, EPH } = require('../ui/panel');
const m = require('../core/miejsca');
const u = require('../core/util');
const f = require('../core/formularz');
const { przeslane, pobierzZdjecia } = require('../core/pliki');
const { naDole } = require('../core/nadole');
const { nazwa } = require('../ui/stylize');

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
  const P = panel()
    .header(b.removed ? 'Blacklista zdjęta' : `Blacklista #${u.pad(b.num)}`, b.removed ? 'check' : 'ban')
    .sep()
    .section([L('user', `**Osoba:** <@${b.userId}> (${k(b.tag)})`), L('search', `**ID:** ${k(b.userId)}`)], b.avatar)
    .sep()
    .q(
      L('pencil', `**Powód:** ${k(b.reason)}`),
      L('clock', `**Do kiedy:** ${b.until ? `<t:${b.until}:F> (<t:${b.until}:R>)` : k('na zawsze')}`),
      L('shield', `**Dodał(a):** <@${b.by}> • <t:${b.at}:D>`),
    );
  if (b.removed) P.q(L('check', `**Zdjęta:** ${b.removedBy === 'system' ? k('automatycznie – minął czas') : `<@${b.removedBy}>`} • <t:${b.removedAt}:R>${b.removedReason ? ` • ${k(b.removedReason)}` : ''}`));
  else P.q(L('ban', 'Osoba z __blacklisty__ **nie otworzy** ticketu, **nie wystawi** opinii i nie weźmie udziału w __konkursach__.'));
  if (b.proofs?.length) P.sep().gallery(b.proofs.map((x) => `attachment://${x}`));
  return P.foot('Blacklista');
}

function panelBlacklisty() {
  return panel()
    .banner('blacklist')
    .header('Blacklista')
    .sep()
    .q(L('ban', '**Trafiają tu** osoby, które __nie zapłaciły__, próbowały **oszukać** albo łamały __regulamin__.'), L('chart', `**Aktywne wpisy:** ${k(aktywne().length)}`))
    .q(L('arrow', '**Chcesz sprawdzić**, czy ktoś tu jest? Kliknij __poniżej__ – sprawdzimy też listę **oszustów** 🚨'))
    .sep()
    .row(btn('bl:check', 'Sprawdź osobę', 'search'))
    .foot('Blacklista');
}

// wspólne sprawdzanie: blacklista + zgłoszenia oszustów
function wynikSprawdzenia(userId, tekst) {
  const b = userId ? db.data.list[userId] : null;
  const bl = userId ? naBliscie(userId) : null;
  const zgl = require('./oszusci').szukaj(userId, tekst);
  const zle = bl || zgl.length;
  const P = panel(zle ? config.colors.err : config.colors.ok)
    .header('Wynik sprawdzenia')
    .sep()
    .q(userId ? L('user', `**Osoba:** <@${userId}> (${k(userId)})`) : L('search', `**Szukano:** ${k(tekst)}`))
    .q(
      bl
        ? L('ban', `**Jest na blackliście** ${k(`#${u.pad(bl.num)}`)} • ${bl.until ? `do <t:${bl.until}:f>` : k('na zawsze')} • ${k(bl.reason)}`)
        : b?.removed
          ? L('check', `**Nie ma** na blackliście (wpis ${k(`#${u.pad(b.num)}`)} zdjęty <t:${b.removedAt}:R>)`)
          : L('check', '**Nie ma** na __blackliście__'),
      zgl.length ? [L('siren', `**Zgłoszenia oszustwa:** ${k(zgl.length)}`), ...zgl.slice(0, 5).map((r) => `• ${L('pin', `${k(`#${u.pad(r.num)}`)}${r.loss ? ` • strata ${k(r.loss)}` : ''} • <t:${r.at}:d>`)}`)] : L('check', '**Brak** zgłoszeń __oszustwa__'),
    )
    .q(L(zle ? 'warn' : 'info', zle ? '**Uważaj** na tę osobę!' : 'Brak wpisów to **nie gwarancja** – i tak __uważaj__ 😉'));
  return P.foot('Sprawdź Osobę').eph();
}

async function zdejmij(guild, b, byId, reason) {
  Object.assign(b, { removed: true, removedBy: byId, removedAt: u.now(), removedReason: reason || '' });
  db.save();
  const ch = await client.channels.fetch(b.channelId).catch(() => null);
  if (ch) await ch.messages.edit(b.messageId, kartaWpisu(b).edit()).catch(() => {});
  const role = m.rolaId('blacklista');
  const member = role && (await guild?.members.fetch(b.userId).catch(() => null));
  if (member) await member.roles.remove(role).catch(() => {});
  const user = await client.users.fetch(b.userId).catch(() => null);
  user?.send(panel().header('Blacklista zdjęta').sep().q(L('check', `**Hejka!** Zdjęliśmy Cię z __blacklisty__ **${nazwa()}™** – możesz znowu **robić zakupy** 🛍️`)).foot('Blacklista').msg()).catch(() => {});
}

async function sprawdzWygasle() {
  for (const b of Object.values(db.data.list)) if (!b.removed && b.until && b.until <= u.now()) await zdejmij(client.guilds.cache.get(b.guildId), b, 'system', 'Minął czas blacklisty');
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
      const cyfry = tekst.replace(/\D/g, '');
      const id = user?.id || (u.isId(cyfry) ? cyfry : null);
      if (!id && tekst.length < 3) return i.reply(err('Ups, coś tu nie gra 😅 – wybierz __osobę__ albo wpisz ID / nick (min. **3 znaki**).'));
      return i.reply(wynikSprawdzenia(id, tekst));
    },
    m: async (i) => {
      if (!m.isStaff(i.member)) return i.reply(err('Hola hola 😅 – to **tylko dla __administracji__**.'));
      await i.deferReply({ flags: EPH });
      const userId = f.wybranaOsoba(i, 'osoba')?.id || f.tekst(i, 'id').replace(/\D/g, '');
      if (!u.isId(userId)) return i.editReply(err('Ups, coś tu nie gra 😅 – wybierz __osobę__ albo wpisz poprawne **ID**.'));
      if (userId === i.user.id) return i.editReply(err('Siebie **nie wpiszesz** na blacklistę 😅'));
      if (naBliscie(userId)) return i.editReply(err(`<@${userId}> **już jest** na __blackliście__.`));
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
      const P = kartaWpisu(b).msg();
      const msg = await ch.send({ ...P, files: [...P.files, ...files] }).catch((e) => e);
      if (msg instanceof Error) return i.editReply(err(`Ups, **coś się wysypało** 😬 ${k(msg.message)}`));
      db.data.counter = num;
      Object.assign(b, { channelId: ch.id, messageId: msg.id });
      db.data.list[userId] = b;
      db.save();
      naDole(ch, () => panelBlacklisty().msg(), '"custom_id":"bl:check"', 1500);
      const role = m.rolaId('blacklista');
      const member = role && (await i.guild.members.fetch(userId).catch(() => null));
      if (member) await member.roles.add(role).catch(() => {});
      const dm = await user
        ?.send(
          panel()
            .header('Blacklista')
            .sep()
            .q(
              L('ban', `Trafiłeś na __blacklistę__ **${nazwa()}™**.`),
              L('pencil', `**Powód:** ${k(b.reason)}`),
              L('clock', `**Do kiedy:** ${b.until ? `<t:${b.until}:F>` : k('na zawsze')}`),
              L('info', 'Myślisz, że to **pomyłka**? Napisz do __administracji__.'),
            )
            .foot('Blacklista')
            .msg(),
        )
        .then(() => true)
        .catch(() => false);
      console.log(`⛔ Blacklista #${u.pad(num)}: ${b.tag} (${userId})`);
      return i.editReply(ok(`<@${userId}> **trafił(a)** na __blacklistę__ ${k(`#${u.pad(num)}`)}.${dm ? '' : `\n${L('bell', 'PV zablokowane – nie dostał(a) wiadomości.')}`}`, 'Blacklista', (X) => X.sep().row(link(msg.url, 'Zobacz wpis', 'ban'))));
    },
  },
  commands: {
    sprawdz: (i) => {
      const user = i.options.getUser('osoba');
      return i.reply(wynikSprawdzenia(user.id, user.username));
    },
    blacklista: async (i) => {
      if (!m.isStaff(i.member)) return i.reply(err('Hola hola 😅 – to **tylko dla __administracji__**.'));
      const sub = i.options.getSubcommand();
      if (sub === 'dodaj') return i.showModal(formularzDodaj());
      if (sub === 'usun') {
        const user = i.options.getUser('osoba');
        const b = naBliscie(user.id);
        if (!b) return i.reply(err(`<@${user.id}> **nie jest** na __blackliście__.`));
        await i.deferReply({ flags: EPH });
        await zdejmij(i.guild, b, i.user.id, i.options.getString('powod'));
        return i.editReply(ok(`Zdjęto <@${user.id}> z __blacklisty__ ${k(`#${u.pad(b.num)}`)} ✅`, 'Blacklista'));
      }
      return null;
    },
  },
};
