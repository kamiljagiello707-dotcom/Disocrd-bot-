// 🐒 JungleExchange︲OCHRONA SERWERA (Panel Ownera): co jest włączone, dozwolone strony, Zaufani, Kopia Serwera (i przywracanie), Sprawdź Serwer, Kwarantanna,
// Tryb RAID i Zamknij Serwer na przycisk. Czat i kary: modules/automod.js i antyscam.js, wejścia: antyraid.js, ataki od środka: antynuke.js i straznik.js.
// Mocne zabezpieczenia (MOCNE) wyłączy, a kopię i rangi z kwarantanny odda tylko założyciel serwera i Zaufani – przejęte konto zarządu tu nic nie zdziała.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const filtr = require('../services/filtr.js');
const kopia = require('../services/kopia.js');
const przeglad = require('../services/przeglad.js');
const straz = require('../services/straz.js');
const ustawienia = require('../services/ustawienia.js');
const zamek = require('../services/zamek.js');
const antyraid = require('./antyraid.js');
const { log } = require('../logs.js');

const { e } = ui;
const TX = config.texts.ochrona;
const STOPKA = config.texts.owner.title;
const FUNKCJE = [
  { id: 'links', icon: 'link' }, { id: 'ads', icon: 'megafon' }, { id: 'rynek', icon: 'wymiana' }, { id: 'scam', icon: 'oszust' }, { id: 'podszywanie', icon: 'osoba' }, { id: 'raid', icon: 'osoby' },
  { id: 'nuke', icon: 'tarcza', mocne: true }, { id: 'naprawa', icon: 'odswiez', mocne: true }, { id: 'boty', icon: 'ustawienia', mocne: true }, { id: 'straz', icon: 'korona', mocne: true },
].map((f) => ({ ...f, ...TX.items[f.id] }));
const karta = (title, blocks, rows = [], dane = {}) => ui.panel({ title, blocks, rows, ephemeral: true, footer: STOPKA, ...dane });
const kiedy = (d) => ui.ts(new Date(d).getTime() / 1000);

async function widok(guild) {
  const O = ustawienia.ochrona(guild.id);
  const nazwy = (on) => FUNKCJE.filter((f) => Boolean(O[f.id]) === on).map((f) => ui.code(f.name)).join(' ');
  const [on, off, kwarantanna] = [nazwy(true), nazwy(false), (await straz.lista(guild.id)).length];
  return karta(TX.title, [[on && ui.row(TX.on, on, e('tak')), off && ui.row(TX.off, off, e('nie'))].filter(Boolean).join('\n')], [
    ui.select('oc:zmien', TX.placeholder, FUNKCJE.map((f) => ({ label: `${O[f.id] ? 'Wyłącz' : 'Włącz'} ${f.name}`, description: f.text, value: f.id, emoji: e(f.icon) }))),
    ui.buttons(ui.button('oc:sprawdz', TX.check, e('lupa')), ui.button('oc:kopie', TX.copy, e('folder')), ui.button('oc:zaufani', TX.trusted, e('kadra')), ui.button('oc:strony', TX.sites, e('olowek'))),
    ui.buttons(
      antyraid.trwa(guild.id) ? ui.button('oc:off', TX.raidOff, e('otwarta'), 'green') : ui.button('oc:on', TX.raidOn, e('klodka'), 'red'),
      zamek.trwa(guild.id) ? ui.button('oc:otworz', TX.unlock, e('otwarta'), 'green') : ui.button('oc:zamknij', TX.lock, e('klodka'), 'red'),
      kwarantanna ? ui.button('oc:kwarantanna', TX.jail, e('zakaz')) : null,
    ),
  ]);
}
const zapisz = (i, zmiany, wiersze) =>
  ustawienia.zmienOchrone(i.guildId, zmiany).then(() => log(i.guild, 'ochrona', TX.title, [...wiersze, ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user: i.user }));

