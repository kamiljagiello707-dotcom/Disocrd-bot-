// Tickety: panel z menu → formularz → prywatny kanał z kartą → wycena → wpłata → realizacja → zamknięcie z transkryptem.
const { ChannelType, PermissionFlagsBits: P, MessageFlags } = require('discord.js');
const config = require('../config');
const ui = require('../style/ui');
const symbols = require('../style/symbols');
const ids = require('../ids');
const registry = require('../panels/registry');
const liczniki = require('../services/liczniki');
const platnosc = require('../services/platnosc');
const klienci = require('../services/klienci');
const { log } = require('../logs');
const { transkrypt } = require('../transcript');
const { odp, podmien, kwota: parsujKwote, nazwa, cooldown } = require('../util');
const { Ticket, Order, next } = require('../db/models');

const C = config.tickety;
const T = config.teksty;

// ─── Rejestr typów ──────────────────────────────────────────
const typy = new Map();
/** rejestrujTyp(id, { label, tytul, opis, ikona, emoji, kanal, platnosc, cta, pytania }) */
function rejestrujTyp(id, def) {
  typy.set(id, { id, ...def });
}
for (const t of C.typy) rejestrujTyp(t.id, t);

const ETAPY = {
  nowy: '⏳ Czeka Na Wycenę',
  do_zaplaty: '💸 Czeka Na Wpłatę',
  oplacone: '🛠️ W Realizacji',
  zrealizowane: '✅ Zrealizowane',
};

const otwarte = new Map(); // channelId → { id, ownerId, maPierwsza }
const cooldowny = new Map();
const ostatniRefreshPanelu = new Map();

const nr = (n) => `#${String(n).padStart(4, '0')}`;
const produktZ = (id) => config.produkty.find((p) => p.id === id) || null;

// ─── Panel ──────────────────────────────────────────────────
async function czasOdpowiedzi(guild) {
  const ostatnie = await Ticket.find({ guildId: guild.id, pierwszaOdpowiedz: { $ne: null } }, { createdAt: 1, pierwszaOdpowiedz: 1 })
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();
  if (ostatnie.length < 3) return C.odpisujemyW;
  const min = ostatnie.map((t) => (t.pierwszaOdpowiedz - t.createdAt) / 60000).sort((a, b) => a - b)[Math.floor(ostatnie.length / 2)];
  if (min < 1) return '1 min';
  if (min < 60) return `${Math.round(min)} min`;
  return `${Math.round(min / 60)} godz.`;
}

registry.register('tickety', {
  kanal: 'tickety',
  build: async (guild) =>
    ui.panel({
      title: 'Tickety',
      blocks: [ui.quote(T.tickety.zaczepka, 'ticket'), ui.row('Odpisujemy Zwykle W', ui.code(await czasOdpowiedzi(guild)), 'zegar'), ui.cta(T.tickety.cta)],
      rows: [ui.select('tk:otworz', T.tickety.placeholder, [...typy.values()].map((t) => ({ label: t.label, value: t.id, description: t.opis, ikona: t.ikona })))],
      banner: 'tickety',
      footer: 'Tickety',
    }),
});

// ─── Karta ticketu ──────────────────────────────────────────
function blokPlatnosci(t) {
  const m = platnosc.metoda(t.metoda);
  const linie = [ui.sekcja('Płatność', 'karta')];
  if (t.produkt) linie.push(ui.liRow('Produkt', ui.code(t.produkt)));
  if (t.cena != null) {
    linie.push(ui.liRow('Do Zapłaty', ui.code(ui.zl(platnosc.doZaplaty(t.cena, t.metoda)))));
    const prow = platnosc.prowizja(t.cena, t.metoda);
    if (prow > 0) linie.push(ui.liRow('W Tym Prowizja', ui.code(`${ui.zl(prow)} (${m.nazwa})`)));
  } else linie.push(ui.liRow('Do Zapłaty', ui.code('Wycena W Toku')));
  linie.push(ui.liRow('Status', ui.code(ETAPY[t.etap])));
  if (t.etap === 'do_zaplaty' && m?.dane) linie.push(ui.liRow('Dane Do Wpłaty', ui.code(m.dane)));
  return linie.join('\n');
}

