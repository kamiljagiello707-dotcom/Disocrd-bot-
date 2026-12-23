// 💧 Anatrade™︲ZESPÓŁ: karty zmian na #zmiany-w-ekipie, kto kogo może ruszyć, rangi (/ranga) i rekrutacja
// (na tickecie „Rekrutacja”: „Przyjmij Do Zespołu” z wyborem rangi i limitu albo „Odrzuć Podanie”).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const tickets = require('./tickets.js');
const { Ticket } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const RANGI = config.team.kadra; // od najwyższej
const nazwa = (klucz) => config.roles.find((r) => r.key === klucz)?.name || klucz;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);

// ───────────── RANGI ─────────────
// najwyższa ranga osoby w zespole (klucz roli z configu) albo null
const ranga = (m) => (m && ids.isOwner(m) ? 'owner' : RANGI.find((k) => ids.maRole(m, [k]))) || null;
// miejsce w kadrze: 0 = najwyżej, spoza zespołu = na samym dole; uprawnienie Administrator działa jak ranga Administrator
const poziom = (m) => {
  const r = ranga(m) ? RANGI.indexOf(ranga(m)) : RANGI.length;
  return ids.isAdmin(m) ? Math.min(r, RANGI.indexOf('admin')) : r;
};
// kto kogo może ruszyć → powód odmowy albo null
function mozna(ktoRobi, kogo) {
  if (!kogo) return 'Tej osoby **nie ma** na __serwerze__.';
  if (kogo.user.bot) return 'To jest **bot**.';
  if (kogo.id === ktoRobi.id) return config.texts.errors.self;
  return ktoRobi.guild.ownerId === ktoRobi.id || poziom(kogo) > poziom(ktoRobi) ? null : 'Ta osoba ma **taką samą** albo __wyższą__ rangę.';
}
// czy ta osoba może dawać i zabierać tę rangę: tylko rangi niższe niż własna
const mozeDac = (ktoRobi, klucz) => ktoRobi.guild.ownerId === ktoRobi.id || RANGI.indexOf(klucz) > poziom(ktoRobi);

// ───────────── KARTA ZMIANY: #zmiany-w-ekipie + PV + log ─────────────
// wiersze: [[etykieta, wartość, ikona]] • kogo = etykieta osoby („Sprzedawca” albo „Osoba”) • pv: tablica = inne wiersze na PV
const dane = (lista) => lista.filter(Boolean).map(([l, w, ikona]) => ui.row(l, w, e(ikona || 'strzalki')));
async function karta(guild, { tytul, byId, osoba, kogo = 'Osoba', wiersze = [] }) {
  const id = ids.channelId(guild.id, 'teamChanges');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  const linie = [byId ? ui.row('Staff', `<@${byId}>`, e('tarcza')) : null, ui.row(kogo, `<@${osoba.id}>`, e('osoba')), ...dane(wiersze)].filter(Boolean);
  await ch?.send(ui.panel({ title: tytul, blocks: [linie.join('\n')], footer: 'Zmiany W Ekipie' })).catch((err) => console.error('⚠️ Zmiany w ekipie:', err.message));
}
async function zmiana(guild, { tytul, byId, osoba, kogo = 'Osoba', wiersze = [], pv = wiersze }) {
  const user = osoba.user || osoba;
  await karta(guild, { tytul, byId, osoba: user, kogo, wiersze });
  if (dane(pv).length) await user.send(ui.panel({ title: tytul, small: true, blocks: [dane(pv).join('\n')], footer: 'Zespół' })).catch(() => {});
  await log(guild, 'team', tytul, [ui.row(kogo, kto(user), e('osoba')), ...dane(wiersze), ui.row('Zatwierdza', byId ? `<@${byId}>` : ui.code('System'), e('korona'))], { user });
}

// ranga w zespole: dajemy nową i zdejmujemy starą z tej samej listy (awans i degradacja jednym ruchem) → tekst odpowiedzi
async function dajRange(guild, member, klucz, byId) {
  const rola = ids.roleId(guild.id, klucz);
  if (!rola) return { blad: config.texts.errors.notSetup };
  if (member.roles.cache.has(rola)) return { blad: `<@${member.id}> **ma już** rangę ${ui.code(nazwa(klucz))}.` };
  const stare = config.team.manage.filter((k) => k !== klucz && ids.maRole(member, [k]));
  await member.roles.add(rola, 'Zmiana w zespole');
  for (const k of stare) await member.roles.remove(ids.roleId(guild.id, k), 'Zmiana w zespole').catch(() => {});
  const bylo = stare.sort((a, b) => RANGI.indexOf(a) - RANGI.indexOf(b))[0];
  const tytul = !bylo ? 'Nowa Osoba W Zespole' : RANGI.indexOf(klucz) < RANGI.indexOf(bylo) ? 'Awans' : 'Degradacja';
  await zmiana(guild, { tytul, byId, osoba: member, wiersze: [['Ranga', bylo ? `${ui.code(nazwa(bylo))} ➜ ${ui.code(nazwa(klucz))}` : ui.code(nazwa(klucz)), 'korona']] });
  return { tekst: `<@${member.id}> ma teraz rangę ${ui.code(nazwa(klucz))}.` };
}
async function zabierzRange(guild, member, klucz, byId, powod) {
  if (!ids.maRole(member, [klucz])) return { blad: `<@${member.id}> **nie ma** rangi ${ui.code(nazwa(klucz))}.` };
  await member.roles.remove(ids.roleId(guild.id, klucz), 'Zmiana w zespole');
  await zmiana(guild, { tytul: 'Zabrana Ranga', byId, osoba: member, wiersze: [['Ranga', ui.code(nazwa(klucz)), 'korona'], powod ? ['Powód', ui.code(powod), 'info'] : null] });
  return { tekst: `<@${member.id}> **nie ma** już rangi ${ui.code(nazwa(klucz))}.` };
}