// ───────────── ZAUFANI ─────────────
const widokZaufanych = (guild) =>
  karta(TX.trusted, [[ui.quote(TX.trustedBody, e('kadra')), '', ui.row('Założyciel', `<@${guild.ownerId}>`, e('korona')), straz.zaufani(guild.id).length ? ui.row(TX.trusted, straz.zaufani(guild.id).map((x) => `<@${x}>`).join(' '), e('osoby')) : null].filter((x) => x !== null).join('\n')], [ui.buttons(ui.button('oc:zaufaniE', TX.trustedEdit, e('olowek')))]);

// ───────────── KOPIE ─────────────
async function widokKopii(guild) {
  const lista = await kopia.kopie(guild.id);
  const data = (d) => new Intl.DateTimeFormat('pl-PL', { timeZone: config.timezone, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(d));
  return karta(TX.copy, [[ui.quote(TX.copyBody, e('folder')), ...(lista.length ? ['', ui.row('Ostatnia', kiedy(lista[0].at), e('zegar'))] : [])].join('\n')], [
    lista.length ? ui.select('oc:kopia', TX.copyPick, lista.map((k) => ({ label: data(k.at), description: `${ui.odm(k.kanaly, 'kanał', 'kanały', 'kanałów')}, ${ui.odm(k.role, 'ranga', 'rangi', 'rang')}`, value: String(k._id), emoji: e('kalendarz') }))) : null,
    ui.buttons(ui.button('oc:kopiuj', TX.copyNow, e('plus'))),
  ]);
}
const nazwy = (tab) => `${tab.slice(0, 15).map((x) => ui.code(ui.tnij(x.name, 40))).join(' ')}${tab.length > 15 ? ` + ${tab.length - 15}` : ''}`;
async function brakiKopii(guild, id) {
  const b = await kopia.kopia(guild.id, id);
  if (!b) return ui.notice(TX.copyGone, 'err');
  const { role, kanaly } = await kopia.braki(guild, b);
  if (!role.length && !kanaly.length) return ui.notice(TX.copyNone, 'ok');
  return karta(TX.copy, [[ui.quote(TX.copyAsk, e('pytajnik')), '', kanaly.length ? ui.row('Kanały', nazwy(kanaly), e('hashtag')) : null, role.length ? ui.row('Rangi', nazwy(role), e('medal')) : null].filter((x) => x !== null).join('\n')], [ui.buttons(ui.button(`oc:przywroc:${id}`, TX.copyGo, e('odswiez'), 'green'))]);
}
async function przywroc(i, id) {
  const b = await kopia.kopia(i.guildId, id);
  if (!b) return i.editReply(ui.forEdit(ui.notice(TX.copyGone, 'err')));
  await i.editReply(ui.forEdit(ui.notice(ui.fill(TX.copyWork, { channel: ids.channelMention(i.guildId, 'logGuard', '#logi-ochrony') }), 'info')));
  const { role, kanaly } = await kopia.braki(i.guild, b);
  const w = await kopia.odtworz(i.guild, [...role, ...kanaly].map((x) => kopia.zeZdjecia(b, x.id)), TX.copy);
  const wiersze = [w.kanaly ? ui.row('Kanały', ui.code(w.kanaly), e('hashtag')) : null, w.role ? ui.row('Rangi', ui.code(w.role), e('medal')) : null, w.bledy ? ui.row('Nie Udało Się', ui.code(w.bledy), e('uwaga')) : null];
  await log(i.guild, 'ochrona', TX.copyDone, [...wiersze, ui.row('Zleca', `<@${i.user.id}>`, e('korona'))], { user: i.user, color: ui.KOLORY.ok });
  return i.editReply(ui.forEdit(karta(TX.copyDone, [wiersze.filter(Boolean).join('\n')], [], { color: ui.KOLORY.ok }))).catch(() => {});
}

// ───────────── SPRAWDŹ SERWER ─────────────
async function widokPrzegladu(guild) {
  const w = await przeglad.sprawdz(guild);
  const zle = w.filter((p) => !p.ok);
  const dobre = w.filter((p) => p.ok).map((p) => ui.code(p.nazwa)).join(' ');
  return karta(TX.check, [zle.length ? zle.map((p) => ui.li(p.co, e('nie'))).join('\n') : ui.quote(TX.checkOk, e('tarcza')), zle.length && dobre ? 'sep' : null, zle.length && dobre ? ui.row('W Porządku', dobre, e('tak')) : null].filter(Boolean), zle.some((p) => p.napraw) ? [ui.buttons(ui.button('oc:napraw', TX.checkFix, e('ustawienia'), 'green'))] : [], {
    color: zle.length ? ui.KOLORY.err : ui.KOLORY.ok,
  });
}

// ───────────── KWARANTANNA ─────────────
async function widokKwarantanny(guild) {
  const lista = await straz.lista(guild.id);
  if (!lista.length) return ui.notice(TX.jailNone, 'info');
  return karta(TX.jail, [ui.quote(TX.jailBody, e('zakaz'))], [ui.select('oc:oddaj', TX.jailPick, lista.map((q) => ({ label: q.userTag || q.userId, description: `${q.reason} (${ui.dataTxt(q.createdAt)})`, value: q.userId, emoji: e('osoba') })))]);
}

const TYLKO_ZAUFANI = ['kopiuj', 'kopia', 'przywroc', 'napraw', 'oddaj', 'otworz'];
async function handle(i) {
  if (!ids.isBoss(i.member) && !straz.zaufany(i.guild, i.user.id)) return i.reply(ui.notice(config.texts.errors.noOwner, 'err'));
  const [, akcja, arg] = i.customId.split(':');
  const zaufany = straz.zaufany(i.guild, i.user.id);
  if (TYLKO_ZAUFANI.includes(akcja) && !zaufany) return i.reply(ui.notice(TX.onlyTrusted, 'err'));
  if (akcja === 'zmien') {
    const f = FUNKCJE.find((x) => x.id === i.values[0]);
    if (!f) return i.reply(ui.notice(config.texts.errors.old, 'info'));
    const on = !ustawienia.ochrona(i.guildId)[f.id];
    if (!on && f.mocne && !zaufany) return i.reply(ui.notice(TX.onlyTrusted, 'err'));
    await i.deferUpdate();
    await zapisz(i, { [f.id]: on }, [ui.row(f.name, ui.code(on ? 'Włączone' : 'Wyłączone'), e(on ? 'tak' : 'nie'))]);
    return i.editReply(ui.forEdit(await widok(i.guild)));
  }
  if (akcja === 'strony')
    return i.showModal(ui.modal('oc:stronyM', TX.sites, [{ id: 'allow', label: 'Strony, Które Wolno Wrzucać', description: 'Po przecinku. Reszta linków znika.', style: 'paragraph', placeholder: 'np. tenor.com, youtube.com', value: ustawienia.ochrona(i.guildId).allow.join(', '), required: false, max: 900 }]));
  if (akcja === 'stronyM') {
    const allow = filtr.adresy(ui.wartosc(i, 'allow')).slice(0, 30);
    await i.deferUpdate();
    await zapisz(i, { allow }, [ui.row('Dozwolone Strony', ui.code(allow.join(', ') || 'żadna'), e('link'))]);
    return i.editReply(ui.forEdit(await widok(i.guild)));
  }
  if (akcja === 'zaufani') return i.reply(widokZaufanych(i.guild));
  if (akcja === 'zaufaniE' || akcja === 'zaufaniM') {
    if (!straz.zalozyciel(i.guild, i.user.id)) return i.reply(ui.notice(TX.onlyFounder, 'err'));
    if (akcja === 'zaufaniE') return i.showModal(ui.modal('oc:zaufaniM', TX.trusted, [{ id: 'osoby', label: 'Komu Ufasz W 100%?', description: 'Tych osób i botów ochrona nie zatrzyma', type: 'user', placeholder: 'Wybierz osoby...', value: straz.zaufani(i.guildId), maxValues: 15, required: false }]));
    const nowi = ui.osoby(i, 'osoby').filter((id) => id !== i.guild.ownerId);
    await i.deferUpdate();
    await ustawienia.ustaw(i.guildId, 'zaufani', nowi);
    await log(i.guild, 'ochrona', TX.trusted, [ui.row('Teraz', nowi.map((x) => `<@${x}>`).join(' ') || ui.code('Nikt'), e('osoby')), ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user: i.user });
    return i.editReply(ui.forEdit(widokZaufanych(i.guild)));
  }
  if (akcja === 'przywroc') {
    await i.deferUpdate();
    return przywroc(i, arg);
  }
  if (akcja === 'on' || akcja === 'off' || akcja === 'zamknij' || akcja === 'otworz') {
    await i.deferUpdate();
    if (akcja === 'on') await antyraid.wlacz(i.guild, { by: i.user });
    if (akcja === 'off') await antyraid.wylacz(i.guild, i.user);
    if (akcja === 'zamknij' || akcja === 'otworz') {
      const r = await (akcja === 'zamknij' ? zamek.zamknij(i.guild, i.user) : zamek.otworz(i.guild, antyraid.trwa(i.guildId)));
      const tytul = akcja === 'zamknij' ? 'Zamknięty Serwer' : 'Otwarty Serwer';
      if (r) await log(i.guild, 'ochrona', tytul, [ui.row(akcja === 'zamknij' ? 'Zamyka' : 'Otwiera', `<@${i.user.id}>`, e('korona')), r.od ? ui.row('Trwało', ui.code(ui.trwanie(Date.now() - r.od)), e('zegar')) : null, r.bledy ? ui.row('Nie Udało Się Na', ui.code(ui.odm(r.bledy, 'kanale', 'kanałach', 'kanałach')), e('uwaga')) : null], { user: i.user, color: akcja === 'zamknij' ? ui.KOLORY.err : ui.KOLORY.ok });
    }
    return i.editReply(ui.forEdit(await widok(i.guild)));
  }
  // reszta: osobna prywatna wiadomość albo podmiana tej, w której ktoś kliknął
  const wMiejscu = ['kopiuj', 'napraw', 'oddaj'].includes(akcja);
  await (wMiejscu ? i.deferUpdate() : i.deferReply({ flags: ui.EPH }));
  const pokaz = (p) => i.editReply(wMiejscu ? ui.forEdit(p) : ui.forReply(p));
  if (akcja === 'sprawdz') return pokaz(await widokPrzegladu(i.guild));
  if (akcja === 'napraw') {
    const w = await przeglad.napraw(i.guild);
    await log(i.guild, 'ochrona', TX.check, [ui.row('Naprawione', ui.code(w.ok), e('tak')), w.zle ? ui.row('Nie Udało Się', ui.code(w.zle), e('uwaga')) : null, ui.row('Zleca', `<@${i.user.id}>`, e('korona'))], { user: i.user });
    return pokaz(await widokPrzegladu(i.guild));
  }
  if (akcja === 'kopie') return pokaz(await widokKopii(i.guild));
  if (akcja === 'kopiuj') {
    await kopia.zrob(i.guild);
    await kopia.zapamietaj(i.guildId, { backupAt: Date.now() });
    return pokaz(await widokKopii(i.guild));
  }
  if (akcja === 'kopia') return pokaz(await brakiKopii(i.guild, i.values[0]));
  if (akcja === 'kwarantanna') return pokaz(await widokKwarantanny(i.guild));
  if (akcja === 'oddaj') {
    const ok = await require('./straznik.js').oddaj(i.guild, i.values[0], i.user);
    return pokaz(ui.notice(ui.fill(ok ? TX.jailDone : TX.jailNone, { user: i.values[0] }), ok ? 'ok' : 'info'));
  }
  return null;
}

module.exports = { name: 'ochrona serwera', prefix: 'oc', handle, widok, tick: zamek.tick };