async function karta(guild, t) {
  const typ = typy.get(t.typ) || { label: t.typ, tytul: 'TICKET', cta: '' };
  const owner = await guild.members.fetch(t.ownerId).catch(() => null);
  const avatar = owner?.displayAvatarURL({ size: 256 }) || guild.client.users.cache.get(t.ownerId)?.displayAvatarURL?.({ size: 256 });
  const S = ids.rolaId(guild, 'obsluga');

  const uzytkownik = [
    ui.sekcja('Informacje O Użytkowniku', 'user'),
    ui.liRow('Ping', `<@${t.ownerId}>`),
    ui.liRow('TAG', ui.code(t.ownerTag || owner?.user?.username || t.ownerId)),
    ui.liRow('ID', ui.code(t.ownerId)),
  ].join('\n');
  const zamowienie = [
    ui.sekcja('Informacje O Zamówieniu', 'paczka'),
    ui.liRow('ID Ticketa', ui.code(nr(t.num))),
    ui.liRow('Kategoria', ui.code(typ.label)),
    ...t.odpowiedzi.filter((o) => o.odpowiedz).map((o) => ui.liRow(o.pytanie, ui.code(o.odpowiedz.slice(0, 700)))),
  ].join('\n');
  const obsluga = [ui.sekcja('Obsługa', 'reka'), ui.liRow('Przejął', t.przejal ? `<@${t.przejal}>` : ui.code('Nikt'))].join('\n');

  return ui.panel({
    top: `${S ? `<@&${S}>` : ''} | <@${t.ownerId}>`,
    mentions: { users: [t.ownerId], roles: S ? [S] : [] },
    title: typ.tytul,
    blocks: [
      avatar ? { text: uzytkownik, thumbnail: avatar } : uzytkownik,
      'sep',
      zamowienie,
      'sep',
      typ.platnosc ? `${blokPlatnosci(t)}\n${obsluga}` : obsluga,
      'sep',
      ui.cta((typ.platnosc && C.ctaEtap?.[t.etap]) || typ.cta),
    ],
    rows: ui.stack(
      ui.button('tk:zamknij', 'Zamknij Ticketa', 'zamknij'),
      ui.button('tk:ustawienia', 'Ustawienia Ticketa', 'ustawienia'),
      t.przejal ? ui.button('tk:odprzejmij', 'Odprzejmij Ticketa', 'wyjscie') : ui.button('tk:przejmij', 'Przejmij Ticketa', 'reka'),
      ui.button('pw:zawolaj', config.powiadomienia.przycisk, 'dzwonek'),
    ),
    banner: 'ticket',
    footer: 'Tickety',
  });
}

async function odswiezKarte(guild, t) {
  const kanal = guild.channels.cache.get(t.channelId);
  if (!kanal || !t.kartaId) return;
  const msg = await kanal.messages.fetch(t.kartaId).catch(() => null);
  if (msg) await msg.edit(ui.doEdycji(await karta(guild, t))).catch((err) => console.warn(`[tickety] karta: ${err.message}`));
}

// ─── Otwieranie ─────────────────────────────────────────────
async function blokadaOtwarcia(i) {
  const istniejace = await Ticket.find({ guildId: i.guildId, ownerId: i.user.id, status: 'otwarty' }).lean();
  if (istniejace.length >= C.limitOtwartych) return ui.notice(`Spokojnie, **już masz** ticket <#${istniejace[0].channelId}>!`, 'err');
  const kiedy = cooldowny.get(`${i.guildId}:${i.user.id}`) || 0;
  if (kiedy > Date.now()) return ui.notice(T.odp.wolniej(ui.ts(kiedy)), 'err');
  return null;
}

function formularz(typ, { produkt } = {}) {
  const pola = typ.pytania.map((p) => {
    if (p.typ === 'metoda')
      return {
        id: p.id,
        label: p.label,
        typ: 'select',
        placeholder: 'Wybierz metodę...',
        opcje: config.platnosci.map((m) => ({ label: m.nazwa, value: m.id, description: `Prowizja ${m.prowizja}%`, ikona: m.ikona })),
      };
    if (p.typ === 'produkt')
      return {
        id: p.id,
        label: p.label,
        typ: 'select',
        placeholder: 'Wybierz bota...',
        opcje: config.produkty.filter((x) => !x.custom).map((x) => ({ label: x.nazwa, value: x.id, description: ui.zl(x.cena), ikona: x.ikona, default: x.id === produkt })),
      };
    return p;
  });
  return ui.modal(`tk:formularz:${typ.id}`, `${typ.emoji} ${ui.SEP} ${typ.label}`, pola);
}

/** Otwiera formularz (z panelu, z cennika albo z innego modułu). */
async function pokazFormularz(i, typId, opcje = {}) {
  const typ = typy.get(typId);
  if (!typ) return odp(i, ui.notice(T.odp.blad, 'err'));
  const blokada = await blokadaOtwarcia(i);
  if (blokada) return odp(i, blokada);
  return i.showModal(formularz(typ, opcje));
}

