// 📢 Reklamuj™︲SILNIK REKLAM: własny kanał klienta albo wpis na #reklamy, pingi, data końca, sprawdzanie linku i sprzątanie.
// Wszystkie terminy (następny ping, koniec, przypomnienie) siedzą w bazie – po restarcie bota nic się nie gubi.
const { ChannelType, AttachmentBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const { log, kto } = require('../logs.js');
const proofy = require('./proofy.js');
const { categoryName, adChannelName } = require('../style/symbols.js');
const { Ad, Package, Guild, Counter, Ticket } = require('../db/models');

const A = config.ads;
const { e } = ui;
const MIN = 60 * 1000;
const H = 60 * MIN;
const DZIEN = 24 * H;
const MAX_W_KATEGORII = 50; // limit Discorda

// ───────────── cennik (pomocnicze) ─────────────
const kategoria = (id) => config.cennik.find((k) => k.id === id);
const paczka = (guildId, key) => Package.findOne({ guildId, key }).lean();
const paczki = (guildId, filtr = {}) => Package.find({ guildId, active: true, ...filtr }).sort({ order: 1, createdAt: 1 }).lean();
// „Własny Kanał Tydzień” – tak reklama nazywa się w tickecie, LC i historii
const tytulPaczki = (p) => `${kategoria(p.category)?.name || 'Reklama'} ${p.name}`.slice(0, 120);
const dni = (n) => ui.odm(n, 'dzień', 'dni', 'dni');
const osoby = (n) => ui.odm(n, 'osoba', 'osoby', 'osób');
const PING = { everyone: '@everyone', here: '@here', none: '' };
const pingTxt = (ping, ile) => (ile && ping !== 'none' ? `${ile}x ${PING[ping]}` : 'Bez Pingu');
// lista opłaconych pingów: planPingow('everyone', 2) → ['everyone', 'everyone']
const planPingow = (ping, ile) => (ping === 'none' ? [] : Array(Math.max(0, ile)).fill(ping));
const opisPingow = (lista) => ['everyone', 'here'].map((p) => [p, lista.filter((x) => x === p).length]).filter(([, n]) => n).map(([p, n]) => pingTxt(p, n)).join(' + ') || 'Bez Pingu';

// ───────────── link do serwera ─────────────
const LINK = /(?:discord(?:app)?\.com\/invite|discord\.gg(?:\/invite)?)\/([A-Za-z0-9-]{2,64})/i;
const kodLinku = (txt) => {
  const t = String(txt || '').trim();
  return LINK.exec(t)?.[1] || (/^[A-Za-z0-9-]{2,64}$/.test(t) ? t : null);
};
const adres = (kod) => `https://discord.gg/${kod}`;
const nieznane = (err) => err?.code === 10006 || err?.status === 404;

// → { code, serverId, name, icon, members, expiresAt } albo { blad: 'tekst dla klienta' }; dniMin = tyle dni link musi jeszcze działać
async function sprawdzLink(guild, txt, dniMin = 0) {
  const code = kodLinku(txt);
  if (!code) return { blad: 'Wklej link w formacie `discord.gg/kod`.', powod: '__nie działa__' };
  let inv;
  try {
    inv = await guild.client.fetchInvite(code);
  } catch (err) {
    if (nieznane(err)) return { blad: 'Ten link **nie działa**. Wklej __aktualne__ zaproszenie na swój serwer.', powod: '__nie działa__' };
    console.error('⚠️ Sprawdzanie linku:', err.message);
    return { blad: 'Discord **nie odpowiada**. Spróbuj __za chwilę__.', chwilowy: true };
  }
  if (!inv.guild) return { blad: 'To **nie jest** link do __serwera__.', powod: 'nie prowadzi do __serwera__' };
  if (inv.guild.id === guild.id) return { blad: 'To link do **naszego** serwera. Wklej link do __swojego__.', powod: 'prowadzi na __nasz serwer__' };
  if ([1, 3].includes(inv.guild.nsfwLevel)) return { blad: 'Serwerów **18+** __nie reklamujemy__.', powod: 'prowadzi na serwer __18+__' };
  const wygasa = inv.expiresAt ? new Date(inv.expiresAt) : null;
  if (wygasa && dniMin && wygasa.getTime() < Date.now() + dniMin * DZIEN) return { blad: `Ten link **wygasa** ${ui.ts(wygasa)}. Zrób zaproszenie, które __nie wygasa__.`, powod: `wygasa ${ui.ts(wygasa)}` };
  return { code: inv.code || code, serverId: inv.guild.id, name: ui.clean(inv.guild.name).slice(0, 100), icon: inv.guild.iconURL?.({ size: 256 }) || '', members: Number(inv.memberCount || 0), expiresAt: wygasa };
}
// klikalna nazwa serwera (bez nawiasów w nazwie – popsułyby link)
const linkSerwera = (ad) => `[${ui.code(String(ad.serverName || '').replace(/[[\]]/g, ''))}](${adres(ad.invite)})`;
const daneSerwera = (l) => ({ invite: l.code, serverId: l.serverId, serverName: l.name, serverIcon: l.icon, membersLast: l.members });

// ───────────── baner klienta ─────────────
// zdjęcie z okienka → kopia na #dowody (link z formularza żyje tylko dobę) → { channelId, messageId, name }
const WIADOMOSC = /channels\/\d+\/(\d{17,20})\/(\d{17,20})/;
const OBRAZ = /\.(png|jpe?g|gif|webp)$/i;
const czyObraz = (p) => Boolean(p && (/^image\/(png|jpe?g|gif|webp)/i.test(p.contentType || '') || OBRAZ.test(p.name || '')));
async function zapiszBaner(guild, plik, { user, serwer }) {
  if (!plik) return null;
  const [k] = await proofy.zapisz(guild, 'Baner Reklamy', [ui.row('Klient', kto(user), e('osoba')), ui.row('Serwer', ui.code(serwer), e('discord'))], [plik], { user });
  const m = WIADOMOSC.exec(k?.url || '');
  return m ? { channelId: m[1], messageId: m[2], name: k.name } : null;
}
// świeży plik do wysłania (null = nie ma – wtedy idzie nasz baner „Reklama”)
async function plikBanera(guild, baner) {
  if (!baner?.messageId) return null;
  const ch = await guild.channels.fetch(baner.channelId).catch(() => null);
  const msg = ch && (await ch.messages.fetch(baner.messageId).catch(() => null));
  const p = msg && proofy.plikiZ(msg).find((x) => OBRAZ.test(x.name));
  if (!p) return null;
  try {
    const res = await fetch(p.url, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return new AttachmentBuilder(Buffer.from(await res.arrayBuffer()), { name: `baner.${OBRAZ.exec(p.name)[1].toLowerCase()}` });
  } catch (err) {
    console.error('⚠️ Baner klienta:', err.message);
    return null;
  }
}

// ───────────── karta reklamy ─────────────
// klient nie zawoła @everyone treścią reklamy (pinguje tylko bot, tyle razy, ile jest opłacone)
const bezPingu = (s) => String(s ?? '').replace(/@(everyone|here)/gi, '@\u200b$1');
function karta(ad, { ping = '', plik = null, prywatnie = false, rows = [] } = {}) {
  const p = ui.panel({
    title: ui.tnij(ad.serverName || 'Reklama', 40),
    top: ping || undefined,
    mentions: ping ? { parse: ['everyone'] } : undefined,
    blocks: [
      { text: [ui.row('Osoby Na Serwerze', ui.code(ad.membersLast.toLocaleString('pl-PL')), e('osoby')), ui.row('Reklamuje', `<@${ad.userId}>`, e('osoba'))].join('\n'), ...(ad.serverIcon ? { thumbnail: ad.serverIcon } : {}) },
      'sep',
      bezPingu(ad.text),
    ],
    rows: [ui.buttons(ui.linkButton(adres(ad.invite), 'Dołącz Do Serwera', e('link'))), ...rows],
    banner: plik ? { url: `attachment://${plik.name}`, file: plik } : 'ad',
    footer: 'Reklama',
  });
  if (prywatnie) p.flags = ui.EPH;
  return p;
}
const podglad = async (guild, ad, rows = []) => karta(ad, { plik: await plikBanera(guild, ad.banner), prywatnie: true, rows });
const linkDo = (ad) => (ad.kind === 'channel' ? `https://discord.com/channels/${ad.guildId}/${ad.channelId}` : `https://discord.com/channels/${ad.guildId}/${ad.channelId}/${ad.messageId}`);
const gdzie = (ad) => (ad.kind === 'channel' ? `<#${ad.channelId}>` : linkDo(ad));

// ───────────── pingi ─────────────
// godzina pingów (config.ads.pingHour) w strefie serwera, w dniu, w którym wypada „t”
function oGodzinie(t) {
  const start = ui.poczatekDnia(new Date(t)).getTime();
  return start + A.pingHour * H;
}
// kiedy następny ping: pierwszy leci przy publikacji, reszta równo przez cały czas trwania
function nastepnyPing(ad, teraz = Date.now()) {
  if (ad.kind !== 'channel' || ad.pingsDone >= ad.pings.length || !ad.startAt || !ad.endAt) return null;
  const start = ad.startAt.getTime();
  const koniec = ad.endAt.getTime();
  const co = (koniec - start) / ad.pings.length;
  let t = oGodzinie(start + ad.pingsDone * co);
  const min = teraz + A.pingGapMin * MIN;
  while (t < min) t += DZIEN; // bot był wyłączony albo termin już minął – najbliższa 17:00
  return new Date(Math.min(t, Math.max(min, koniec - 2 * H))); // zawsze przed końcem reklamy
}
async function ostatniPing(guildId) {
  const x = await Ad.findOne({ guildId, lastPingAt: { $ne: null } }, { lastPingAt: 1 }).sort({ lastPingAt: -1 }).lean();
  return x?.lastPingAt?.getTime() || 0;
}

// ───────────── kanały klientów ─────────────
async function kategoriaNaKanal(guild) {
  const g = await Guild.findOne({ guildId: guild.id }, { adCategories: 1 }).lean();
  const lista = [ids.categoryId(guild.id, 'catAds'), ...(g?.adCategories || [])].filter(Boolean);
  for (const id of lista) {
    const kat = await guild.channels.fetch(id).catch(() => null);
    if (kat && guild.channels.cache.filter((c) => c.parentId === id).size < MAX_W_KATEGORII) return kat;
  }
  // wszystkie pełne (albo ktoś skasował kategorię) → bot robi kolejną, zaraz pod poprzednią
  const nr = lista.length + 1;
  const nazwa = categoryName(nr > 1 ? `Reklamy Klientów ${nr}` : 'Reklamy Klientów');
  const kat = await guild.channels.create({ name: nazwa, type: ChannelType.GuildCategory, permissionOverwrites: uprawnienia(guild, 'public'), reason: `${config.name} – miejsce na reklamy` });
  const poprzednia = lista.length && guild.channels.cache.get(lista[lista.length - 1]);
  if (poprzednia) await kat.setPosition(poprzednia.position + 1).catch(() => {});
  await Guild.updateOne({ guildId: guild.id }, { $push: { adCategories: kat.id } }, { upsert: true });
  return kat;
}
const uprawnienia = (guild, typ, klienci) => require('../setup.js').uprawnienia(guild, typ, state.get(guild.id).roles, guild.client.user.id, klienci);
const opisKanalu = (ad) => `discord.gg/${ad.invite} • do ${ui.dataTxt(ad.endAt)}`;
const nazwaKanalu = (ad) => adChannelName(ad.top ? A.topEmoji : A.channelEmoji, ad.serverName);

async function stworzKanal(guild, ad) {
  const parent = await kategoriaNaKanal(guild);
  // klient mógł wyjść z serwera – Discord nie przyjmie uprawnień dla osoby, której nie zna
  const klient = await guild.members.fetch(ad.userId).catch(() => null);
  const ch = await guild.channels.create({ name: nazwaKanalu(ad), type: ChannelType.GuildText, parent: parent.id, topic: opisKanalu(ad), permissionOverwrites: uprawnienia(guild, 'ad', klient ? [klient.id] : []), reason: `Reklama #${ad.number}` });
  if (ad.top) await ch.setPosition(0).catch(() => {});
  return ch;
}
const kanalReklamy = (guild, ad) => (ad.channelId ? guild.channels.fetch(ad.channelId).catch((err) => (err.code === 10003 || err.status === 404 ? 'brak' : null)) : Promise.resolve(null));

// wyślij kartę (na nowo) i skasuj poprzednią – tak działa każdy ping: reklama zawsze jest na dole kanału
async function wyslijKarte(guild, ad, ch, { ping = 'none' } = {}) {
  const stara = ad.messageId;
  const msg = await ch.send(karta(ad, { ping: PING[ping] || '', plik: await plikBanera(guild, ad.banner) }));
  ad.messageId = msg.id;
  ad.channelId = ch.id;
  await ad.save();
  if (A.reaction) await msg.react(ui.reakcja('serce', A.reaction)).catch(() => {});
  if (stara) await ch.messages.delete(stara).catch(() => {});
  return msg;
}
// popraw kartę po zmianie treści / linku / banera (bez pingu)
async function odswiezKarte(guild, ad, { nowyBaner = false } = {}) {
  const ch = await kanalReklamy(guild, ad);
  if (!ch || ch === 'brak') return false;
  const msg = ad.messageId && (await ch.messages.fetch(ad.messageId).catch(() => null));
  if (!msg) return Boolean(await wyslijKarte(guild, ad, ch));
  if (nowyBaner) {
    const p = karta(ad, { plik: await plikBanera(guild, ad.banner) });
    await msg.edit({ components: p.components, files: p.files, flags: p.flags, allowedMentions: { parse: [] }, attachments: [] });
  } else {
    // ten sam baner: plik już jest w wiadomości, odświeżamy sam tekst
    const nazwa = ad.banner && proofy.plikiZ(msg).find((x) => /^baner\./.test(x.name))?.name;
    await msg.edit(ui.forEdit(karta(ad, { plik: nazwa ? { name: nazwa } : null })));
  }
  if (ad.kind === 'channel' && ch.topic !== opisKanalu(ad)) await ch.setTopic(opisKanalu(ad), 'Zmiana reklamy').catch(() => {});
  return true;
}

// ───────────── publikacja, przedłużenie, dodatki, koniec ─────────────
const odswiezLicznik = (guild) => require('../panels/registry.js').refreshSoon(guild, 'admin');
const wiersze = (ad) => [
  ui.row('Klient', `<@${ad.userId}>`, e('osoba')),
  ui.row('Serwer', linkSerwera(ad), e('discord')),
  ui.row('Reklama', ui.code(ad.title), e('megafon')),
];

async function publikuj(guild, ad, { byId }) {
  const teraz = Date.now();
  const wspolny = ad.kind === 'post' && ids.channelId(guild.id, 'ads') && (await guild.channels.fetch(ids.channelId(guild.id, 'ads')).catch(() => null));
  if (ad.kind === 'post' && !wspolny) throw Object.assign(new Error('Brak kanału #reklamy'), { tekst: config.texts.errors.notSetup });
  if (!ad.number) ad.number = await Counter.nastepny(`${guild.id}:ads`);
  ad.sellerId = byId || ad.sellerId;
  ad.startAt = new Date(teraz);
  ad.endAt = new Date(teraz + ad.days * DZIEN);
  // świeża liczba osób z chwili publikacji – od niej liczy się „Przybyło Osób”
  const l = await sprawdzLink(guild, ad.invite);
  if (!l.blad) Object.assign(ad, daneSerwera(l));
  ad.membersStart = ad.membersLast;
  ad.pingsDone = 0;
  ad.messageId = null;
  const ch = wspolny || (await stworzKanal(guild, ad));
  const ping = ad.pings[0];
  ad.channelId = ch.id;
  try {
    await wyslijKarte(guild, ad, ch, { ping });
  } catch (err) {
    if (ad.kind === 'channel') await ch.delete('Reklama się nie wysłała').catch(() => {}); // pusty kanał nie zostaje
    throw err;
  }
  Object.assign(ad, { status: 'active', endedAt: null, endReason: '', remindedAt: null, inviteBadAt: null, inviteCheckedAt: new Date(teraz), edit: null });
  if (ping) Object.assign(ad, { pingsDone: 1, lastPingAt: new Date() });
  ad.nextPingAt = nastepnyPing(ad);
  await ad.save();
  odswiezLicznik(guild);
  await log(guild, 'reklamy', 'Reklama Opublikowana', [...wiersze(ad), ui.row('Miejsce', gdzie(ad), e('hashtag')), ui.row('Pingi', ui.code(opisPingow(ad.pings)), e('dzwonek')), ui.row('Koniec', ui.ts(ad.endAt, 'f'), e('kalendarz')), byId ? ui.row('Publikuje', `<@${byId}>`, e('tarcza')) : null], { user: await guild.client.users.fetch(ad.userId).catch(() => null) });
  return ad;
}

async function przedluz(guild, ad, { days, ping = 'none', pings = 0, byId }) {
  if (ad.status !== 'active') {
    // reklama zdążyła się skończyć – wraca od nowa z tą samą treścią
    Object.assign(ad, { days, pings: planPingow(ping, pings) });
    return publikuj(guild, ad, { byId });
  }
  ad.endAt = new Date(ad.endAt.getTime() + days * DZIEN);
  ad.days = Math.min(1000, ad.days + days);
  ad.pings.push(...planPingow(ping, pings));
  ad.remindedAt = null;
  ad.nextPingAt = nastepnyPing(ad);
  await ad.save();
  const ch = await kanalReklamy(guild, ad);
  if (ad.kind === 'channel' && ch && ch !== 'brak') await ch.setTopic(opisKanalu(ad), 'Przedłużenie reklamy').catch(() => {});
  await log(guild, 'reklamy', 'Reklama Przedłużona', [...wiersze(ad), ui.row('Dodane', ui.code(dni(days)), e('plus')), ui.row('Koniec', ui.ts(ad.endAt, 'f'), e('kalendarz')), byId ? ui.row('Zatwierdza', `<@${byId}>`, e('tarcza')) : null]);
  if (ad.kind === 'post' && ad.pingsDone < ad.pings.length) await pingTeraz(guild, ad, { byId }); // wpis na #reklamy: opłacony ping podbija go od razu
  return ad;
}

// dokupiony ping: leci jako następny w kolejce (przed zaplanowanymi)
async function dodajPing(guild, ad, { byId, ping = 'everyone' } = {}) {
  ad.pings.splice(ad.pingsDone, 0, ping);
  await ad.save();
  return pingTeraz(guild, ad, { byId });
}
// ping poza planem (dodatek albo administracja): leci od razu, a jak przed chwilą był inny – zaraz po odstępie
async function pingTeraz(guild, ad, { byId } = {}) {
  const wolne = (await ostatniPing(guild.id)) + A.pingGapMin * MIN;
  if (wolne > Date.now()) {
    ad.nextPingAt = new Date(ad.nextPingAt ? Math.min(wolne, ad.nextPingAt.getTime()) : wolne);
    await ad.save();
    return ad.nextPingAt;
  }
  await wykonajPing(guild, ad, { byId });
  return null;
}
async function wykonajPing(guild, ad, { byId } = {}) {
  const ch = await kanalReklamy(guild, ad);
  if (ch === 'brak') return zakoncz(guild, ad, 'Kanał usunięty');
  if (!ch) return null; // chwilowy błąd Discorda – spróbujemy za minutę
  const ping = ad.pings[ad.pingsDone];
  if (!ping) return null;
  // najpierw zapis, potem wysyłka: jak bot padnie w połowie, nikt nie dostanie dwóch pingów
  const poprzedni = ad.lastPingAt;
  ad.pingsDone += 1;
  ad.lastPingAt = new Date();
  ad.nextPingAt = nastepnyPing(ad);
  await ad.save();
  let msg;
  try {
    msg = await wyslijKarte(guild, ad, ch, { ping });
  } catch (err) {
    // nie poszło (np. brak uprawnień) – opłacony ping nie przepada, kolejna próba za 10 minut
    ad.pingsDone -= 1;
    ad.lastPingAt = poprzedni; // nic nie poleciało, więc odstęp między pingami nie blokuje reszty
    ad.nextPingAt = new Date(Date.now() + 10 * MIN);
    await ad.save();
    throw err;
  }
  await log(guild, 'reklamy', 'Ping Wysłany', [...wiersze(ad), ui.row('Ping', `${ui.code(PING[ping])} ${ui.code(`${ad.pingsDone}/${ad.pings.length}`)}`, e('dzwonek')), byId ? ui.row('Wysyła', `<@${byId}>`, e('tarcza')) : null]);
  return msg;
}

async function naGore(guild, ad) {
  ad.top = true;
  await ad.save();
  const ch = await kanalReklamy(guild, ad);
  if (!ch || ch === 'brak') return;
  await ch.setPosition(0).catch(() => {});
  require('./liczniki.js').zmien(ch, nazwaKanalu(ad), 'Kanał na samej górze');
}

// klient przeszedł na nowe konto: reklama i kanał idą za nim
async function przepisz(guild, ad, userId) {
  ad.userId = userId;
  await ad.save();
  if (ad.status !== 'active') return;
  const ch = await kanalReklamy(guild, ad);
  if (!ch || ch === 'brak') return;
  if (ad.kind === 'channel') {
    const klient = await guild.members.fetch(userId).catch(() => null);
    await ch.permissionOverwrites.set(uprawnienia(guild, 'ad', klient ? [klient.id] : []), 'Klient zmienił konto').catch((err) => console.error('⚠️ Uprawnienia reklamy:', err.message));
  }
  await odswiezKarte(guild, ad).catch((err) => console.error('⚠️ Karta reklamy:', err.message));
}

// ile osób przybyło od publikacji – wiersz tylko wtedy, gdy jest się czym pochwalić (w logach zawsze)
const przybylo = (ad, zawsze = false) => {
  const n = ad.membersLast - ad.membersStart;
  return n > 0 || zawsze ? ui.row('Przybyło Osób', ui.code(n > 0 ? `+${n}` : n), e('wykres')) : null;
};
const przyciskPaneli = (guildId, klucz, tekst, ikona) => {
  const url = ids.channelUrl(guildId, klucz);
  return url ? [ui.buttons(ui.linkButton(url, tekst, e(ikona)))] : [];
};
const napisz = async (guild, userId, payload) => {
  const u = await guild.client.users.fetch(userId).catch(() => null);
  return u ? u.send(payload).then(() => true).catch(() => false) : false; // klient mógł zamknąć PV
};

// koniec reklamy: kanał (albo wpis) znika, klient dostaje wynik na PV
async function zakoncz(guild, ad, powod = 'Koniec czasu', { byId = null, cicho = false } = {}) {
  if (ad.status === 'ended') return ad;
  const byla = ad.status === 'active';
  Object.assign(ad, { status: 'ended', endedAt: new Date(), endReason: String(powod).slice(0, 200), nextPingAt: null, edit: null });
  await ad.save();
  if (!byla) return ad; // zamówienie bez publikacji – nie ma czego sprzątać
  const l = await sprawdzLink(guild, ad.invite);
  if (!l.blad) {
    ad.membersLast = l.members;
    await ad.save();
  }
  const ch = await kanalReklamy(guild, ad);
  if (ch && ch !== 'brak') {
    if (ad.kind === 'channel') await ch.delete(`Reklama #${ad.number}: ${powod}`.slice(0, 400)).catch((err) => console.error('⚠️ Usuwanie kanału reklamy:', err.message));
    else if (ad.messageId) await ch.messages.delete(ad.messageId).catch(() => {});
  }
  odswiezLicznik(guild);
  await log(guild, 'reklamy', 'Reklama Zakończona', [...wiersze(ad), ui.row('Powód', ui.code(powod), e('info')), przybylo(ad, true), ad.pings.length ? ui.row('Pingi', ui.code(`${ad.pingsDone}/${ad.pings.length}`), e('dzwonek')) : null, byId ? ui.row('Kończy', `<@${byId}>`, e('tarcza')) : null], { user: await guild.client.users.fetch(ad.userId).catch(() => null) });
  if (!cicho)
    await napisz(guild, ad.userId, ui.panel({
      title: 'Koniec Reklamy',
      small: true,
      blocks: [[ui.row('Serwer', ui.code(ad.serverName), e('discord')), przybylo(ad), powod === 'Koniec czasu' ? null : ui.row('Powód', ui.code(powod), e('info'))].filter(Boolean).join('\n')],
      rows: przyciskPaneli(guild.id, 'cennik', 'Zamów Ponownie', 'koszyk'),
      footer: 'Reklama',
    }));
  return ad;
}

// ───────────── automat co minutę ─────────────
async function sprawdzZaproszenie(guild, ad) {
  const l = await sprawdzLink(guild, ad.invite);
  if (l.chwilowy) return;
  ad.inviteCheckedAt = new Date();
  if (!l.blad) {
    const inne = l.name !== ad.serverName || l.icon !== ad.serverIcon || l.members !== ad.membersLast;
    Object.assign(ad, daneSerwera(l), { inviteBadAt: null });
    await ad.save();
    if (inne) await odswiezKarte(guild, ad).catch((err) => console.error('⚠️ Karta reklamy:', err.message)); // na karcie zawsze świeża liczba osób
    return;
  }
  const pierwszyRaz = !ad.inviteBadAt;
  if (pierwszyRaz) ad.inviteBadAt = new Date();
  await ad.save();
  if (!pierwszyRaz) return;
  await napisz(guild, ad.userId, ui.panel({ title: 'Link Nie Działa', small: true, blocks: [[ui.row('Serwer', ui.code(ad.serverName), e('discord')), ui.row('Link', ui.code(`discord.gg/${ad.invite}`), e('link')), '', ui.cta('**Wklej** nowy link w **Moje Reklamy**, bo teraz __nikt nie wejdzie__!')].join('\n')], rows: przyciskPaneli(guild.id, 'clientPanel', 'Zmień Link', 'olowek'), footer: 'Reklama' }));
  await log(guild, 'reklamy', 'Link Nie Działa', [...wiersze(ad), ui.row('Miejsce', gdzie(ad), e('hashtag'))]);
}

async function tick(guild) {
  const teraz = Date.now();
  const aktywne = { guildId: guild.id, status: 'active' };
  // 1) koniec czasu
  for (const ad of await Ad.find({ ...aktywne, endAt: { $lte: new Date(teraz) } }).limit(20)) {
    // klient już zapłacił za przedłużenie, a sprzedawca jeszcze nie kliknął → reklama czeka max dobę, zamiast znikać
    const czeka = teraz - ad.endAt < DZIEN && (await Ticket.exists({ guildId: guild.id, status: 'open', realizedAt: null, 'order.kind': 'extend', 'order.adId': ad._id, $or: [{ paidClaimAt: { $ne: null } }, { paidAt: { $ne: null } }] }));
    if (!czeka) await zakoncz(guild, ad).catch((err) => console.error(`⚠️ Koniec reklamy #${ad.number}:`, err.message));
  }
  // 2) zaplanowane pingi – jeden na raz, z odstępem
  if (teraz - (await ostatniPing(guild.id)) >= A.pingGapMin * MIN) {
    const ad = await Ad.findOne({ ...aktywne, nextPingAt: { $lte: new Date(teraz) } }).sort({ nextPingAt: 1 });
    if (ad) await wykonajPing(guild, ad).catch((err) => console.error(`⚠️ Ping reklamy #${ad.number}:`, err.message));
  }
  // 3) „kończy się reklama” (tylko przy reklamach dłuższych niż samo przypomnienie)
  for (const ad of await Ad.find({ ...aktywne, remindedAt: null, endAt: { $lte: new Date(teraz + A.remindH * H) } }).limit(20)) {
    ad.remindedAt = new Date();
    await ad.save();
    if (ad.endAt - ad.startAt <= A.remindH * H * 1.5) continue;
    await napisz(guild, ad.userId, ui.panel({ title: 'Kończy Się Reklama', small: true, blocks: [[ui.row('Serwer', ui.code(ad.serverName), e('discord')), ui.row('Koniec', ui.ts(ad.endAt), e('klepsydra')), przybylo(ad)].filter(Boolean).join('\n')], rows: przyciskPaneli(guild.id, 'clientPanel', 'Przedłuż Reklamę', 'plus'), footer: 'Reklama' }));
  }
  // 4) czy linki klientów dalej działają (po kilka naraz, żeby nie męczyć Discorda)
  const stare = new Date(teraz - A.inviteCheckH * H);
  for (const ad of await Ad.find({ ...aktywne, inviteCheckedAt: { $lte: stare } }).sort({ inviteCheckedAt: 1 }).limit(5)) await sprawdzZaproszenie(guild, ad).catch((err) => console.error(`⚠️ Link reklamy #${ad.number}:`, err.message));
}

// ktoś skasował kanał klienta ręcznie → reklama się kończy
async function channelDelete(ch) {
  if (!ch?.guild) return;
  await Guild.updateOne({ guildId: ch.guild.id }, { $pull: { adCategories: ch.id } });
  const ad = await Ad.findOne({ channelId: ch.id, kind: 'channel', status: 'active' });
  if (ad) await zakoncz(ch.guild, ad, 'Kanał usunięty');
}

module.exports = {
  H, DZIEN, kategoria, paczka, paczki, tytulPaczki, dni, osoby, PING, pingTxt, planPingow, kodLinku, adres, sprawdzLink, linkSerwera, daneSerwera, czyObraz, zapiszBaner, karta, podglad, linkDo, gdzie,
  publikuj, przedluz, dodajPing, naGore, przepisz, zakoncz, odswiezKarte, przybylo, wiersze, napisz, przyciskPaneli, tick, channelDelete,
};
