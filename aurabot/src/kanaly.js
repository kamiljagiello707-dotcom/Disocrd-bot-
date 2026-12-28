// 🔮 Aurabot︲kanały, o których bot wie (funkcja → kanał), i kto co na nich może. Brakuje kanału? zapewnij() go zrobi w stylu serwera.
const { ChannelType, PermissionFlagsBits: P, OverwriteType } = require('./lib.js');
const serwery = require('./serwery.js');
const { poKolei } = require('./kolejka.js');

const GRUPY = {
  start: ['🚪', 'Start'], info: ['📌', 'Informacje'], pomoc: ['🎫', 'Pomoc'], zakupy: ['🛒', 'Zakupy'], spolecznosc: ['💬', 'Społeczność'], glosowe: ['🔊', 'Głosowe'], ekipa: ['🔒', 'Ekipa'], tickety: ['📬', 'Tickety'], statystyki: ['📊', 'Statystyki'],
};
// funkcja: [emotka, nazwa, grupa, dostęp, typ]
const KANALY = {
  weryfikacja: ['✅', 'weryfikacja', 'start', 'gosc'], powitania: ['👋', 'witamy', 'start', 'czytanie'], regulamin: ['📜', 'regulamin', 'start', 'czytanie'],
  ogloszenia: ['📢', 'ogłoszenia', 'info', 'czytanie'], faq: ['❓', 'faq', 'info', 'czytanie'], role: ['🔔', 'wybierz role', 'info', 'czytanie'], kadra: ['👥', 'nasza kadra', 'info', 'czytanie'], zaproszenia: ['📨', 'zaproszenia', 'info', 'czytanie'],
  tickety: ['🎫', 'stwórz ticketa', 'pomoc', 'czytanie'], asystent: ['🤖', 'zapytaj ai', 'pomoc', 'czytanie'], rekrutacja: ['💼', 'rekrutacja', 'pomoc', 'czytanie'], partnerstwa: ['🤝', 'partnerstwa', 'pomoc', 'czytanie'], partnerzy: ['🌍', 'nasi partnerzy', 'pomoc', 'czytanie'],
  produkty: ['🛒', 'nasze produkty', 'zakupy', 'czytanie'], platnosci: ['💳', 'metody płatności', 'zakupy', 'czytanie'], opinie: ['⭐', 'opinie', 'zakupy', 'czytanie'], legit: ['🧾', 'legit check', 'zakupy', 'czytanie'], klient: ['👛', 'panel klienta', 'zakupy', 'czytanie'], losowanie: ['🎲', 'wylosuj nagrodę', 'zakupy', 'czytanie'],
  czat: ['💬', 'czat', 'spolecznosc', 'wszyscy'], komendy: ['⌨️', 'komendy', 'spolecznosc', 'wszyscy'], konkursy: ['🎉', 'konkursy', 'spolecznosc', 'czytanie'], ankiety: ['📊', 'ankiety', 'spolecznosc', 'czytanie'], propozycje: ['💡', 'propozycje', 'spolecznosc', 'czytanie'],
  poziomy: ['🏆', 'poziomy', 'spolecznosc', 'czytanie'], urodziny: ['🎂', 'urodziny', 'spolecznosc', 'czytanie'], wlasny: ['📋', 'informacje', 'info', 'czytanie'],
  pokoje: ['➕', 'Stwórz Pokój', 'glosowe', 'wszyscy', 'glos'],
  panel: ['🔮', 'panel bota', 'ekipa', 'zarzad'], podania: ['📋', 'podania', 'ekipa', 'admin'], transkrypty: ['📄', 'transkrypty', 'ekipa', 'admin'], logi: ['🗂️', 'logi', 'ekipa', 'admin'],
};
const TYPY = { tekst: ChannelType.GuildText, glos: ChannelType.GuildVoice, ogloszenia: ChannelType.GuildAnnouncement, forum: ChannelType.GuildForum };
const DOSTEPY = ['wszyscy', 'czytanie', 'gosc', 'klient', 'ekipa', 'admin', 'zarzad'];

const b = (...l) => l.reduce((a, x) => a | x, 0n);
const PISANIE = b(P.SendMessages, P.CreatePublicThreads, P.CreatePrivateThreads, P.SendMessagesInThreads);
const MOJE = b(P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.EmbedLinks, P.AttachFiles, P.AddReactions, P.UseExternalEmojis, P.ManageMessages, P.PinMessages, P.ManageChannels, P.Connect, P.MoveMembers);
const POZIOMY = ['zarzad', 'admin', 'mod', 'pomoc'];
const roleEkipy = (guild, g, od = 'pomoc') => Object.entries(g.ekipa || {}).filter(([id, p]) => guild.roles.cache.has(id) && POZIOMY.indexOf(p) <= POZIOMY.indexOf(od)).map(([id]) => id);
const rola = (guild, g, k) => (guild.roles.cache.has(g.role?.[k]) ? g.role[k] : null);
const ukryty = (g) => Boolean(g.moduly?.weryfikacja?.wl && g.moduly.weryfikacja.dane?.ukryj);