async function utworz(i, typ) {
  await i.deferReply({ flags: MessageFlags.Ephemeral });
  const blokada = await blokadaOtwarcia(i);
  if (blokada) return odp(i, blokada);
  const guild = i.guild;

  const odpowiedzi = [];
  let metoda = null;
  let produkt = null;
  let cena = null;
  for (const p of typ.pytania) {
    if (p.typ === 'metoda') {
      metoda = i.fields.getStringSelectValues(p.id)?.[0] || null;
      odpowiedzi.push({ id: p.id, pytanie: p.label, odpowiedz: platnosc.metoda(metoda)?.nazwa || '' });
    } else if (p.typ === 'produkt') {
      const pr = produktZ(i.fields.getStringSelectValues(p.id)?.[0]);
      if (pr) {
        produkt = pr.nazwa;
        cena = pr.cena;
      }
      odpowiedzi.push({ id: p.id, pytanie: p.label, odpowiedz: pr?.nazwa || '' });
    } else {
      odpowiedzi.push({ id: p.id, pytanie: p.label, odpowiedz: (i.fields.getTextInputValue(p.id) || '').trim() });
    }
  }
  if (!produkt && typ.id === 'zamowienie') produkt = odpowiedzi.find((o) => o.id === 'bot')?.odpowiedz?.slice(0, 80) || null;

  const num = await next(guild.id, 'ticket');
  const S = ids.rolaId(guild, 'obsluga');
  const nadpisania = [
    { id: guild.roles.everyone.id, deny: [P.ViewChannel] },
    { id: i.user.id, allow: [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.AttachFiles, P.EmbedLinks] },
    ...(S ? [{ id: S, allow: [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.AttachFiles, P.EmbedLinks, P.ManageMessages] }] : []),
    { id: guild.members.me.id, allow: [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.AttachFiles, P.EmbedLinks, P.ManageMessages, P.ManageChannels] },
  ];
  const opcjeKanalu = {
    name: symbols.ticket(typ, i.user.username),
    type: ChannelType.GuildText,
    topic: `Ticket ${nr(num)} • ${typ.label} • ${i.user.username} (${i.user.id})`,
    permissionOverwrites: nadpisania,
    reason: `Ticket ${nr(num)}`,
  };
  const kat = ids.kategoriaId(guild, 'tickety');
  let kanal;
  try {
    kanal = await guild.channels.create({ ...opcjeKanalu, ...(kat ? { parent: kat } : {}) });
  } catch (err) {
    // pełna kategoria (50 kanałów) → tworzymy bez kategorii, żeby klient nie czekał
    kanal = await guild.channels.create(opcjeKanalu);
    console.warn(`[tickety] kanał bez kategorii: ${err.message}`);
  }

  const t = await Ticket.create({
    guildId: guild.id,
    num,
    channelId: kanal.id,
    ownerId: i.user.id,
    ownerTag: i.user.username,
    typ: typ.id,
    odpowiedzi,
    produkt,
    metoda,
    cena,
    etap: typ.platnosc && cena != null ? 'do_zaplaty' : 'nowy',
    ostatniKlient: new Date(),
  });
  otwarte.set(kanal.id, { id: String(t._id), ownerId: t.ownerId, maPierwsza: false });

  const msg = await kanal.send(await karta(guild, t));
  await msg.pin().catch(() => {});
  t.kartaId = msg.id;
  await t.save();
  cooldowny.set(`${guild.id}:${i.user.id}`, Date.now() + C.cooldownS * 1000);

  await odp(i, ui.notice(`**Gotowe!** Ticket czeka __tutaj__ ${kanal}`, 'ok'));
  await log(guild, 'tickety', 'Ticket Otwarty', [
    ['Kto', `${i.user} ${ui.code(i.user.username)}`],
    ['Ticket', `${kanal} ${ui.code(nr(num))}`],
    ['Kategoria', ui.code(typ.label)],
    produkt ? ['Produkt', ui.code(produkt)] : null,
  ]);
  registry.refreshSoon(guild, 'admin');
}

// ─── Zamykanie ──────────────────────────────────────────────
async function usunKanal(guild, t) {
  const kanal = guild.channels.cache.get(t.channelId);
  if (kanal) await kanal.delete(`Ticket ${nr(t.num)} zamknięty`).catch(() => {});
  await Ticket.updateOne({ _id: t._id }, { $set: { kanalUsuniety: true } });
}