// ───────────── REKRUTACJA: decyzja na tickecie (panel i formularze są w recruit.js) ─────────────
tickets.rejestrujTyp('rekrutacja', {
  // po decyzji ticket czeka tylko na zamknięcie, więc przyciski znikają
  przyciski: async (t) => (t.closeAt ? [] : [ui.button('tm:ok', 'Przyjmij Do Zespołu', e('kadra')), ui.button('tm:no', 'Odrzuć Podanie', e('wyjscie'))]),
});
const rozpatrywane = new Set(); // dwa kliknięcia naraz = jedna decyzja

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (!['ok', 'no', 'okM', 'noM'].includes(akcja)) return null;
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  const t = await Ticket.findOne({ channelId: i.channelId, status: 'open', type: 'rekrutacja' });
  if (!t || t.closeAt || rozpatrywane.has(String(t._id))) return i.reply(ODP('To podanie jest już **rozpatrzone**.', 'err'));

  if (akcja.startsWith('ok') && ids.swojeKonto(i.member, t.userId)) return i.reply(ODP(config.texts.errors.self, 'err'));

  if (akcja === 'ok') {
    const chce = t.answers.find((a) => a.label === 'Stanowisko')?.value;
    const rola = config.recruit.positions.find((p) => p.name === chce)?.role;
    return i.showModal(
      ui.modal('tm:okM', 'Przyjmij Do Zespołu', [
        { id: 'rola', label: 'Ranga', type: 'select', placeholder: 'Wybierz rangę...', options: config.team.recruit.map((k) => ({ label: nazwa(k), value: k, default: k === rola })) },
        { id: 'limit', label: `Limit (${config.currency}, Tylko Sprzedawca)`, placeholder: `np. ${config.sellers.defaultLimit}`, required: false, max: 10 },
      ]),
    );
  }
  if (akcja === 'no') return i.showModal(ui.modal('tm:noM', 'Odrzuć Podanie', [{ id: 'powod', label: 'Powód', style: 'paragraph', placeholder: 'np. za mało doświadczenia', max: 300 }]));

  const member = await i.guild.members.fetch(t.userId).catch(() => null);
  const przyjete = akcja === 'okM';
  const klucz = ui.wartosc(i, 'rola');
  const limitGr = ui.grosze(ui.wartosc(i, 'limit'));
  const powod = ui.clean(ui.wartosc(i, 'powod'));
  if (przyjete) {
    if (!member) return i.reply(ODP('Tej osoby **nie ma** już na __serwerze__.', 'err'));
    if (!config.team.recruit.includes(klucz)) return i.reply(ODP('**Wybierz** rangę z __listy__.', 'err'));
    if (klucz === 'seller' && !(limitGr >= 100)) return i.reply(ODP(`**Wpisz** limit sprzedawcy, np. ${ui.code(config.sellers.defaultLimit)}.`, 'err'));
    if (!ids.roleId(i.guildId, klucz)) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
  }
  const id = String(t._id);
  rozpatrywane.add(id);
  try {
    await i.deferReply({ flags: ui.EPH });
    let odp = '**Podanie** zostało __odrzucone__.';
    if (przyjete && klucz === 'seller') odp = await require('./sellers.js').dodaj(i.guild, member, limitGr, i.user.id);
    else if (przyjete) {
      const w = await dajRange(i.guild, member, klucz, i.user.id);
      if (w.blad) return await i.editReply(ui.forEdit(ODP(w.blad, 'err')));
      odp = w.tekst;
    }
    const wiersz = przyjete ? ui.row('Ranga', ui.code(nazwa(klucz)), e('korona')) : ui.row('Powód', ui.code(powod), e('info'));
    const tytul = przyjete ? 'Podanie Przyjęte' : 'Podanie Odrzucone';
    await i.channel.send(ui.info([ui.row('Osoba', `<@${t.userId}>`, e('osoba')), wiersz], { title: tytul, footer: 'Rekrutacja', top: `<@${t.userId}>`, mentions: { users: [t.userId] } }));
    if (!przyjete) {
      const user = member?.user || (await i.client.users.fetch(t.userId).catch(() => null));
      await user?.send(ui.panel({ title: tytul, small: true, blocks: [wiersz], footer: 'Rekrutacja' })).catch(() => {});
      await log(i.guild, 'team', tytul, [ui.row('Osoba', user ? kto(user) : `<@${t.userId}>`, e('osoba')), wiersz, ui.row('Zatwierdza', `<@${i.user.id}>`, e('korona')), ui.row('ID Ticketa', ui.code(t.code), e('ticket'))], { user });
    }
    await tickets.zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: tytul, delaySec: 60 });
    await tickets.odswiezPodsumowanie(i.guild, await Ticket.findById(t._id));
    return await i.editReply(ui.forEdit(ODP(odp)));
  } finally {
    rozpatrywane.delete(id);
  }
}

module.exports = { name: 'zespół', prefix: 'tm', handle, ranga, nazwa, mozna, mozeDac, karta, zmiana, dajRange, zabierzRange };
