// 🎮 TanieGierki︲ZESPÓŁ (Panel Admina → Zespół): Awansuj, Zdegraduj, Nadaj Rangę, Zabierz Rangę, Wyrzuć Z Teamu, Skład Zespołu.
// Awans na sprzedawcę sam zakłada limit w nicku „Nick [30]”, wyrzucenie zdejmuje wszystkie rangi zespołu i limit.
// Awanse lecą jako karta na #awanse (z awatarem), wszystko trafia do logów teamu i na PV osoby.
const { ModalBuilder, LabelBuilder, UserSelectMenuBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const sellers = require('../services/sellers.js');
const { Seller } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const TM = config.team;
const nazwaRangi = (k) => config.roles.find((r) => r.key === k)?.name || k;
const ODP = (tresc, typ = 'ok') => ui.notice(tresc, typ, 'Zespół');

// pozycja osoby na drabince (-1 = nikt z zespołu); właściciel serwera zawsze najwyżej
const poziom = (member) => {
  if (!member) return -1;
  if (ids.isOwner(member)) return TM.ladder.length + 1;
  let n = -1;
  TM.ladder.forEach((k, i) => {
    if (ids.maRole(member, [k])) n = i;
  });
  return n;
};
const rangaOsoby = (member) => {
  const n = poziom(member);
  return n > TM.ladder.length ? 'Właściciel' : n >= 0 ? nazwaRangi(TM.ladder[n]) : 'Brak';
};

// czy „kto” może ruszać „kogo” (nie siebie, nie równych/wyższych – chyba że właściciel)
function mozna(kto_, kogo) {
  if (!kogo) return 'Tej osoby **nie ma** na serwerze!';
  if (kogo.user.bot) return 'Botów **nie ruszamy**!';
  if (kogo.id === kto_.id) return 'Siebie **nie ruszysz** - poproś __właściciela__!';
  if (ids.isOwner(kto_)) return null;
  if (poziom(kogo) >= poziom(kto_) && poziom(kogo) >= 0) return 'Ta osoba ma **równą albo wyższą** rangę - to sprawa dla __właściciela__.';
  return null;
}
const wolno = (member, klucz) => !TM.ownerOnly.includes(klucz) || ids.isOwner(member);

// ───────────── WIDOK ─────────────
const OPCJE = [
  { label: 'Awansuj', value: 'awans', emoji: 'rocket' },
  { label: 'Zdegraduj', value: 'degrad', emoji: 'refresh' },
  { label: 'Nadaj Rangę', value: 'nadaj', emoji: 'plus' },
  { label: 'Zabierz Rangę', value: 'zabierz', emoji: 'leave' },
  { label: 'Wyrzuć Z Teamu', value: 'wyrzuc', emoji: 'ban' },
  { label: 'Skład Zespołu', value: 'sklad', emoji: 'users' },
];
async function widok(guild) {
  const linie = [];
  for (const k of [...TM.ladder].reverse()) {
    const rola = guild.roles.cache.get(ids.roleId(guild.id, k));
    linie.push(ui.row(nazwaRangi(k), ui.code(rola ? rola.members.size : 0)));
  }
  return ui.panel({
    title: 'Zespół',
    blocks: [ui.quote('**Awansuj**, **degraduj** i __nadawaj rangi__ - bot sam ogarnie **limit**, karty i logi!', e('users')), 'sep', linie.join('\n')],
    rows: [ui.select('tm:opt', 'Co chcesz zrobić z zespołem?', OPCJE.map((o) => ({ ...o, emoji: e(o.emoji) })))],
    ephemeral: true,
    footer: 'Zespół',
  });
}

async function sklad(guild) {
  await guild.members.fetch().catch(() => null);
  const bloki = [];
  for (const k of [...TM.ladder].reverse().concat(TM.extra)) {
    const rola = guild.roles.cache.get(ids.roleId(guild.id, k));
    const lista = rola ? [...rola.members.values()].slice(0, 15) : [];
    bloki.push(`${ui.sekcja(e(TM.extra.includes(k) ? 'handshake' : 'crown'), `${nazwaRangi(k)}:`)}\n${lista.length ? lista.map((m) => ui.li(`<@${m.id}>`)).join('\n') : ui.li(ui.code('Brak'))}`);
  }
  return ui.panel({ title: 'Skład Zespołu', blocks: [bloki.join('\n')], ephemeral: true, footer: 'Zespół' });
}

// ───────────── OKIENKA ─────────────
function modalOsoba(customId, tytul, pola) {
  const m = new ModalBuilder().setCustomId(customId).setTitle(tytul);
  m.addLabelComponents(new LabelBuilder().setLabel('Osoba').setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId('osoba').setMaxValues(1)));
  for (const p of pola) m.addLabelComponents(ui.pole(p));
  return m;
}
const opcjeRang = (member, klucze) => klucze.filter((k) => wolno(member, k) && config.roles.some((r) => r.key === k)).map((k) => ({ label: nazwaRangi(k), value: k, emoji: e(TM.ladder.includes(k) ? 'crown' : 'medal') }));
const POWOD = { id: 'powod', label: 'Powód', placeholder: 'np. Świetna robota przy ETS2!', required: false, max: 200 };