/** Zamyka ticket: transkrypt → logi → PV z oceną → usunięcie kanału. Bezpieczne przy podwójnym kliknięciu. */
async function zamknij(guild, ticket, { kto = null, powod = 'Brak' } = {}) {
  const t = await Ticket.findOneAndUpdate(
    { _id: ticket._id, status: 'otwarty' },
    { $set: { status: 'zamkniety', zamknieto: new Date(), zamknal: kto?.id || guild.client.user.id, powod, zamknijPo: null } },
    { new: true },
  );
  if (!t) return false;
  otwarte.delete(t.channelId);
  const typ = typy.get(t.typ);
  const kanal = guild.channels.cache.get(t.channelId);
  const ktoNazwa = kto ? nazwa(kto) : config.marka.nazwa;

  let plik = null;
  if (kanal) {
    await kanal.send(ui.info([ui.quote(`Ticket **zamknie się** ${ui.ts(Date.now() + C.usunKanalPoS * 1000)}.`, 'zamknij')])).catch(() => {});
    try {
      const wynik = await transkrypt(kanal, t, { typLabel: typ?.label, zamknal: ktoNazwa, powod });
      plik = wynik.plik;
      await log(guild, 'transkrypty', 'Transkrypt', [
        ['Ticket', ui.code(nr(t.num))],
        ['Klient', `<@${t.ownerId}>`],
        ['Kategoria', ui.code(typ?.label || t.typ)],
        ['Wiadomości', ui.code(wynik.ile)],
      ], { files: [plik] });
    } catch (err) {
      console.warn(`[tickety] transkrypt: ${err.message}`);
    }
  }

  // PV do klienta: transkrypt + ocena
  const user = await guild.client.users.fetch(t.ownerId).catch(() => null);
  if (user) {
    const pv = ui.panel({
      title: 'Ticket Zamknięty',
      small: true,
      blocks: [
        ui.row('Ticket', ui.code(nr(t.num)), 'ticket'),
        ui.row('Zamknął', ui.code(ktoNazwa)),
        ui.row('Powód', ui.code(powod)),
        ...(plik ? [{ plik: plik.name }] : []),
        'sep',
        ui.cta('**Oceń** obsługę __**poniżej**__!'),
      ],
      rows: [[1, 2, 3, 4, 5].map((n) => ui.button(`oc:ocena:${t._id}:${n}`, String(n), 'gwiazda'))],
      files: plik ? [plik] : [],
      footer: 'Tickety',
    });
    await user.send(pv).catch(() => {});
  }

  await log(guild, 'tickety', 'Ticket Zamknięty', [
    ['Kto', kto ? `${kto} ${ui.code(ktoNazwa)}` : ui.code(ktoNazwa)],
    ['Ticket', ui.code(nr(t.num))],
    ['Klient', `<@${t.ownerId}>`],
    ['Powód', ui.code(powod)],
  ]);
  setTimeout(() => usunKanal(guild, t).catch(() => {}), C.usunKanalPoS * 1000);
  registry.refreshSoon(guild, 'admin');
  return true;
}

// ─── Akcje obsługi ──────────────────────────────────────────
async function infoWTickecie(guild, t, linie, { ping = false } = {}) {
  const kanal = guild.channels.cache.get(t.channelId);
  if (!kanal) return;
  await kanal
    .send(ui.info(linie, ping ? { top: `<@${t.ownerId}>`, mentions: { users: [t.ownerId] } } : {}))
    .catch((err) => console.warn(`[tickety] info: ${err.message}`));
}

async function ustawCene(guild, t, grosze, produkt, kto) {
  t.cena = grosze;
  if (produkt) t.produkt = produkt;
  if (t.etap === 'nowy') t.etap = 'do_zaplaty';
  await t.save();
  await odswiezKarte(guild, t);
  const m = platnosc.metoda(t.metoda);
  await infoWTickecie(
    guild,
    t,
    [
      ui.quote(`**Wycena gotowa!** Do zapłaty ${ui.code(ui.zl(platnosc.doZaplaty(grosze, t.metoda)))}.`, 'kasa'),
      ...(m ? [ui.row('Metoda', ui.code(m.nazwa))] : []),
      ...(m?.dane ? [ui.row('Dane Do Wpłaty', ui.code(m.dane))] : []),
      ui.cta('**Zapłać** i daj __znać__ tutaj!'),
    ],
    { ping: true },
  );
  await log(guild, 'zamowienia', 'Wycena', [
    ['Kto', `${kto}`],
    ['Ticket', `<#${t.channelId}> ${ui.code(nr(t.num))}`],
    ['Produkt', ui.code(t.produkt || '-')],
    ['Kwota', ui.code(ui.zl(grosze))],
  ]);
}

async function oznaczOplacone(guild, t, kto) {
  t.etap = 'oplacone';
  await t.save();
  await odswiezKarte(guild, t);
  await infoWTickecie(guild, t, [ui.quote('**Wpłata** __zaksięgowana__! Bierzemy się **do roboty**.', 'wplata')], { ping: true });
  await log(guild, 'zamowienia', 'Wpłata Potwierdzona', [
    ['Kto', `${kto}`],
    ['Ticket', `<#${t.channelId}> ${ui.code(nr(t.num))}`],
    ['Kwota', ui.code(ui.zl(platnosc.doZaplaty(t.cena, t.metoda)))],
  ]);
  registry.refreshSoon(guild, 'admin');
}

