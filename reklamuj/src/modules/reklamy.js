// 📢 Reklamuj™︲REKLAMY: „Moje Reklamy” klienta (edycja, przedłużenie, dodatki), akceptacja zmian na #zmiany-w-reklamach i lista reklam dla administracji.
// Pingi, koniec czasu i sprawdzanie linków leci samo – services/reklamy.js (tick co minutę, terminy z bazy).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const rk = require('../services/reklamy.js');
const proofy = require('../services/proofy.js');
const { Ad } = require('../db/models');
const { log } = require('../logs.js');
const cennik = require('./cennik.js');

const { e } = ui;
const A = config.ads;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);
const KONIEC = () => ODP('Ta reklama **już się** __skończyła__.', 'err');
const ID = /^[a-f0-9]{24}$/;
const jedna = (guildId, id, filtr = {}) => (ID.test(String(id)) ? Ad.findOne({ _id: id, guildId, ...filtr }) : null);
// z wiadomości prywatnej → podmień ją, z panelu / komendy → nowa odpowiedź
const pokaz = (i, p) => (i.isFromMessage?.() || i.isMessageComponent?.() ? i.update(ui.forEdit(p)) : i.reply(p));

// ───────────── MOJE REKLAMY (Panel Klienta) ─────────────
const zostaloPingow = (ad) => ad.pings.length - ad.pingsDone;
function kartaKlienta(ad) {
  const pingi = zostaloPingow(ad);
  return ui.panel({
    title: 'Moje Reklamy',
    blocks: [
      [
        ui.row('Serwer', rk.linkSerwera(ad), e('discord')),
        ui.row('Miejsce', rk.gdzie(ad), e('hashtag')),
        ui.row('Koniec', ui.ts(ad.endAt), e('klepsydra')),
        ui.row('Przybyło Osób', ui.code(rk.wynik(ad)), e('wykres')),
        pingi > 0 ? ui.row('Zostało Pingów', ui.code(pingi), e('dzwonek')) : null,
        ad.inviteBadAt ? ui.quote('**Link** do serwera __nie działa__ - wklej **nowy**!', e('uwaga')) : null,
        ad.edit ? ui.quote('**Twoja zmiana** czeka na __akceptację__.', e('zegar')) : null,
      ].filter(Boolean).join('\n'),
    ],
    rows: [
      ui.buttons(ui.button(`rk:edit:${ad._id}`, 'Edytuj Reklamę', e('olowek')), ui.button(`rk:ext:${ad._id}`, 'Przedłuż', e('plus')), ad.kind === 'channel' ? ui.button(`rk:add:${ad._id}`, 'Dokup Dodatek', e('rakieta')) : null),
    ],
    ephemeral: true,
    footer: 'Panel Klienta',
  });
}
async function widokMoje(guild, userId) {
  const lista = await Ad.find({ guildId: guild.id, userId, status: 'active' }).sort({ endAt: 1 }).limit(25).lean();
  if (lista.length === 1) return kartaKlienta(lista[0]);
  return ui.panel({
    title: 'Moje Reklamy',
    blocks: [
      lista.length
        ? ui.zaczepka({ body: `**Masz u nas** ${ui.code(ui.odm(lista.length, 'reklama', 'reklamy', 'reklam'))}.`, cta: '**Wybierz** reklamę z menu __**poniżej**__!' }, 'megafon')
        : ui.quote('**Nie masz** teraz żadnej __reklamy__.', e('megafon')),
    ],
    rows: lista.length ? [ui.select('rk:moja', 'Wybierz reklamę...', lista.map((ad) => ({ label: `${ad.serverName} - do ${ui.dataTxt(ad.endAt)}`, value: String(ad._id), emoji: e(rk.kategoria(ad.kind === 'channel' ? 'kanal' : 'reklama')?.emoji || 'megafon') })))] : rk.przyciskPaneli(guild.id, 'cennik', 'Zobacz Cennik', 'koszyk'),
    ephemeral: true,
    footer: 'Panel Klienta',
  });
}