// ───────────── KARTY ─────────────
async function karta(guild, rodzaj, member, { z, na, byId, powod }) {
  const ustawienia = { awans: ['Awans', TM.announcePromotion, 'rocket'], degrad: ['Degradacja', TM.announceDemotion, 'refresh'], wyrzuc: ['Wyrzucenie Z Teamu', TM.announceKick, 'ban'] }[rodzaj];
  if (!ustawienia) return;
  const [tytul, oglos, ikona] = ustawienia;
  const tekst = {
    awans: `**Gratulacje!** <@${member.id}> wbija na **${na}** - __dzięki__ za robotę w ${ui.marka()}!`,
    degrad: `<@${member.id}> spada na **${na}**.`,
    wyrzuc: `<@${member.id}> **nie jest już** w zespole ${ui.marka()}.`,
  }[rodzaj];
  const wiersze = [ui.row('Osoba', `<@${member.id}>`), z ? ui.row('Poprzednia Ranga', ui.code(z)) : null, na ? ui.row(rodzaj === 'awans' ? 'Nowa Ranga' : 'Ranga', ui.code(na)) : null, ui.row(rodzaj === 'awans' ? 'Awansował' : 'Decyzja', `<@${byId}>`), powod ? ui.row('Powód', ui.code(powod)) : null].filter(Boolean);
  if (oglos) {
    const id = ids.channelId(guild.id, 'promotions');
    const ch = id && (await guild.channels.fetch(id).catch(() => null));
    if (ch)
      await ch
        .send(
          ui.panel({
            title: tytul,
            blocks: [{ text: [ui.quote(tekst, e(ikona)), '', ...wiersze].join('\n'), thumbnail: member.displayAvatarURL({ size: 256 }) }],
            banner: 'awanse',
            footer: 'Awanse',
            top: `<@${member.id}>`,
            mentions: { users: [member.id] },
          }),
        )
        .catch(() => {});
  }
  await member.send(ui.panel({ title: tytul, small: true, blocks: [ui.quote(tekst, e(ikona)), wiersze.join('\n')], footer: 'Zespół' })).catch(() => {});
  await log(guild, 'team', tytul, [ui.row('Osoba', kto(member.user)), ...wiersze.slice(1)], { user: member.user });
}

// rangi sprzedawców → limit w nicku; brak rangi sprzedawcy → limit zdjęty
async function poZmianie(guild, member, byId, limitGr) {
  await member.fetch().catch(() => {});
  const sprzedawca = ids.maRole(member, TM.sellerRanks);
  const s = await Seller.findOne({ guildId: guild.id, userId: member.id, active: true }).lean();
  if (sprzedawca && !s) await sellers.dodaj(guild, member, limitGr || TM.defaultLimit * 100, byId);
  if (!sprzedawca && s) await sellers.usun(guild, member.id);
}