async function zrealizuj(guild, t, kto) {
  const produkt = t.produkt || typy.get(t.typ)?.label || 'Zamówienie';
  const order = await Order.create({ guildId: guild.id, userId: t.ownerId, produkt, kwota: t.cena, metoda: t.metoda, zrealizowal: kto.id, ticketNum: t.num });
  t.etap = 'zrealizowane';
  t.zrealizowano = new Date();
  t.zrealizowal = kto.id;
  t.zamowienieId = String(order._id);
  t.produkt = produkt;
  await t.save();
  const k = await klienci.poZakupie(guild, t.ownerId);
  await odswiezKarte(guild, t);

  const lc = ids.kanalId(guild, 'lc');
  await infoWTickecie(
    guild,
    t,
    [
      ui.quote('**Gotowe!** Twój __bot__ jest już **Twój**!', 'gotowe'),
      ...(lc ? [ui.row('Wystaw +rep', `<#${lc}>`, 'rep')] : []),
      ui.cta('Po **+rep** ticket __zamknie się sam__!'),
    ],
    { ping: true },
  );

  const user = await guild.client.users.fetch(t.ownerId).catch(() => null);
  if (user) {
    await user
      .send(
        ui.panel({
          title: 'Zamówienie',
          small: true,
          blocks: [
            ui.quote('**Gotowe!** Twój __bot__ czeka.', 'gotowe'),
            ui.row('Bot', ui.code(produkt)),
            ui.row('Kwota', ui.code(ui.zl(t.cena))),
            ui.row('Zrealizował', ui.code(nazwa(kto))),
            ...(k.nowa && k.obecna ? [ui.row('Nowa Ranga', ui.code(`${k.obecna.emoji} ${k.obecna.nazwa}`), 'korona')] : []),
            'sep',
            ui.row('Wzór LC', ui.code(`+rep @${nazwa(kto)} ${produkt} ${ui.zl(t.cena)}`), 'rep'),
            ...(lc ? [ui.cta(`**Wklej** go na <#${lc}>!`)] : []),
          ],
          footer: 'Zamówienia',
        }),
      )
      .catch(() => {});
  }
  await log(guild, 'zamowienia', 'Zamówienie Zrealizowane', [
    ['Klient', `<@${t.ownerId}>`],
    ['Produkt', ui.code(produkt)],
    ['Kwota', ui.code(ui.zl(t.cena))],
    ['Metoda', ui.code(platnosc.metoda(t.metoda)?.nazwa || '-')],
    ['Zrealizował', `${kto}`],
    ['Ticket', ui.code(nr(t.num))],
  ]);
  registry.refreshSoon(guild, 'admin');
}

// ─── Ustawienia (menu obsługi) ──────────────────────────────
function menuUstawien(t) {
  const typ = typy.get(t.typ);
  const opcje = [];
  if (typ?.platnosc) {
    opcje.push({ label: 'Ustaw Cenę', value: 'cena', description: 'Wycena dla klienta', ikona: 'kasa' });
    opcje.push({ label: 'Wpłata Jest', value: 'oplacone', description: 'Oznacz jako opłacone', ikona: 'wplata' });
    opcje.push({ label: 'Zrealizuj Zamówienie', value: 'zrealizuj', description: 'Oddaj bota, nalicz zakup', ikona: 'gotowe' });
  }
  opcje.push(
    { label: 'Dodaj Osobę', value: 'dodaj', description: 'Wpuść kogoś do ticketa', ikona: 'dodaj' },
    { label: 'Usuń Osobę', value: 'usun', description: 'Wyrzuć kogoś z ticketa', ikona: 'usun' },
    { label: 'Zmień Nazwę', value: 'nazwa', description: 'Nowa nazwa kanału', ikona: 'edytuj' },
    { label: 'Transkrypt', value: 'transkrypt', description: 'Plik HTML z rozmową', ikona: 'plik' },
    { label: 'Zamknij Z Powodem', value: 'powod', description: 'Zamknięcie z wpisanym powodem', ikona: 'zamknij' },
  );
  return ui.panel({
    title: 'Ustawienia Ticketa',
    small: true,
    blocks: [
      ui.row('Ticket', ui.code(nr(t.num)), 'ticket'),
      ...(typ?.platnosc ? [ui.row('Etap', ui.code(ETAPY[t.etap])), ui.row('Do Zapłaty', ui.code(t.cena != null ? ui.zl(platnosc.doZaplaty(t.cena, t.metoda)) : 'Wycena W Toku'))] : []),
    ],
    rows: [ui.select('tk:opcja', 'Wybierz, co chcesz zrobić...', opcje)],
    ephemeral: true,
  });
}

const modalPowod = () => ui.modal('tk:powod', 'Zamknij Z Powodem', [{ id: 'powod', label: 'Dlaczego zamykasz?', placeholder: 'np. sprawa załatwiona', max: 200 }]);

// ─── Router ─────────────────────────────────────────────────
async function ticketZKanalu(i) {
  return Ticket.findOne({ channelId: i.channelId, status: 'otwarty' });
}