// ───────────── EDYCJA (klient, szkic na tickecie, administracja) ─────────────
const okienkoEdycji = (customId, ad) =>
  ui.modal(customId, 'Edytuj Reklamę', [
    { id: 'link', label: 'Link Do Serwera', max: 120, value: `discord.gg/${ad.invite}` },
    { id: 'text', label: 'Treść Reklamy', style: 'paragraph', min: 10, max: A.maxText, value: ad.text },
    { id: 'banner', label: 'Nowy Baner (Opcjonalnie)', type: 'file', required: false, maxValues: 1 },
  ]);
// okienko → { pola } (tylko to, co się zmieniło) albo { blad }
async function zmianyZOkienka(i, ad) {
  const link = ui.wartosc(i, 'link');
  const tresc = String(ui.wartosc(i, 'text')).trim();
  const plik = ui.pliki(i, 'banner')[0];
  if (tresc.length < 10) return { blad: '**Treść reklamy** jest za __krótka__.' };
  if (plik && !rk.czyObraz(plik)) return { blad: '**Baner** musi być zdjęciem: `PNG`, `JPG` albo `GIF`.' };
  const pola = {};
  if (rk.kodLinku(link) !== ad.invite || ad.inviteBadAt) {
    const zostalo = ad.endAt ? Math.max(0, (ad.endAt - Date.now()) / rk.DZIEN) : ad.days;
    const l = await rk.sprawdzLink(i.guild, link, zostalo);
    if (l.blad) return { blad: l.blad };
    if (l.code !== ad.invite || ad.inviteBadAt) Object.assign(pola, rk.daneSerwera(l), { inviteBadAt: null, inviteCheckedAt: new Date() });
  }
  if (tresc !== ad.text) pola.text = tresc;
  if (plik) {
    pola.banner = await rk.zapiszBaner(i.guild, plik, { user: i.user, serwer: pola.serverName || ad.serverName });
    if (!pola.banner) return { blad: '**Baner** się nie wgrał. Spróbuj __jeszcze raz__.' };
  }
  return Object.keys(pola).length ? { pola } : { blad: 'Nic się **nie** __zmieniło__.' };
}
const NAZWY = (pola) => [pola.text !== undefined ? 'Treść' : null, pola.invite ? 'Link' : null, pola.banner ? 'Baner' : null].filter(Boolean);
// inny serwer pod nowym linkiem → „Przybyło Osób” liczy się od nowa
const innySerwer = (ad, pola) => Boolean(pola.serverId && pola.serverId !== ad.serverId);
async function wprowadz(guild, ad, pola, { byId }) {
  if (innySerwer(ad, pola)) pola.membersStart = pola.membersLast;
  ad.set({ ...pola, edit: null });
  await ad.save();
  await rk.odswiezKarte(guild, ad, { nowyBaner: Boolean(pola.banner) });
  await log(guild, 'reklamy', 'Reklama Zmieniona', [...rk.wiersze(ad), ui.row('Zmienione', NAZWY(pola).map(ui.code).join(' '), e('olowek')), ui.row('Zatwierdza', byId ? `<@${byId}>` : ui.code('System'), e('tarcza'))]);
}

