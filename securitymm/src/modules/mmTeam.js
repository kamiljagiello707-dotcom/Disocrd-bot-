// 🛡️ SecurityMm™︲SKŁAD MIDDLEMANÓW: dodanie, ranga z limitem i koniec współpracy – jedna droga dla Panelu Admina, rekrutacji i /middleman.
// Karta w bazie + ranga idą zawsze razem: ranga dana albo zabrana ręcznie w Discordzie działa tak samo jak panel.
// Limit widać w nicku („Nick [LIMIT 1000]”) – ustawia go i pilnuje services/middlemani.js.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const T = require('../services/transakcje.js');
const middlemani = require('../services/middlemani.js');
const team = require('./team.js');

const RANGI = config.team.mm; // od najwyższej
const MAX_LIMIT_GR = 1000000 * 100;
const zl = (gr) => ui.code(ui.zl(gr));
const rangaMm = (member) => RANGI.find((k) => ids.maRole(member, [k])) || null;

// kogo nie da się dodać albo zmienić → powód albo null
const nieWolno = (ktoRobi, member) => {
  if (!member) return 'Tej osoby **nie ma** na __serwerze__.';
  if (member.user.bot) return 'To jest **bot**.';
  return ids.swojeKonto(ktoRobi, member.id) ? config.texts.errors.self : null;
};
// bot nie zmieni nicku właściciela serwera ani osoby, która ma rolę wyżej od niego
const uwagaNick = (member, ok) => (ok ? '' : member.id === member.guild.ownerId ? ' **Nick** ustaw ręcznie - Discord nie pozwala zmieniać nicku __właściciela serwera__.' : ' **Przesuń** rolę bota wyżej, żeby mógł ustawić __nick__.');
// „200” albo „200.50” (do okienek)
const kwotaPole = (gr) => (gr % 100 ? (gr / 100).toFixed(2) : String(gr / 100));

// okienko „Dodaj Middlemana” / „Ranga I Limit”
const okienko = (customId, { userId, limitGr, ranga } = {}) =>
  ui.modal(customId, userId ? 'Ranga I Limit' : 'Dodaj Middlemana', [
    userId ? null : { id: 'user', label: 'Osoba', type: 'user', maxValues: 1, placeholder: 'Wybierz osobę...' },
    { id: 'ranga', label: 'Ranga', type: 'select', placeholder: 'Wybierz rangę...', options: RANGI.map((k) => ({ label: `${team.nazwa(k)} (${ui.zl(middlemani.domyslnyLimit(k))})`, value: k, default: k === ranga })) },
    { id: 'limit', label: `Limit (${config.currency})`, placeholder: 'Puste = limit z rangi', value: limitGr ? kwotaPole(limitGr) : '', required: false, max: 10 },
  ]);
// wpisany limit (puste = domyślny dla rangi) → { limitGr } albo { blad }
function limitZ(wpis, ranga) {
  if (!String(wpis || '').trim()) return { limitGr: middlemani.domyslnyLimit(ranga) };
  const limitGr = ui.grosze(wpis);
  if (limitGr === null || limitGr < config.deals.minAmount * 100 || limitGr > MAX_LIMIT_GR) return { blad: `**Limit** wpisz samą liczbą, np. ${ui.code('1000')}.` };
  return { limitGr };
}