async function handle(i) {
  const [, akcja, a1, a2] = i.customId.split(':');
  const guild = i.guild;

  if (akcja === 'otworz') {
    registry.refreshSoon(guild, 'tickety', 1500); // reset wyboru w menu panelu
    return pokazFormularz(i, i.values[0]);
  }
  if (akcja === 'kup') return pokazFormularz(i, 'gotowy', { produkt: a1 });
  if (akcja === 'typ') return pokazFormularz(i, a1);
  if (akcja === 'formularz') {
    const typ = typy.get(a1);
    if (!typ) return odp(i, ui.notice(T.odp.blad, 'err'));
    return utworz(i, typ);
  }

  // Ocena trafia tu z PV (bez serwera) – obsługuje ją moduł oceny
  const t = await ticketZKanalu(i);
  if (!t) return odp(i, ui.notice('Ten ticket jest **już zamknięty**.', 'err'));
  const staff = ids.czyObsluga(i.member);

  switch (akcja) {
    case 'zamknij': {
      if (!staff && i.user.id !== t.ownerId) return odp(i, ui.notice(T.odp.brakUprawnien, 'err'));
      return odp(
        i,
        ui.panel({
          title: 'Zamknięcie',
          small: true,
          blocks: [ui.quote('**Na pewno** zamknąć __ticket__?', 'uwaga')],
          rows: [[ui.button('tk:zamknijTak', 'Tak, Zamknij', 'zamknij', 'Danger'), ui.button('tk:zamknijPowod', 'Z Powodem', 'edytuj')]],
          ephemeral: true,
        }),
      );
    }
    case 'zamknijTak':
      if (!staff && i.user.id !== t.ownerId) return odp(i, ui.notice(T.odp.brakUprawnien, 'err'));
      await podmien(i, ui.notice('**Zamykam** ticket...', 'info'));
      return zamknij(guild, t, { kto: i.member, powod: staff ? 'Zamknięty przez obsługę' : 'Zamknięty przez klienta' });
    case 'zamknijPowod':
      if (!staff && i.user.id !== t.ownerId) return odp(i, ui.notice(T.odp.brakUprawnien, 'err'));
      return i.showModal(modalPowod());
    case 'powod': {
      if (!staff && i.user.id !== t.ownerId) return odp(i, ui.notice(T.odp.brakUprawnien, 'err'));
      const powod = i.fields.getTextInputValue('powod').trim() || 'Brak';
      await odp(i, ui.notice('**Zamykam** ticket...', 'info'));
      return zamknij(guild, t, { kto: i.member, powod });
    }
    case 'przejmij': {
      if (!staff) return odp(i, ui.notice(T.odp.brakUprawnien, 'err'));
      if (t.przejal && t.przejal !== i.user.id) return odp(i, ui.notice(`Ticket **już przejął** <@${t.przejal}>!`, 'err'));
      t.przejal = i.user.id;
      await t.save();
      await i.deferUpdate();
      await odswiezKarte(guild, t);
      await infoWTickecie(guild, t, [ui.quote(`${i.user} **przejął** Twój __ticket__!`, 'reka')]);
      return log(guild, 'tickety', 'Ticket Przejęty', [['Kto', `${i.user}`], ['Ticket', `<#${t.channelId}> ${ui.code(nr(t.num))}`]]);
    }
    case 'odprzejmij': {
      if (!staff) return odp(i, ui.notice(T.odp.brakUprawnien, 'err'));
      if (t.przejal && t.przejal !== i.user.id && !ids.czyAdmin(i.member)) return odp(i, ui.notice('To **nie Twój** ticket!', 'err'));
      t.przejal = null;
      await t.save();
      await i.deferUpdate();
      await odswiezKarte(guild, t);
      await infoWTickecie(guild, t, [ui.quote('**Ticket** wraca do __kolejki__.', 'wyjscie')]);
      return log(guild, 'tickety', 'Ticket Odprzejęty', [['Kto', `${i.user}`], ['Ticket', `<#${t.channelId}> ${ui.code(nr(t.num))}`]]);
    }
    case 'ustawienia':
      if (!staff) return odp(i, ui.notice(T.odp.brakUprawnien, 'err'));
      return odp(i, menuUstawien(t));
    case 'opcja': {
      if (!staff) return odp(i, ui.notice(T.odp.brakUprawnien, 'err'));
      const co = i.values[0];
      if (co === 'cena')
        return i.showModal(
          ui.modal('tk:cena', 'Ustaw Cenę', [
            { id: 'kwota', label: 'Ile do zapłaty?', placeholder: 'np. 49.99', max: 10, wartosc: t.cena != null ? (t.cena / 100).toFixed(2) : '' },
            { id: 'produkt', label: 'Co sprzedajesz?', placeholder: 'np. Bot Ticketów', max: 80, wartosc: t.produkt || '', wymagane: false },
          ]),
        );
      if (co === 'oplacone') {
        if (t.cena == null) return podmien(i, ui.notice('Najpierw **ustaw** __cenę__!', 'err'));
        if (t.etap !== 'do_zaplaty') return podmien(i, ui.notice(`Etap to już ${ui.code(ETAPY[t.etap])}.`, 'err'));
        await podmien(i, ui.notice('Wpłata **odhaczona**!', 'ok'));
        return oznaczOplacone(guild, t, i.user);
      }
      if (co === 'zrealizuj') {
        if (t.cena == null) return podmien(i, ui.notice('Najpierw **ustaw** __cenę__!', 'err'));
        if (t.etap === 'zrealizowane') return podmien(i, ui.notice('To zamówienie jest **już zrealizowane**.', 'err'));
        await podmien(i, ui.notice('Zamówienie **zrealizowane**!', 'ok'));
        return zrealizuj(guild, t, i.user);
      }
      if (co === 'dodaj' || co === 'usun')
        return podmien(
          i,
          ui.panel({
            title: co === 'dodaj' ? 'Dodaj Osobę' : 'Usuń Osobę',
            small: true,
            blocks: [ui.row('Ticket', ui.code(nr(t.num)), 'ticket')],
            rows: [ui.userSelect(`tk:${co}`, co === 'dodaj' ? 'Kogo dodać?' : 'Kogo usunąć?')],
            ephemeral: true,
          }),
        );
      if (co === 'nazwa')
        return i.showModal(ui.modal('tk:nazwa', 'Zmień Nazwę', [{ id: 'nazwa', label: 'Nowa nazwa kanału?', placeholder: 'np. bot-dla-marka', max: 60 }]));
      if (co === 'transkrypt') {
        await i.deferReply({ flags: MessageFlags.Ephemeral });
        const kanal = guild.channels.cache.get(t.channelId);
        const { plik, ile } = await transkrypt(kanal, t, { typLabel: typy.get(t.typ)?.label, zamknal: '-', powod: 'Podgląd' });
        return odp(i, ui.panel({ title: 'Transkrypt', small: true, blocks: [ui.row('Ticket', ui.code(nr(t.num)), 'plik'), ui.row('Wiadomości', ui.code(ile)), { plik: plik.name }], files: [plik], ephemeral: true }));
      }
      if (co === 'powod') return i.showModal(modalPowod());
      return null;
    }
    case 'cena': {
      if (!staff) return odp(i, ui.notice(T.odp.brakUprawnien, 'err'));
      const grosze = parsujKwote(i.fields.getTextInputValue('kwota'));
      if (!grosze) return odp(i, ui.notice('Zła kwota! Wpisz np. __49.99__.', 'err'));
      const produkt = (i.fields.getTextInputValue('produkt') || '').trim();
      await odp(i, ui.notice(`Cena **ustawiona**: ${ui.code(ui.zl(grosze))}`, 'ok'));
      return ustawCene(guild, t, grosze, produkt, i.user);
    }
    case 'dodaj':
    case 'usun': {
      if (!staff) return odp(i, ui.notice(T.odp.brakUprawnien, 'err'));
      const kanal = guild.channels.cache.get(t.channelId);
      const id = i.values[0];
      if (id === t.ownerId || id === guild.members.me.id) return podmien(i, ui.notice('Tej osoby **nie ruszamy**.', 'err'));
      if (akcja === 'dodaj') {
        await kanal.permissionOverwrites.edit(id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true });
        await Ticket.updateOne({ _id: t._id }, { $addToSet: { dodani: id } });
        await podmien(i, ui.notice(`Dodano <@${id}> do __ticketa__!`, 'ok'));
        await infoWTickecie(guild, t, [ui.quote(`<@${id}> **dołączył** do ticketa.`, 'dodaj')]);
      } else {
        await kanal.permissionOverwrites.delete(id).catch(() => {});
        await Ticket.updateOne({ _id: t._id }, { $pull: { dodani: id } });
        await podmien(i, ui.notice(`Usunięto <@${id}> z __ticketa__!`, 'ok'));
      }
      return log(guild, 'tickety', akcja === 'dodaj' ? 'Osoba Dodana' : 'Osoba Usunięta', [['Kto', `${i.user}`], ['Kogo', `<@${id}>`], ['Ticket', ui.code(nr(t.num))]]);
    }
    case 'nazwa': {
      if (!staff) return odp(i, ui.notice(T.odp.brakUprawnien, 'err'));
      const typ = typy.get(t.typ);
      const nowa = symbols.kanal(symbols.nick(i.fields.getTextInputValue('nazwa').replace(/\s+/g, '-')) || 'ticket', typ?.emoji);
      liczniki.ustaw(guild.channels.cache.get(t.channelId), nowa);
      return odp(i, ui.notice('**Gotowe!** Nowa nazwa wskoczy __za chwilę__.', 'ok'));
    }
    default:
      return null;
  }
}

