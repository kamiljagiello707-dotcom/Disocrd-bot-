// 🐒 JungleExchange︲ANTY RAID: fala wejść (config.raid) włącza Tryb RAID. Wtedy zaproszenia, weryfikacja i PV między osobami stoją, świeże konta od razu wypadają,
// a administracja dostaje ping na #logi-ochrony z przyciskiem do wyłączenia. Po czasie wszystko wraca samo (koniec siedzi w bazie, więc restart nic nie psuje).
// Ręcznie: Panel Ownera → Ochrona Serwera. Spam na czacie pilnuje modules/automod.js.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const ustawienia = require('../services/ustawienia.js');
const zamek = require('../services/zamek.js');
const { KARY } = require('../services/moderacja.js');
const { log } = require('../logs.js');

const { e } = ui;
const R = config.raid;
const TX = config.texts.raid;
const MIN = 60 * 1000;
const DZIEN = 24 * 60 * MIN;

const wejscia = new Map(); // guildId → [{ member, at }] z ostatnich R.seconds s
const zmiana = new Set(); // serwery, na których tryb właśnie się włącza (cała fala wpada w tej samej sekundzie)
const wyrzuceni = new Set(); // bez powitania, karty zaproszenia i logu wejścia

const dane = (guildId) => state.get(guildId).settings.raid || null; // { until, since, kicked }
const trwa = (guildId) => zmiana.has(guildId) || (dane(guildId)?.until || 0) > Date.now();
const koniecO = (guildId) => dane(guildId)?.until || Date.now() + R.minutes * MIN;
const wyrzucony = (userId) => wyrzuceni.has(userId);
const swieze = (member) => Date.now() - member.user.createdTimestamp < R.youngDays * DZIEN;

// zaproszenia i PV wstrzymuje sam Discord (Ustawienia serwera → Akcje bezpieczeństwa)
async function wstrzymaj(guild, until) {
  const kiedy = until ? new Date(until) : null;
  return guild.setIncidentActions({ invitesDisabledUntil: R.pauseInvites ? kiedy : null, dmsDisabledUntil: R.pauseDms ? kiedy : null }).then(
    () => true,
    (err) => {
      console.error('⚠️ Anty RAID (zaproszenia):', err.message);
      return false;
    },
  );
}
async function wyrzuc(member) {
  if (!swieze(member) || wyrzuceni.has(member.id) || ids.isTeam(member) || !KARY.kick.moze(member)) return false;
  wyrzuceni.add(member.id);
  setTimeout(() => wyrzuceni.delete(member.id), MIN).unref?.();
  return KARY.kick.zrob(member, 'Anty RAID').then(
    () => true,
    () => {
      wyrzuceni.delete(member.id);
      return false;
    },
  );
}
async function dolicz(guildId, n) {
  const r = dane(guildId);
  if (!r || !n) return;
  r.kicked += n; // ten sam obiekt trafia do bazy i pamięci, więc kilka wyrzuceń naraz się nie zgubi
  await state.ustaw(guildId, 'settings', 'raid', r);
}

// włącz: auto (fala wejść) albo ręcznie (by = kto kliknął)
async function wlacz(guild, { osoby = [], by } = {}) {
  if (zmiana.has(guild.id) || trwa(guild.id)) return false;
  zmiana.add(guild.id);
  try {
    const until = Date.now() + R.minutes * MIN;
    const r = { since: Date.now(), until, kicked: 0 };
    state.get(guild.id).settings.raid = r; // od razu w pamięci – kolejne wejścia liczą się już w trakcie zapisu
    await state.ustaw(guild.id, 'settings', 'raid', r);
    const zapro = await wstrzymaj(guild, until);
    let kicked = 0;
    for (const m of osoby) if (await wyrzuc(m)) kicked += 1;
    await dolicz(guild.id, kicked);
    const pinguj = ['owner', 'coowner', 'admin'].map((k) => ids.roleMention(guild.id, k)).filter(Boolean);
    await log(
      guild,
      'ochrona',
      TX.on,
      [
        by ? ui.row('Włącza', `<@${by.id}>`, e('korona')) : ui.row('Fala Wejść', ui.code(`${ui.odm(osoby.length, 'osoba', 'osoby', 'osób')} w ${R.seconds} s`), e('osoby')),
        kicked ? ui.row('Wyrzucone Świeże Konta', ui.code(kicked), e('usun_osobe')) : null,
        ui.row('Zaproszenia', ui.code(!R.pauseInvites ? 'Działają' : zapro ? 'Wstrzymane' : 'Nie udało się wstrzymać'), e('zaproszenie')),
        ui.row('Weryfikacja', ui.code('Wstrzymana'), e('weryfikacja')),
        ui.row('Koniec', ui.ts(until / 1000), e('zegar')),
      ],
      { color: ui.KOLORY.err, rows: [ui.buttons(ui.button('ar:off', TX.offButton, e('otwarta'), 'red'))], top: pinguj.join(' '), mentions: { parse: ['roles'] } },
    );
    return true;
  } finally {
    zmiana.delete(guild.id);
  }
}
async function wylacz(guild, by) {
  const r = dane(guild.id);
  if (!r) return false;
  await state.usun(guild.id, 'settings', 'raid');
  wejscia.delete(guild.id);
  if (by && !zamek.trwa(guild.id)) await wstrzymaj(guild, null); // po czasie Discord sam wszystko puszcza
  await log(guild, 'ochrona', TX.off, [by ? ui.row('Wyłącza', `<@${by.id}>`, e('korona')) : null, ui.row('Trwał', ui.code(ui.trwanie(Date.now() - r.since)), e('zegar')), r.kicked ? ui.row('Wyrzucone Świeże Konta', ui.code(r.kicked), e('usun_osobe')) : null], { color: ui.KOLORY.ok });
  return true;
}

async function guildMemberAdd(member) {
  const { guild } = member;
  if (member.user.bot || !ustawienia.ochrona(guild.id).raid) return;
  const teraz = Date.now();
  const lista = [...(wejscia.get(guild.id) || []), { member, at: teraz }].filter((x) => teraz - x.at < R.seconds * 1000);
  wejscia.set(guild.id, lista);
  if (trwa(guild.id)) {
    if (await wyrzuc(member)) await dolicz(guild.id, 1);
  } else if (lista.length >= R.joins) await wlacz(guild, { osoby: lista.map((x) => x.member) });
}
async function tick(guild) {
  const r = dane(guild.id);
  if (r && r.until <= Date.now() && !zmiana.has(guild.id)) await wylacz(guild);
}

async function handle(i) {
  if (i.customId !== 'ar:off') return null;
  if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
  await i.deferReply({ flags: ui.EPH });
  return i.editReply(ui.forReply((await wylacz(i.guild, i.user)) ? ui.notice(TX.offDone) : ui.notice(TX.offAlready, 'info')));
}

module.exports = { name: 'anty raid', prefix: 'ar', handle, tick, events: { guildMemberAdd }, trwa, koniecO, wyrzucony, wlacz, wylacz };