// nowa osoba, inna ranga albo inny limit → { tekst } | { blad }
async function dodaj(guild, member, { ranga, limitGr, byId }) {
  const rola = RANGI.includes(ranga) && ids.roleId(guild.id, ranga);
  if (!rola) return { blad: config.texts.errors.notSetup };
  const jest = await middlemani.aktywny(guild.id, member.id);
  const bylo = rangaMm(member);
  if (jest && bylo === ranga && jest.limitGr === limitGr) return { blad: `<@${member.id}> **ma już** tę rangę i taki __limit__.` };
  // najpierw karta w bazie, potem ranga – dzięki temu zdarzenie „ktoś dostał rangę” wie, że to już załatwione
  const { nickOk } = await middlemani.zapisz(guild, member, limitGr, byId);
  if (!member.roles.cache.has(rola)) {
    const ok = await member.roles.add(rola, 'Zmiana w zespole').then(() => true, (err) => console.error('⚠️ Ranga middlemana:', err.message));
    if (!ok) {
      if (!jest) await middlemani.usun(guild, member.id);
      else await middlemani.zapisz(guild, member, jest.limitGr, jest.addedBy);
      return { blad: '**Nie mogę** nadać tej rangi - przesuń rolę bota __wyżej__.' };
    }
  }
  for (const k of RANGI) if (k !== ranga && ids.maRole(member, [k])) await member.roles.remove(ids.roleId(guild.id, k), 'Zmiana w zespole').catch(() => {});

  const strzalka = (a, b) => `${ui.code(a)} ➜ ${ui.code(b)}`;
  const wRanga = ['Ranga', bylo && bylo !== ranga ? strzalka(team.nazwa(bylo), team.nazwa(ranga)) : ui.code(team.nazwa(ranga)), 'korona'];
  const wLimit = ['Limit', jest && jest.limitGr !== limitGr ? strzalka(ui.zl(jest.limitGr), ui.zl(limitGr)) : zl(limitGr), 'portfel'];
  const zmianaLimitu = jest && jest.limitGr !== limitGr;
  if (!jest) {
    const panel = ['Dodaj Swoje Dane', ids.channelMention(guild.id, 'mmPanel', '#panel-middlemana'), 'karta'];
    await team.zmiana(guild, { tytul: 'Nowa Osoba W Zespole', byId, osoba: member, wiersze: [wRanga, wLimit], pv: [wRanga, wLimit, panel] });
  } else if (bylo && bylo !== ranga) await team.zmiana(guild, { tytul: RANGI.indexOf(ranga) < RANGI.indexOf(bylo) ? 'Awans' : 'Degradacja', byId, osoba: member, wiersze: [wRanga, zmianaLimitu ? wLimit : null] });
  else await team.zmiana(guild, { tytul: 'Zmiana Limitu', byId, osoba: member, wiersze: [bylo ? null : wRanga, wLimit] });
  return { tekst: `<@${member.id}> prowadzi transakcje z limitem ${zl(limitGr)}.${uwagaNick(member, nickOk)}` };
}

// ile transakcji ze środkami prowadzi teraz ta osoba (dopóki je ma, nie da się jej usunąć z panelu)
const zeSrodkami = async (guildId, userId) => (await T.prowadzone(guildId, userId)).filter((d) => T.maSrodki(d) || T.spor(d)).length;
const zajety = (n) => `Ta osoba trzyma środki w ${ui.code(ui.odm(n, 'transakcji', 'transakcjach', 'transakcjach'))}. Najpierw **zakończcie** je albo przekaż __komuś innemu__.`;

// koniec współpracy: karta, ranga, nick, otwarte transakcje i ile zostało do oddania (null = to nie był middleman)
async function usun(guild, userId, { byId, powod, transakcje = true } = {}) {
  const { oddacGr } = await middlemani.saldo(guild.id, userId);
  if (!(await middlemani.usun(guild, userId))) return null;
  const member = await guild.members.fetch(userId).catch(() => null);
  for (const k of RANGI) if (member && ids.maRole(member, [k])) await member.roles.remove(ids.roleId(guild.id, k), 'Koniec współpracy').catch(() => {});
  const user = member?.user || (await guild.client.users.fetch(userId).catch(() => null)) || { id: userId, username: userId, send: async () => null };
  await team.zmiana(guild, { tytul: 'Koniec Współpracy', byId, osoba: user, wiersze: [powod ? ['Powód', ui.code(powod), 'info'] : null, oddacGr ? ['Do Oddania', zl(oddacGr), 'portfel'] : null] });
  if (transakcje) await require('./deals.js').bezOsoby(guild, user, 'ranga');
  return `<@${userId}> **nie jest** już __middlemanem__.${oddacGr ? ` Zostało do oddania ${zl(oddacGr)}.` : ''}`;
}

// ───────────── RĘCZNIE W DISCORDZIE ─────────────
async function guildMemberUpdate(stary, nowy) {
  if (stary.partial || nowy.user.bot) return;
  const przed = rangaMm(stary);
  const po = rangaMm(nowy);
  if (Boolean(przed) === Boolean(po)) return;
  const jest = await middlemani.aktywny(nowy.guild.id, nowy.id);
  if (po && !jest) await dodaj(nowy.guild, nowy, { ranga: po, limitGr: middlemani.domyslnyLimit(po), byId: null });
  if (!po && jest) await usun(nowy.guild, nowy.id, { powod: 'Zabrana ranga' });
}
// wyjście z serwera – otwartymi transakcjami zajmuje się już deals.js
async function guildMemberRemove(member) {
  if (await middlemani.aktywny(member.guild.id, member.id)) await usun(member.guild, member.id, { powod: 'Wyjście z serwera', transakcje: false });
}

module.exports = { name: 'skład middlemanów', events: { guildMemberUpdate, guildMemberRemove }, nieWolno, okienko, limitZ, dodaj, usun, zeSrodkami, zajety, rangaMm };