// karta na #zmiany-w-reklamach
async function doAkceptacji(i, ad, pola) {
  const guild = i.guild;
  if (ad.edit?.messageId) {
    // klient poprawił zmianę, zanim ktoś ją sprawdził – zostaje tylko najnowsza
    const stary = await guild.channels.fetch(ad.edit.channelId).catch(() => null);
    await stary?.messages.delete(ad.edit.messageId).catch(() => {});
  }
  const url = pola.banner ? `https://discord.com/channels/${guild.id}/${pola.banner.channelId}/${pola.banner.messageId}` : '';
  const zdjecia = url ? (await proofy.pokaz(guild, [{ url }])).map((p) => p.url) : [];
  const kanal = ids.channelId(guild.id, 'adReview') && (await guild.channels.fetch(ids.channelId(guild.id, 'adReview')).catch(() => null));
  if (!kanal) return false;
  const msg = await kanal.send(
    ui.panel({
      title: 'Zmiana Reklamy',
      small: true,
      blocks: [
        [ui.row('Klient', `<@${ad.userId}>`, e('osoba')), ui.row('Serwer', rk.linkSerwera({ ...ad.toObject(), ...pola }), e('discord')), ui.row('Miejsce', rk.gdzie(ad), e('hashtag')), innySerwer(ad, pola) ? ui.row('Stary Serwer', ui.code(ad.serverName), e('uwaga')) : null].filter(Boolean).join('\n'),
        ...(pola.text ? ['sep', `${ui.sekcja(e('olowek'), 'Nowa Treść:')}\n${pola.text.replace(/@(everyone|here)/gi, '@\u200b$1')}`] : []),
        ...(zdjecia.length ? ['sep', ui.sekcja(e('obraz'), 'Nowy Baner:'), { gallery: zdjecia }] : []),
      ],
      rows: [ui.buttons(ui.button(`rk:ok:${ad._id}`, 'Zaakceptuj', e('tak'), 'green'), ui.button(`rk:no:${ad._id}`, 'Odrzuć', e('nie'), 'red'))],
      footer: 'Zmiany W Reklamach',
    }),
  );
  ad.edit = { text: pola.text || '', invite: pola.invite || '', banner: pola.banner || null, at: new Date(), channelId: kanal.id, messageId: msg.id };
  await ad.save();
  return true;
}
const zobacz = (ad) => [ui.buttons(ui.linkButton(rk.linkDo(ad), 'Zobacz Reklamę', e('oko')))];
const kartaDecyzji = (ad, tytul, wiersze) => ui.panel({ title: tytul, small: true, blocks: [[ui.row('Klient', `<@${ad.userId}>`, e('osoba')), ui.row('Serwer', rk.linkSerwera(ad), e('discord')), ...wiersze].join('\n')], footer: 'Zmiany W Reklamach' });

// ───────────── ADMINISTRACJA (Panel Admina → Reklamy) ─────────────
async function widokAdmina(guildId) {
  const lista = await Ad.find({ guildId, status: 'active' }).sort({ endAt: 1 }).lean();
  return ui.panel({
    title: 'Reklamy',
    blocks: [
      lista.length
        ? ui.zaczepka({ body: `**Teraz wisi** ${ui.code(ui.odm(lista.length, 'reklama', 'reklamy', 'reklam'))}.`, cta: '**Wybierz** reklamę z menu __**poniżej**__!' }, 'megafon')
        : ui.quote('**Teraz** nie wisi żadna __reklama__.', e('megafon')),
    ],
    rows: [lista.length ? ui.select('rk:adm', 'Wybierz reklamę...', lista.map((ad) => ({ label: `${ad.serverName} - do ${ui.dataTxt(ad.endAt)}`, value: String(ad._id), emoji: e(ad.kind === 'channel' ? 'hashtag' : 'megafon') }))) : null, ui.buttons(ui.button('rk:new', 'Dodaj Reklamę', e('plus')))],
    ephemeral: true,
    footer: 'Panel Admina',
  });
}
const kartaAdmina = (ad) =>
  ui.panel({
    title: 'Reklama',
    blocks: [
      [
        ...rk.wiersze(ad),
        ui.row('Miejsce', rk.gdzie(ad), e('hashtag')),
        ui.row('Koniec', ui.ts(ad.endAt, 'f'), e('klepsydra')),
        ui.row('Pingi', ui.code(`${ad.pingsDone}/${ad.pings.length}`), e('dzwonek')),
        ui.row('Przybyło Osób', ui.code(rk.wynik(ad)), e('wykres')),
        ad.sellerId ? ui.row('Sprzedawca', `<@${ad.sellerId}>`, e('kadra')) : null,
      ].filter(Boolean).join('\n'),
    ],
    rows: [
      ui.select(`rk:act:${ad._id}`, 'Co robimy z tą reklamą?', [
        { label: 'Wyślij Ping', value: 'ping', emoji: e('dzwonek') },
        { label: 'Dodaj Dni', value: 'days', emoji: e('plus') },
        { label: 'Edytuj Reklamę', value: 'edit', emoji: e('olowek') },
        ...(ad.kind === 'channel' && !ad.top ? [{ label: 'Przenieś Na Samą Górę', value: 'top', emoji: e('gora') }] : []),
        { label: 'Zakończ Reklamę', value: 'end', emoji: e('kosz') },
      ]),
      ui.buttons(ui.button('rk:lista', 'Wróć', e('strzalki'))),
    ],
    ephemeral: true,
    footer: 'Panel Admina',
  });