// ─── Zdarzenia ──────────────────────────────────────────────
async function messageCreate(msg) {
  if (!msg.guild || msg.author.bot) return;
  const o = otwarte.get(msg.channelId);
  if (!o) return;
  if (msg.author.id === o.ownerId) {
    await Ticket.updateOne({ _id: o.id }, { $set: { ostatniKlient: new Date(), przypomniano: null } });
  } else if (ids.czyObsluga(msg.member)) {
    const set = { ostatniaObsluga: new Date() };
    if (!o.maPierwsza) {
      o.maPierwsza = true;
      await Ticket.updateOne({ _id: o.id, pierwszaOdpowiedz: null }, { $set: { pierwszaOdpowiedz: new Date() } });
    }
    await Ticket.updateOne({ _id: o.id }, { $set: set });
  }
}

async function channelDelete(kanal) {
  if (!otwarte.has(kanal.id)) return;
  otwarte.delete(kanal.id);
  const t = await Ticket.findOneAndUpdate(
    { channelId: kanal.id, status: 'otwarty' },
    { $set: { status: 'zamkniety', zamknieto: new Date(), powod: 'Kanał usunięty ręcznie', kanalUsuniety: true } },
    { new: true },
  );
  if (t) await log(kanal.guild, 'tickety', 'Ticket Usunięty', [['Ticket', ui.code(nr(t.num))], ['Klient', `<@${t.ownerId}>`], ['Powód', ui.code('Kanał usunięty ręcznie')]]);
}