// ───────────── OBSŁUGA ─────────────
async function handle(i) {
  const [, akcja, a1] = i.customId.split(':');
  if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));

  if (akcja === 'widok') return i.reply(await widok(i.guild));
  if (akcja === 'opt') {
    const v = i.values[0];
    if (v === 'sklad') return i.update(ui.forEdit(await sklad(i.guild)));
    if (v === 'awans')
      return i.showModal(
        modalOsoba('tm:m:awans', 'Awansuj', [
          { id: 'ranga', label: 'Na Rangę', type: 'select', options: opcjeRang(i.member, [...TM.ladder, ...TM.extra]) },
          { id: 'limit', label: 'Limit Sprzedawcy Zł (Tylko Sprzedawcy)', placeholder: `puste = ${TM.defaultLimit}`, required: false, max: 6 },
          POWOD,
        ]),
      );
    if (v === 'degrad') return i.showModal(modalOsoba('tm:m:degrad', 'Zdegraduj', [{ id: 'ranga', label: 'Na Rangę', type: 'select', options: [{ label: 'Bez Rangi Zespołu', value: 'brak', emoji: e('leave') }, ...opcjeRang(i.member, TM.ladder)] }, POWOD]));
    if (v === 'nadaj') return i.showModal(modalOsoba('tm:m:nadaj', 'Nadaj Rangę', [{ id: 'ranga', label: 'Ranga', type: 'select', options: opcjeRang(i.member, [...TM.assignable, ...TM.ownerOnly]) }, POWOD]));
    if (v === 'zabierz') return i.showModal(modalOsoba('tm:m:zabierz', 'Zabierz Rangę', [{ id: 'ranga', label: 'Ranga', type: 'select', options: opcjeRang(i.member, [...TM.assignable, ...TM.ownerOnly]) }, POWOD]));
    if (v === 'wyrzuc') return i.showModal(modalOsoba('tm:m:wyrzuc', 'Wyrzuć Z Teamu', [{ ...POWOD, required: true, placeholder: 'np. Nieaktywność, łamanie zasad...' }]));
    return null;
  }

  if (akcja === 'm') {
    const u = i.fields.getSelectedUsers('osoba')?.first();
    const member = u && (await i.guild.members.fetch(u.id).catch(() => null));
    const blad = mozna(i.member, member);
    if (blad) return i.reply(ODP(blad, 'err'));
    const klucz = ui.wartosc(i, 'ranga');
    const powod = ui.wartosc(i, 'powod');
    if (klucz && klucz !== 'brak' && !wolno(i.member, klucz)) return i.reply(ODP(config.texts.errors.noOwner, 'err'));
    const rola = klucz && klucz !== 'brak' ? ids.roleId(i.guildId, klucz) : null;
    if (klucz && klucz !== 'brak' && !rola) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
    if (rola && !ids.isOwner(i.member) && i.guild.roles.cache.get(rola)?.position >= i.member.roles.highest.position) return i.reply(ODP('Tej rangi **nie nadasz** - jest __wyżej__ niż Twoja!', 'err'));
    await i.deferReply({ flags: ui.EPH });
    const z = rangaOsoby(member);
    const ladderIds = TM.ladder.map((k) => ids.roleId(i.guildId, k)).filter(Boolean);

    if (a1 === 'awans' || a1 === 'degrad') {
      if (a1 === 'awans' && TM.ladder.includes(klucz) && TM.ladder.indexOf(klucz) <= poziom(member)) return i.editReply(ui.forEdit(ODP(`<@${member.id}> ma już **${z}** - to nie jest __awans__! Użyj **Zdegraduj**.`, 'err')));
      if (a1 === 'degrad' && klucz !== 'brak' && TM.ladder.indexOf(klucz) >= poziom(member)) return i.editReply(ui.forEdit(ODP(`To nie jest **degradacja** - <@${member.id}> ma __${z}__.`, 'err')));
      if (TM.ladder.includes(klucz) || klucz === 'brak') await member.roles.remove(ladderIds.filter((r) => r !== rola), `${a1 === 'awans' ? 'Awans' : 'Degradacja'} • ${i.user.tag}`).catch(() => {});
      if (rola) await member.roles.add(rola, `${a1 === 'awans' ? 'Awans' : 'Degradacja'} • ${i.user.tag}`);
      const limit = ui.grosze(ui.wartosc(i, 'limit'));
      await poZmianie(i.guild, member, i.user.id, limit && limit >= 100 ? limit : null);
      const na = klucz === 'brak' ? 'Bez Rangi' : nazwaRangi(klucz);
      await karta(i.guild, a1, member, { z, na, byId: i.user.id, powod });
      return i.editReply(ui.forEdit(ODP(a1 === 'awans' ? `**Awansowano** <@${member.id}> na ${ui.code(na)}!` : `**Zdegradowano** <@${member.id}> na ${ui.code(na)}.`)));
    }
    if (a1 === 'nadaj' || a1 === 'zabierz') {
      const ma = member.roles.cache.has(rola);
      if (a1 === 'nadaj' && ma) return i.editReply(ui.forEdit(ODP(`<@${member.id}> **ma już** rangę ${ui.code(nazwaRangi(klucz))}.`, 'err')));
      if (a1 === 'zabierz' && !ma) return i.editReply(ui.forEdit(ODP(`<@${member.id}> **nie ma** rangi ${ui.code(nazwaRangi(klucz))}.`, 'err')));
      if (a1 === 'nadaj') await member.roles.add(rola, `Nadana • ${i.user.tag}`);
      else await member.roles.remove(rola, `Zabrana • ${i.user.tag}`);
      await poZmianie(i.guild, member, i.user.id);
      await log(i.guild, 'team', a1 === 'nadaj' ? 'Nadana Ranga' : 'Zabrana Ranga', [ui.row('Osoba', kto(member.user)), ui.row('Ranga', ui.code(nazwaRangi(klucz))), ui.row('Kto', `<@${i.user.id}>`), powod ? ui.row('Powód', ui.code(powod)) : null], { user: member.user });
      return i.editReply(ui.forEdit(ODP(a1 === 'nadaj' ? `**Nadano** <@${member.id}> rangę ${ui.code(nazwaRangi(klucz))}.` : `**Zabrano** <@${member.id}> rangę ${ui.code(nazwaRangi(klucz))}.`)));
    }
    if (a1 === 'wyrzuc') {
      const zespol = [...TM.ladder, ...TM.extra].map((k) => ids.roleId(i.guildId, k)).filter((r) => r && member.roles.cache.has(r));
      if (!zespol.length) return i.editReply(ui.forEdit(ODP(`<@${member.id}> **nie jest** w zespole.`, 'err')));
      const { shopGr } = await sellers.saldo(i.guildId, member.id);
      await member.roles.remove(zespol, `Wyrzucony z teamu • ${i.user.tag}`);
      await sellers.usun(i.guild, member.id);
      await karta(i.guild, 'wyrzuc', member, { z, byId: i.user.id, powod });
      const dlug = shopGr ? ` **Uwaga:** niezapłacona prowizja ${ui.code(ui.zl(shopGr))} - zostaje w __rozliczeniach__.` : '';
      return i.editReply(ui.forEdit(ODP(`**Wyrzucono** <@${member.id}> z teamu - zabrane ${ui.code(`${zespol.length} rang`)}.${dlug}`)));
    }
  }
  return null;
}

module.exports = { name: 'zespol', prefix: 'tm', handle, widok, poziom, rangaOsoby };