async function handleAdmin(i, akcja, id) {
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'lista') return i.update(ui.forEdit(await widokAdmina(i.guildId)));
  if (akcja === 'new') {
    const lista = (await rk.paczki(i.guildId)).filter((p) => cennik.rodzaj(p) !== 'addon');
    if (!lista.length) return i.reply(ODP('**Cennik** jest __pusty__.', 'err'));
    return i.showModal(
      ui.modal('rk:newM', 'Dodaj Reklamę', [
        { id: 'user', label: 'Klient', type: 'user', maxValues: 1 },
        { id: 'key', label: 'Reklama', type: 'select', options: lista.map((p) => ({ label: rk.tytulPaczki(p), value: p.key, emoji: e(rk.kategoria(p.category).emoji) })) },
        { id: 'link', label: 'Link Do Serwera', placeholder: 'np. discord.gg/twojserwer', max: 120 },
        { id: 'text', label: 'Treść Reklamy', style: 'paragraph', min: 10, max: A.maxText },
        { id: 'banner', label: 'Baner (Opcjonalnie)', type: 'file', required: false, maxValues: 1 },
      ]),
    );
  }
  if (akcja === 'newM') {
    await i.deferReply({ flags: ui.EPH });
    const STOP = (tresc) => i.editReply(ui.forEdit(ODP(tresc, 'err')));
    const p = await rk.paczka(i.guildId, ui.wartosc(i, 'key'));
    const userId = ui.osoby(i, 'user')[0];
    const plik = ui.pliki(i, 'banner')[0];
    if (!p || !userId) return STOP('Wybierz **klienta** i __reklamę__.');
    if (plik && !rk.czyObraz(plik)) return STOP('**Baner** musi być zdjęciem: `PNG`, `JPG` albo `GIF`.');
    const l = await rk.sprawdzLink(i.guild, ui.wartosc(i, 'link'), p.days);
    if (l.blad) return STOP(l.blad);
    const ad = await cennik.nowySzkic({
      guildId: i.guildId, userId, kind: cennik.rodzaj(p), packageKey: p.key, title: rk.tytulPaczki(p), text: String(ui.wartosc(i, 'text')).trim(), days: p.days, ...rk.daneSerwera(l),
      banner: await rk.zapiszBaner(i.guild, plik, { user: i.user, serwer: l.name }), pings: rk.planPingow(p.ping, p.pings),
    });
    try {
      await rk.publikuj(i.guild, ad, { byId: i.user.id });
    } catch (err) {
      await Ad.deleteOne({ _id: ad._id });
      if (err.tekst) return STOP(err.tekst);
      throw err;
    }
    return i.editReply(ui.forEdit(ODP(`**Reklama** już wisi: ${rk.gdzie(ad)}`)));
  }

  const ad = await jedna(i.guildId, akcja === 'adm' ? i.values[0] : id, { status: 'active' });
  if (!ad) return i.reply(KONIEC());
  if (akcja === 'adm') return i.update(ui.forEdit(kartaAdmina(ad)));
  if (akcja === 'act') {
    const v = i.values[0];
    if (v === 'ping') return i.showModal(ui.modal(`rk:pingM:${ad._id}`, 'Wyślij Ping', [{ id: 'ping', label: 'Jaki Ping?', type: 'select', options: ['here', 'everyone'].map((p) => ({ label: rk.PING[p], value: p })) }]));
    if (v === 'days') return i.showModal(ui.modal(`rk:daysM:${ad._id}`, 'Dodaj Dni', [{ id: 'days', label: 'Ile Dni Dodać?', placeholder: 'np. 3', max: 3 }]));
    if (v === 'edit') return i.showModal(okienkoEdycji(`rk:admEditM:${ad._id}`, ad));
    if (v === 'end') return i.showModal(ui.modal(`rk:endM:${ad._id}`, 'Zakończ Reklamę', [{ id: 'reason', label: 'Powód (Klient Go Zobaczy)', placeholder: 'np. treść niezgodna z regulaminem', max: 200 }]));
    if (v === 'top') {
      await i.deferUpdate();
      await rk.naGore(i.guild, ad);
      return i.editReply(ui.forEdit(kartaAdmina(ad)));
    }
    return null;
  }
  await i.deferUpdate();
  if (akcja === 'pingM') {
    const kiedy = await rk.dodajPing(i.guild, ad, { byId: i.user.id, ping: ui.wartosc(i, 'ping') === 'everyone' ? 'everyone' : 'here' });
    await i.editReply(ui.forEdit(kartaAdmina(ad)));
    return i.followUp(ODP(kiedy ? `**Przed chwilą** był inny ping - ten poleci ${ui.ts(kiedy)}.` : '**Ping** __wysłany__!'));
  }
  if (akcja === 'daysM') {
    const days = Number(ui.wartosc(i, 'days'));
    if (!Number.isInteger(days) || days < 1 || days > 365) return i.followUp(ODP('Wpisz **liczbę dni** od __1 do 365__.', 'err'));
    await rk.przedluz(i.guild, ad, { days, byId: i.user.id });
    return i.editReply(ui.forEdit(kartaAdmina(ad)));
  }
  if (akcja === 'admEditM') {
    const z = await zmianyZOkienka(i, ad);
    if (z.blad) return i.followUp(ODP(z.blad, 'err'));
    await wprowadz(i.guild, ad, z.pola, { byId: i.user.id });
    return i.editReply(ui.forEdit(kartaAdmina(ad)));
  }
  if (akcja === 'endM') {
    await rk.zakoncz(i.guild, ad, ui.clean(ui.wartosc(i, 'reason')) || 'Decyzja administracji', { byId: i.user.id });
    return i.editReply(ui.forEdit(await widokAdmina(i.guildId)));
  }
  return null;
}