async function guildMemberRemove(member) {
  const lista = await Ticket.find({ guildId: member.guild.id, ownerId: member.id, status: 'otwarty' });
  for (const t of lista) await zamknij(member.guild, t, { powod: 'Klient wyszedł z serwera' });
}

// ─── Co minutę ──────────────────────────────────────────────
async function tick(guild) {
  const teraz = Date.now();

  // 1) Zaplanowane zamknięcia (np. po +rep)
  for (const t of await Ticket.find({ guildId: guild.id, status: 'otwarty', zamknijPo: { $ne: null, $lte: new Date() } })) {
    await zamknij(guild, t, { powod: t.zamknijPowod || 'Automatycznie' });
  }

  // 2) Klient milczy po odpowiedzi obsługi → przypomnienie → auto zamknięcie
  const czekaja = await Ticket.find({
    guildId: guild.id,
    status: 'otwarty',
    etap: { $ne: 'zrealizowane' },
    ostatniaObsluga: { $ne: null, $lte: new Date(teraz - C.przypomnijPoH * 3600e3) },
    $expr: { $gt: ['$ostatniaObsluga', { $ifNull: ['$ostatniKlient', new Date(0)] }] },
  });
  for (const t of czekaja) {
    if (!t.przypomniano) {
      t.przypomniano = new Date();
      await t.save();
      const kiedy = ui.ts(t.ostatniaObsluga.getTime() + C.zamknijPoH * 3600e3);
      await infoWTickecie(guild, t, [ui.quote('**Czekamy** na __Twoją odpowiedź__!', 'klepsydra'), ui.row('Auto Zamknięcie', kiedy, 'zegar')], { ping: true });
      const user = await guild.client.users.fetch(t.ownerId).catch(() => null);
      await user
        ?.send(
          ui.panel({
            title: 'Przypomnienie',
            small: true,
            blocks: [ui.quote('**Czekamy** na __Twoją odpowiedź__!', 'klepsydra'), ui.row('Ticket', `<#${t.channelId}>`), ui.row('Auto Zamknięcie', kiedy, 'zegar')],
            rows: [ui.button(null, 'Przejdź Do Ticketa', 'link', 'Secondary', { url: `https://discord.com/channels/${guild.id}/${t.channelId}` })],
            footer: 'Tickety',
          }),
        )
        .catch(() => {});
    } else if (t.ostatniaObsluga.getTime() + C.zamknijPoH * 3600e3 <= teraz) {
      await zamknij(guild, t, { powod: 'Brak odpowiedzi klienta' });
    }
  }

  // 3) Sprzątanie: kanały zamkniętych ticketów, które przetrwały restart
  for (const t of await Ticket.find({ guildId: guild.id, status: 'zamkniety', kanalUsuniety: false, zamknieto: { $lte: new Date(teraz - 60e3) } })) {
    await usunKanal(guild, t);
  }

  // 4) Raz na godzinę: odśwież panel (realny czas odpowiedzi)
  if ((ostatniRefreshPanelu.get(guild.id) || 0) + 3600e3 <= teraz) {
    ostatniRefreshPanelu.set(guild.id, teraz);
    registry.refreshSoon(guild, 'tickety', 5000);
  }
}

async function onReady(client) {
  const lista = await Ticket.find({ status: 'otwarty', guildId: { $in: [...client.guilds.cache.keys()] } }, { channelId: 1, ownerId: 1, pierwszaOdpowiedz: 1 }).lean();
  for (const t of lista) otwarte.set(t.channelId, { id: String(t._id), ownerId: t.ownerId, maPierwsza: !!t.pierwszaOdpowiedz });
  console.log(`[tickety] otwartych: ${lista.length}`);
}

module.exports = {
  name: 'tickety',
  prefix: 'tk',
  handle,
  events: { messageCreate, channelDelete, guildMemberRemove },
  tick,
  onReady,
  // dla innych modułów
  rejestrujTyp,
  typy,
  zamknij,
  odswiezKarte,
  karta,
  infoWTickecie,
  pokazFormularz,
  ustawCene,
  zrealizuj,
  ETAPY,
  nr,
  _otwarte: otwarte,
  _cooldowny: cooldowny,
};