// kto widzi i kto pisze: dostęp z listy powyżej → uprawnienia kanału
function nadpisy(guild, g, dostep) {
  const me = guild.members.me;
  const moje = MOJE & me.permissions.bitfield; // Discord nie przyjmie uprawnień, których bot sam nie ma
  const w = new Map();
  const dodaj = (id, allow = 0n, deny = 0n, type = OverwriteType.Role) => {
    const o = w.get(id) || { id, type, allow: 0n, deny: 0n };
    w.set(id, { ...o, allow: (o.allow | allow) & (type === OverwriteType.Member ? moje : me.permissions.bitfield), deny: (o.deny | deny) & me.permissions.bitfield });
  };
  const czlonek = rola(guild, g, 'czlonek');
  const chowaj = ukryty(g) && czlonek;
  const wszyscy = guild.id;
  const widzi = b(P.ViewChannel, P.ReadMessageHistory);
  if (dostep === 'wszyscy' && chowaj) { dodaj(wszyscy, 0n, P.ViewChannel); dodaj(czlonek, P.ViewChannel); }
  if (dostep === 'czytanie') {
    dodaj(wszyscy, 0n, chowaj ? PISANIE | P.ViewChannel : PISANIE);
    if (chowaj) dodaj(czlonek, widzi);
  }
  if (dostep === 'gosc') { dodaj(wszyscy, widzi, PISANIE); if (chowaj) dodaj(czlonek, 0n, P.ViewChannel); }
  if (['ekipa', 'admin', 'zarzad', 'klient'].includes(dostep)) {
    dodaj(wszyscy, 0n, P.ViewChannel | P.Connect);
    if (dostep === 'klient' && rola(guild, g, 'klient')) dodaj(g.role.klient, b(widzi, P.SendMessages, P.Connect));
    for (const id of roleEkipy(guild, g, { ekipa: 'pomoc', klient: 'pomoc', admin: 'admin', zarzad: 'zarzad' }[dostep])) dodaj(id, b(widzi, P.SendMessages, P.AttachFiles, P.Connect));
  } else if (['czytanie', 'gosc'].includes(dostep)) for (const id of roleEkipy(guild, g, 'admin')) dodaj(id, b(P.ViewChannel, P.SendMessages));
  if (moje) dodaj(me.id, moje, 0n, OverwriteType.Member);
  return [...w.values()].filter((o) => o.allow || o.deny);
}

const zyje = (guild, id) => (id && guild.channels.cache.get(id)) || null;
const kanal = (guild, g, funkcja) => zyje(guild, g.kanaly?.[funkcja]);

async function kategoria(guild, grupa, zapisz) {
  const { g, ui } = await serwery.ctx(guild);
  const jest = zyje(guild, g.kategorie?.[grupa]);
  if (jest) return jest;
  const [e, n] = GRUPY[grupa] || GRUPY.info;
  const k = await guild.channels.create({ name: ui.n.kategoria(e, n), type: ChannelType.GuildCategory, permissionOverwrites: ['ekipa', 'tickety'].includes(grupa) ? nadpisy(guild, g, 'ekipa') : [], reason: 'Aurabot' });
  await serwery.ustaw(guild, { [`kategorie.${grupa}`]: k.id });
  await zapisz?.('kanal', k.id);
  return k;
}
// kanał danej funkcji: istniejący albo nowy w swojej kategorii
const zapewnij = (guild, funkcja, zapisz) =>
  poKolei(`kanaly:${guild.id}`, async () => {
    const { g, ui } = await serwery.ctx(guild);
    const jest = kanal(guild, g, funkcja);
    if (jest) return jest;
    const [e, n, grupa, dostep, typ = 'tekst'] = KANALY[funkcja];
    const parent = await kategoria(guild, grupa, zapisz);
    const k = await guild.channels.create({ name: typ === 'glos' ? ui.n.glos(e, n) : ui.n.kanal(e, n), type: TYPY[typ], parent: parent.id, permissionOverwrites: nadpisy(guild, g, dostep), reason: 'Aurabot' });
    await serwery.ustaw(guild, { [`kanaly.${funkcja}`]: k.id });
    await zapisz?.('kanal', k.id);
    return k;
  });

const WYMAGANE = { ManageChannels: 'Zarządzanie kanałami', ManageRoles: 'Zarządzanie rolami', ViewChannel: 'Wyświetlanie kanałów', SendMessages: 'Wysyłanie wiadomości', EmbedLinks: 'Wyświetlanie podglądu linków', AttachFiles: 'Załączanie plików', ReadMessageHistory: 'Czytanie historii', ManageMessages: 'Zarządzanie wiadomościami' };
const brakuje = (guild) => Object.entries(WYMAGANE).filter(([k]) => !guild.members.me?.permissions.has(P[k])).map(([, n]) => n);

module.exports = { GRUPY, KANALY, TYPY, DOSTEPY, POZIOMY, nadpisy, kanal, kategoria, zapewnij, roleEkipy, rola, ukryty, brakuje, zyje };