// ───────────── PRZYCISKI, MENU, OKIENKA ─────────────
const ADMIN = ['lista', 'new', 'newM', 'adm', 'act', 'pingM', 'daysM', 'admEditM', 'endM'];
async function handle(i) {
  const [, akcja, id] = i.customId.split(':');
  if (ADMIN.includes(akcja)) return handleAdmin(i, akcja, id);

  // decyzja o zmianie treści
  if (['ok', 'no', 'noM'].includes(akcja)) {
    if (!ids.isStaff(i.member)) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
    const ad = await jedna(i.guildId, id);
    if (!ad?.edit || (i.message && ad.edit.messageId !== i.message.id)) return i.update(ui.forEdit(ODP('Ta zmiana jest **już** __załatwiona__.', 'info')));
    if (ad.status !== 'active') return i.update(ui.forEdit(ODP('Ta reklama **już się** __skończyła__.', 'info')));
    if (akcja === 'no') return i.showModal(ui.modal(`rk:noM:${ad._id}`, 'Odrzuć Zmianę', [{ id: 'reason', label: 'Powód', placeholder: 'np. treść niezgodna z regulaminem', max: 200 }]));
    await i.deferUpdate();
    if (akcja === 'noM') {
      const powod = ui.clean(ui.wartosc(i, 'reason'));
      ad.edit = null;
      await ad.save();
      await i.editReply(ui.forEdit(kartaDecyzji(ad, 'Zmiana Odrzucona', [ui.row('Powód', ui.code(powod), e('info')), ui.row('Odrzuca', `<@${i.user.id}>`, e('nie'))])));
      await rk.napisz(i.guild, ad.userId, ui.panel({ title: 'Zmiana Odrzucona', small: true, blocks: [[ui.row('Serwer', ui.code(ad.serverName), e('discord')), ui.row('Powód', ui.code(powod), e('info'))].join('\n')], rows: rk.przyciskPaneli(i.guildId, 'clientPanel', 'Popraw Reklamę', 'olowek'), footer: 'Reklama' }));
      return log(i.guild, 'reklamy', 'Zmiana Odrzucona', [...rk.wiersze(ad), ui.row('Powód', ui.code(powod), e('info')), ui.row('Odrzuca', `<@${i.user.id}>`, e('tarcza'))], { user: i.user });
    }
    const pola = {};
    if (ad.edit.text) pola.text = ad.edit.text;
    if (ad.edit.banner?.messageId) pola.banner = { channelId: ad.edit.banner.channelId, messageId: ad.edit.banner.messageId, name: ad.edit.banner.name };
    if (ad.edit.invite) {
      const l = await rk.sprawdzLink(i.guild, ad.edit.invite);
      if (l.blad) return i.followUp(ODP(`**Nowy link** nie przeszedł: ${l.blad}`, 'err'));
      Object.assign(pola, rk.daneSerwera(l), { inviteBadAt: null, inviteCheckedAt: new Date() });
    }
    await wprowadz(i.guild, ad, pola, { byId: i.user.id });
    await i.editReply(ui.forEdit(kartaDecyzji(ad, 'Zmiana Przyjęta', [ui.row('Zmienione', NAZWY(pola).map(ui.code).join(' '), e('olowek')), ui.row('Przyjmuje', `<@${i.user.id}>`, e('tak'))])));
    return rk.napisz(i.guild, ad.userId, ui.panel({ title: 'Zmiana Przyjęta', small: true, blocks: [ui.quote('**Nowa wersja** Twojej reklamy już __wisi__!', e('tak'))], rows: zobacz(ad), footer: 'Reklama' }));
  }

  // klient – tylko własne reklamy
  const ad = await jedna(i.guildId, akcja === 'moja' ? i.values[0] : id, { userId: i.user.id, status: 'active' });
  if (!ad) return i.reply(KONIEC());
  if (akcja === 'moja') return pokaz(i, kartaKlienta(ad));
  if (akcja === 'edit') return i.showModal(okienkoEdycji(`rk:editM:${ad._id}`, ad));
  if (akcja === 'editM') {
    await i.deferReply({ flags: ui.EPH });
    const z = await zmianyZOkienka(i, ad);
    if (z.blad) return i.editReply(ui.forEdit(ODP(z.blad, 'err')));
    // sam nowy link do TEGO SAMEGO serwera wchodzi od razu – szkoda każdej godziny z martwym linkiem
    const samLink = z.pola.invite && z.pola.text === undefined && !z.pola.banner && !innySerwer(ad, z.pola);
    if (A.approveEdits && !samLink && (await doAkceptacji(i, ad, z.pola))) return i.editReply(ui.forEdit(ODP('**Zmiana** czeka na __akceptację__ - damy znać na PV.')));
    await wprowadz(i.guild, ad, z.pola, { byId: null });
    return i.editReply(ui.forEdit(ODP('**Reklama** __zmieniona__!')));
  }
  if (akcja === 'ext' || akcja === 'add') {
    const dodatki = akcja === 'add';
    const lista = (await rk.paczki(i.guildId)).filter((p) => (dodatki ? cennik.rodzaj(p) === 'addon' && !(p.effect === 'top' && ad.top) : cennik.rodzaj(p) === ad.kind));
    if (!lista.length) return i.reply(ODP('Tu **na razie** jest __pusto__.', 'info'));
    return i.reply(
      ui.panel({
        title: dodatki ? 'Dokup Dodatek' : 'Przedłuż Reklamę',
        blocks: [ui.zaczepka(dodatki ? { body: '**Czego** brakuje Twojej __reklamie__?', cta: '**Wybierz** dodatek z menu __**poniżej**__!' } : { body: '**Na ile** przedłużamy Twoją __reklamę__?', cta: '**Wybierz** czas z menu __**poniżej**__!' }, dodatki ? 'rakieta' : 'kalendarz')],
        rows: [ui.select(`cn:more:${ad._id}`, dodatki ? 'Wybierz dodatek...' : 'Wybierz czas...', lista.map((p) => ({ label: cennik.zCena(p), value: p.key, emoji: e(dodatki ? 'rakieta' : 'kalendarz') })))],
        ephemeral: true,
        footer: 'Panel Klienta',
      }),
    );
  }
  return null;
}

module.exports = { name: 'reklamy', prefix: 'rk', handle, tick: rk.tick, events: { channelDelete: rk.channelDelete }, widokMoje, widokAdmina, okienkoEdycji, zmianyZOkienka };
