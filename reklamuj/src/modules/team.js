// 📢 Reklamuj™︲ZESPÓŁ: karty zmian na #ogłoszenia-zespołu, kto kogo może ruszyć, koniec współpracy i rekrutacja
// (na tickecie „Dołącz Do Zespołu”: „Przyjmij Do Zespołu” z wyborem rangi i limitu albo „Odrzuć Podanie”).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const uslugi = require('../services/sellers.js');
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
const rangaOsoby = (m) => (ranga(m) ? nazwa(ranga(m)) : null);
// kto kogo może ruszyć → powód odmowy albo null
function mozna(ktoRobi, kogo) {
  if (!kogo) return 'Tej osoby **nie ma** na __serwerze__.';
  if (kogo.user.bot) return 'To jest **bot**.';
  if (kogo.id === ktoRobi.id) return '**Swojej** rangi __nie zmienisz__.';
  const poziom = (m) => (ranga(m) ? RANGI.indexOf(ranga(m)) : RANGI.length); // 0 = najwyżej
  const moj = Math.min(poziom(ktoRobi), ids.isAdmin(ktoRobi) ? RANGI.indexOf('admin') : RANGI.length);
  return ids.isOwner(ktoRobi) || poziom(kogo) > moj ? null : 'Ta osoba ma **taką samą** albo __wyższą__ rangę.';
}

// ───────────── KARTA ZMIANY: #ogłoszenia-zespołu + PV + log ─────────────
// wiersze: [[etykieta, wartość, ikona]] • pv: false = bez PV, tablica = inne wiersze na PV
async function zmiana(guild, { tytul, byId, osoba, wiersze = [], pv = wiersze }) {
  const user = osoba.user || osoba;
  const dane = (lista) => lista.filter(Boolean).map(([l, w, ikona]) => ui.row(l, w, e(ikona || 'strzalki')));
  const podpis = byId ? ui.row('Zatwierdza', `<@${byId}>`, e('korona')) : null;
  const id = ids.channelId(guild.id, 'teamNews');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (ch) await ch.send(ui.panel({ title: tytul, blocks: [[ui.row('Osoba', `<@${user.id}>`, e('osoba')), ...dane(wiersze), podpis].filter(Boolean).join('\n')], footer: 'Zespół' })).catch((err) => console.error('⚠️ Ogłoszenia zespołu:', err.message));
  if (pv && dane(pv).length) await user.send(ui.panel({ title: tytul, small: true, blocks: [dane(pv).join('\n')], footer: 'Zespół' })).catch(() => {});
  await log(guild, 'team', tytul, [ui.row('Osoba', kto(user), e('osoba')), ...dane(wiersze), podpis || ui.row('Zatwierdza', ui.code('System'), e('korona'))], { user });
}

// koniec współpracy: wszystkie rangi zespołu znikają, limit i nick sprzedawcy też → { shopGr } albo null (nie jest w zespole)
async function wyrzuc(guild, userId, { byId, powod }) {
  const member = await guild.members.fetch(userId).catch(() => null);
  const sprzedawca = Boolean(await uslugi.aktywny(guild.id, userId));
  const role = member ? RANGI.map((k) => ids.roleId(guild.id, k)).filter((r) => r && member.roles.cache.has(r)) : [];
  if (!role.length && !sprzedawca) return null;
  const { shopGr } = await uslugi.saldo(guild.id, userId);
  await uslugi.usun(guild, userId);
  const zostaly = member ? role.filter((r) => member.roles.cache.has(r)) : [];
  if (zostaly.length) await member.roles.remove(zostaly, `Koniec współpracy: ${powod}`.slice(0, 500)).catch((err) => console.error('⚠️ Rangi zespołu:', err.message));
  const user = member?.user || (await guild.client.users.fetch(userId).catch(() => null)) || { id: userId, send: async () => null };
  await zmiana(guild, { tytul: 'Koniec Współpracy', byId, osoba: user, wiersze: [['Powód', ui.code(powod), 'info'], shopGr ? ['Do Oddania', ui.code(ui.zl(shopGr)), 'portfel'] : null] });
  for (const k of ['admin', 'kadra']) registry.refreshSoon(guild, k);
  return { shopGr };
}

// ───────────── REKRUTACJA ─────────────
tickets.rejestrujTyp('rekrutacja', {
  sprawdz: async (i) => (ids.isTeam(i.member) && !ids.isAdmin(i.member) ? '**Jesteś już** w naszym __zespole__.' : null),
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

  if (akcja === 'ok') {
    const chce = t.answers.find((a) => a.label === 'Stanowisko')?.value;
    return i.showModal(
      ui.modal('tm:okM', 'Przyjmij Do Zespołu', [
        { id: 'rola', label: 'Ranga', type: 'select', placeholder: 'Wybierz rangę...', options: config.team.recruit.map((k) => ({ label: nazwa(k), value: k, default: nazwa(k) === chce })) },
        { id: 'limit', label: `Limit Sprzedawcy (${config.currency})`, placeholder: `np. ${config.sellers.defaultLimit}`, required: false, max: 10 },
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
      await member.roles.add(ids.roleId(i.guildId, klucz), `Rekrutacja • ${i.user.username}`);
      await zmiana(i.guild, { tytul: 'Nowa Osoba W Zespole', byId: i.user.id, osoba: member, wiersze: [['Ranga', ui.code(nazwa(klucz)), 'korona']] });
      odp = `<@${t.userId}> ma teraz rangę ${ui.code(nazwa(klucz))}.`;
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

module.exports = { name: 'zespół', prefix: 'tm', handle, ranga, rangaOsoby, nazwa, mozna, zmiana, wyrzuc };
