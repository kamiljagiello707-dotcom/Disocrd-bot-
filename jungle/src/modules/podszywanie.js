// 🐒 JungleExchange︲ANTY PODSZYWANIE: ktoś spoza ekipy ma nick taki sam jak właściciel, administrator albo exchanger (także „Jungl3 Exchange” i „𝐊𝐮𝐛𝐚”) → bot zmienia mu nick
// i daje znać na #logi-ochrony. To najczęstszy przekręt na kantorach: „cześć, tu właściciel, wyślij BLIKA”. Gdy osoba zmieni nazwę konta, nick od bota znika sam.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const straz = require('../services/straz.js');
const ustawienia = require('../services/ustawienia.js');
const { czysty } = require('../services/sellers.js');
const { log, kto } = require('../logs.js');

const { e } = ui;
const { min, common, nick: NICK } = config.guard.impersonate;
const LITERY = { ɑ: 'a', α: 'a', а: 'a', ε: 'e', ɛ: 'e', е: 'e', ι: 'i', ɩ: 'i', ı: 'i', і: 'i', о: 'o', ο: 'o', ø: 'o', ł: 'i', р: 'p', ρ: 'p', с: 'c', у: 'y', γ: 'y', х: 'x', χ: 'x', κ: 'k', к: 'k', т: 't', τ: 't', м: 'm', н: 'h', в: 'b', β: 'b', ν: 'v', ʟ: 'i', ѕ: 's', ƙ: 'k', ɱ: 'm', ʋ: 'v', '0': 'o', '1': 'i', l: 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', $: 's', '@': 'a' };
// „ヽJungl3 Exchαnge” → „jungleexchange”: podobne litery stają się jedną, a znaki i ozdobniki wypadają
const uprosc = (s) => [...String(s || '').normalize('NFKD').toLowerCase()].map((z) => LITERY[z] || z).join('').replace(/[^\p{L}\p{N}]/gu, '');
const MARKA = uprosc(config.name);

const FUNKCJE = config.roles.filter((r) => r.team).map((r) => uprosc(r.name)); // „Administrator”, „Exchanger”…

const nazwy = (m) => [m.user.username, m.user.globalName, m.nickname && czysty(m.nickname)].filter(Boolean);
const goly = (s) => String(s || '').trim().toLowerCase();
// czyja to nazwa → { kogo, lekko } albo null • kogo: członek ekipy albo 'marka' (nazwa serwera lub funkcji) • lekko: zwykłe krótkie imię, które może mieć każdy
function czyja(member, nazwa) {
  const n = uprosc(nazwa);
  if (n.length < min) return null;
  if (n.includes(MARKA) || FUNKCJE.includes(n)) return { kogo: 'marka' };
  const kogo = member.guild.members.cache.find((m) => m.id !== member.id && !m.user.bot && (m.id === member.guild.ownerId || ids.isTeam(m)) && nazwy(m).some((x) => uprosc(x) === n));
  return kogo ? { kogo, lekko: n.length < common && nazwy(kogo).some((x) => goly(x) === goly(nazwa)) } : null;
}
// konto o takiej nazwie dostaje nick od bota, a sam nick z serwera po prostu znika
function podszywa(member) {
  const konto = czyja(member, member.user.globalName || member.user.username);
  if (konto) return { ...konto, nick: NICK };
  const zNicku = member.nickname && member.nickname !== NICK ? czyja(member, member.nickname) : null;
  return zNicku ? { ...zNicku, nick: null } : null;
}
async function sprawdz(member) {
  const { guild } = member;
  if (member.partial || member.user.bot || ids.isTeam(member) || straz.pomijany(guild, member.id) || !ustawienia.ochrona(guild.id).podszywanie || !Object.keys(require('../state.js').get(guild.id).roles).length) return;
  const p = podszywa(member);
  if (!p) {
    if (member.nickname === NICK && member.manageable) await member.setNickname(null, 'Nazwa jest już w porządku').catch(() => {});
    return;
  }
  if (p.nick && member.nickname === NICK) return; // już załatwione
  const przed = member.displayName;
  const ok = !p.lekko && member.manageable && (await member.setNickname(p.nick, config.texts.guard.impersonate).then(() => true, () => false));
  await log(guild, 'ochrona', config.texts.guard[p.lekko ? 'similar' : 'impersonate'], [
    ui.row('Osoba', kto(member.user), e('osoba')),
    ui.row('Nick', ui.code(przed), e('olowek')),
    ui.row(p.lekko ? 'Taki Jak' : 'Udaje', p.kogo === 'marka' ? ui.code('Nasz Zespół') : `<@${p.kogo.id}>`, e('oszust')),
    p.lekko ? null : ui.row('Nowy Nick', ui.code(ok ? p.nick || member.user.displayName : 'Bot nie ma uprawnień'), e(ok ? 'tak' : 'nie')),
  ], { user: member.user, color: p.lekko ? undefined : ui.KOLORY.err });
}
const guildMemberUpdate = (stary, nowy) => (stary.nickname === nowy.nickname ? null : sprawdz(nowy));
async function userUpdate(stary, nowy) {
  if (stary.username === nowy.username && stary.globalName === nowy.globalName) return;
  for (const guild of nowy.client.guilds.cache.values()) {
    const m = guild.members.cache.get(nowy.id);
    if (m) await sprawdz(m);
  }
}

module.exports = { name: 'anty podszywanie', events: { guildMemberAdd: sprawdz, guildMemberUpdate, userUpdate } };
