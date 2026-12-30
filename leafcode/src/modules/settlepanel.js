// 🍂 LeafCode︲PANEL ROZLICZEŃ (administracja): ile jest do zebrania, ile już zebrane i kiedy następne rozliczenie. Menu: odhacz wpłatę
// (np. BLIK), daruj opłatę, zawieś za brak wpłaty, przypomnij wszystkim, kto płaci, kwota i termin, adres LTC (tylko właściciel), historia wpłat.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const ltc = require('../services/ltc.js');
const ustawienia = require('../services/ustawienia.js');
const rozliczenia = require('./settlements.js');
const zawieszenia = require('./suspensions.js');
const { Guild, Seller, Due } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const TX = config.texts.settlePanel;
const MAX_KWOTA = 1000; // PLN
const MAX_DNI = 60;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const zmienia = (i) => ui.row('Zmienia', `<@${i.user.id}>`, e('korona'));
const dni = (n) => ui.odm(n, 'dzień', 'dni', 'dni');

registry.register('settlePanel', async (guild) => {
  const [dlugi, [zebrane], kiedy, adres] = await Promise.all([
    rozliczenia.dlugi(guild.id),
    Due.aggregate([{ $match: { guildId: guild.id, paidAt: { $ne: null }, method: { $ne: rozliczenia.DAROWANE } } }, { $group: { _id: null, gr: { $sum: '$amountGr' } } }]),
    rozliczenia.nastepne(guild.id),
    rozliczenia.adres(guild.id),
  ]);
  const wiersze = [
    ui.row('Do pobrania', ui.code(ui.zl([...dlugi.values()].reduce((a, b) => a + b, 0))), e('pieniadze')),
    dlugi.size ? ui.row('Zaległości', ui.code(ui.odm(dlugi.size, 'osoba', 'osoby', 'osób')), e('nie')) : null,
    zebrane?.gr ? ui.row('Pobrano łącznie', ui.code(ui.zl(zebrane.gr)), e('portfel')) : null,
    kiedy ? ui.row('Następne rozliczenie', ui.code(ui.dataTxt(ui.naDate(kiedy))), e('kalendarz')) : null,
    ltc.czyAdres(adres) ? null : ui.linia(e('uwaga'), '**Brak adresu LTC.** Ustaw go w menu.'),
  ];
  return ui.panel({
    title: TX.title,
    blocks: [[...wiersze.filter(Boolean), '', ui.cta(TX.cta)].join('\n')],
    rows: [
      ui.select('pr:opt', TX.placeholder, [
        { label: 'Potwierdź wpłatę', description: 'Wpłata inną metodą niż LTC', value: 'paid', emoji: e('tak') },
        { label: 'Zwolnij z opłaty', description: 'Jednorazowe umorzenie opłaty', value: 'waive', emoji: e('prezent') },
        { label: 'Zawieś za brak wpłaty', description: 'Blokada nowych ticketów do czasu wpłaty', value: 'suspend', emoji: e('zakaz') },
        { label: 'Przypomnij wszystkim', description: 'PV do osób z zaległościami', value: 'remind', emoji: e('dzwonek') },
        { label: 'Osoby objęte rozliczeniami', description: 'Wyłączenie wybranych osób', value: 'who', emoji: e('osoby') },
        { label: 'Zmień kwotę i termin', description: 'Wysokość opłaty i okres', value: 'plan', emoji: e('kalendarz') },
        { label: 'Zmień adres LTC', description: 'Portfel do odbioru opłat', value: 'ltc', emoji: e('ltc') },
        { label: 'Historia wpłat', description: 'Ostatnie zarejestrowane wpłaty', value: 'history', emoji: e('zegar') },
      ]),
    ],
    banner: 'settlePanel',
    footer: TX.title,
  });
});

const karteczka = (title, blocks, rows = []) => ui.panel({ title, blocks, rows, ephemeral: true, footer: TX.title });
// nick do menu; kto wyszedł z serwera – sam nick konta
const nick = async (guild, id) => {
  const m = await guild.members.fetch(id).catch(() => null);
  return m ? sellers.czysty(m.displayName) : (await guild.client.users.fetch(id).catch(() => null))?.username || id;
};

// ───────────── ODHACZ / DARUJ ─────────────
const ODHACZ = {
  paid: { tytul: 'Potwierdź wpłatę', tresc: 'Wybierz osobę, której **wpłatę** chcesz potwierdzić.', ikona: 'tak', method: rozliczenia.RECZNIE, gotowe: 'Wpłata <@{id}> została **potwierdzona**: {kwota}' },
  waive: { tytul: 'Zwolnij z opłaty', tresc: 'Wybierz osobę do **zwolnienia z opłaty**.', ikona: 'prezent', method: rozliczenia.DAROWANE, gotowe: '<@{id}>: **zwolnienie z opłaty** {kwota}' },
  suspend: { tytul: 'Zawieś developera', tresc: 'Wybierz osobę z **nieopłaconym rozliczeniem**.', ikona: 'zakaz' },
};
async function ktoWisi(i, akcja) {
  const A = ODHACZ[akcja];
  // swojej opłaty nikt sobie nie odhaczy (poza właścicielem)
  const lista = [...(await rozliczenia.dlugi(i.guildId))].filter(([id]) => !ids.swojeKonto(i.member, id)).slice(0, 25);
  if (!lista.length) return ODP('Wszystkie rozliczenia są **opłacone**.', 'info');
  const opcje = await Promise.all(lista.map(async ([id, gr]) => ({ label: `${ui.tnij(await nick(i.guild, id), 60)} (${ui.zl(gr)})`, value: id })));
  return karteczka(A.tytul, [ui.zaczepka({ body: A.tresc, cta: 'Wybierz osobę z listy **poniżej**.' }, A.ikona)], [ui.select(`pr:${akcja}`, 'Wybierz osobę', opcje)]);
}
async function odhacz(i, akcja, id) {
  const A = ODHACZ[akcja];
  if (ids.swojeKonto(i.member, id)) return ODP(config.texts.errors.self, 'err');
  if (akcja === 'suspend') {
    const w = await zawieszenia.ustaw(i.guild, id, { byId: i.user.id, powod: zawieszenia.ROZLICZENIA });
    return ODP(w.blad || w.tekst, w.blad ? 'err' : 'ok');
  }
  const { gr, numery } = await rozliczenia.oplac(i.guild, id, { method: A.method, byId: i.user.id });
  if (!gr) return ODP('Ta osoba **nie ma** zaległości.', 'info');
  return karteczka(A.tytul, [ui.quote(ui.fill(A.gotowe, { id, kwota: ui.code(ui.zl(gr)) }), e('tak'))], [ui.buttons(ui.button(`pr:undo:${id}:${numery.slice(-12).join(',')}`, 'Cofnij', e('zwrot')))]);
}

// ───────────── OSOBY OBJĘTE ROZLICZENIAMI ─────────────
const wszyscy = async (i) => (await sellers.aktywni(i.guildId)).filter((s) => !ids.swojeKonto(i.member, s.userId)).slice(0, 25);
async function ktoPlaci(i) {
  const lista = await wszyscy(i);
  if (!lista.length) return ODP(config.texts.settlements.empty, 'info');
  const opcje = await Promise.all(lista.map(async (s) => ({ label: ui.tnij(await nick(i.guild, s.userId), 100), value: s.userId, default: !s.free })));
  return karteczka('Osoby objęte rozliczeniami', [ui.zaczepka({ body: 'Zaznaczone osoby otrzymują **rozliczenia okresowe**.', cta: 'Odznacz osobę, aby **wyłączyć ją** z kolejnych rozliczeń.' }, 'osoby')], [ui.select('pr:who', 'Wybierz osoby', opcje, { min: 0, max: opcje.length })]);
}
async function zapiszKtoPlaci(i) {
  const zmiany = [];
  for (const s of await wszyscy(i)) {
    const free = !i.values.includes(s.userId);
    if (free === s.free) continue;
    await Seller.updateOne({ _id: s._id }, { free });
    zmiany.push(ui.row(free ? 'Bez rozliczeń' : 'Z rozliczeniami', `<@${s.userId}>`, e(free ? 'minus' : 'plus')));
  }
  if (!zmiany.length) return ODP('**Brak zmian** do zapisania.', 'info');
  await sellers.poZmianie(i.guild);
  await log(i.guild, 'finanse', 'Osoby objęte rozliczeniami', [...zmiany, zmienia(i)], { user: i.user });
  return ODP('Lista osób objętych rozliczeniami została **zapisana**.');
}

// ───────────── KWOTA I TERMIN ─────────────
// „24.12.2026” → „2026-12-24” (null = nie ma takiego dnia)
const zDaty = (txt) => {
  const m = /^\s*(\d{1,2})[.\-/ ](\d{1,2})[.\-/ ](\d{4})\s*$/.exec(txt);
  const d = m && `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return d && !Number.isNaN(ui.naDate(d).getTime()) && ui.plusDni(d, 0) === d ? d : null;
};
async function okienkoPlanu(i) {
  const kiedy = await rozliczenia.nastepne(i.guildId);
  return i.showModal(
    ui.modal('pr:planM', 'Kwota i termin', [
      { id: 'kwota', label: `Kwota na osobę (${config.currency})`, placeholder: 'np. 5', value: (ustawienia.wez(i.guildId, 'settleGr') / 100).toFixed(2), max: 10 },
      { id: 'dni', label: 'Okres rozliczeniowy (dni)', placeholder: 'np. 5', value: ustawienia.wez(i.guildId, 'settleDays'), max: 3 },
      { id: 'data', label: 'Najbliższe rozliczenie', placeholder: 'np. 24.12.2026', value: kiedy ? ui.dataTxt(ui.naDate(kiedy)) : '', required: false, max: 12 },
    ]),
  );
}
async function zapiszPlan(i) {
  const gr = ui.grosze(ui.wartosc(i, 'kwota'));
  const ile = Number(ui.wartosc(i, 'dni'));
  const data = String(ui.wartosc(i, 'data') || '').trim();
  const dzien = data ? zDaty(data) : '';
  if (!gr || gr > MAX_KWOTA * 100) return i.reply(ODP(`**Kwotę** podaj jako liczbę do ${ui.code(ui.kwota(MAX_KWOTA))}.`, 'err'));
  if (!Number.isInteger(ile) || ile < 1 || ile > MAX_DNI) return i.reply(ODP(`**Liczba dni** musi mieścić się w zakresie od ${ui.code(1)} do ${ui.code(MAX_DNI)}.`, 'err'));
  if (data && !dzien) return i.reply(ODP(`**Datę** podaj w formacie ${ui.code(ui.dataTxt())}.`, 'err'));
  if (dzien && dzien < ui.dzien()) return i.reply(ODP('Podana **data** już minęła.', 'err'));
  await i.deferReply({ flags: ui.EPH });
  const [gid, bylo] = [i.guildId, { gr: ustawienia.wez(i.guildId, 'settleGr'), ile: ustawienia.wez(i.guildId, 'settleDays'), dzien: await rozliczenia.nastepne(i.guildId) }];
  if (gr !== bylo.gr) await ustawienia.ustaw(gid, 'settleGr', gr);
  if (ile !== bylo.ile) await ustawienia.ustaw(gid, 'settleDays', ile);
  // bez developerów nie ma czego planować – termin ustawi się sam razem z pierwszą osobą
  if (dzien && dzien !== bylo.dzien && bylo.dzien) await Guild.updateOne({ guildId: gid }, { settleNext: dzien });
  const jest = await rozliczenia.nastepne(gid);
  const data2 = (d) => ui.code(ui.dataTxt(ui.naDate(d)));
  const zmiany = [
    gr === bylo.gr ? null : ui.row('Kwota', `${ui.code(ui.zl(bylo.gr))} ➜ ${ui.code(ui.zl(gr))}`, e('pieniadze')),
    ile === bylo.ile ? null : ui.row('Okres rozliczeniowy', `${ui.code(dni(bylo.ile))} ➜ ${ui.code(dni(ile))}`, e('zegar')),
    jest === bylo.dzien ? null : ui.row('Najbliższe rozliczenie', `${data2(bylo.dzien)} ➜ ${data2(jest)}`, e('kalendarz')),
  ].filter(Boolean);
  if (!zmiany.length) return i.editReply(ui.forReply(ODP('**Brak zmian** do zapisania.', 'info')));
  for (const k of ['settlements', 'settlePanel']) registry.refreshSoon(i.guild, k, 1000);
  await log(i.guild, 'finanse', 'Zmiana rozliczeń', [...zmiany, zmienia(i)], { user: i.user });
  return i.editReply(ui.forReply(ODP(`Ustawienia zapisane: ${ui.code(ui.zl(gr))} od osoby co ${ui.code(dni(ile))}.`)));
}

// ───────────── ADRES LTC ─────────────
async function okienkoLtc(i) {
  if (!ids.isOwner(i.member)) return i.reply(ODP(config.texts.errors.noOwner, 'err'));
  return i.showModal(ui.modal('pr:ltcM', 'Adres LTC', [{ id: 'adres', label: 'Adres do rozliczeń', description: 'Na ten adres developerzy przesyłają opłaty', placeholder: 'np. ltc1q...', value: await rozliczenia.adres(i.guildId), max: 100 }]));
}
async function zapiszLtc(i) {
  if (!ids.isOwner(i.member)) return i.reply(ODP(config.texts.errors.noOwner, 'err'));
  const adres = String(ui.wartosc(i, 'adres') || '').replace(/\s+/g, '');
  if (!ltc.czyAdres(adres)) return i.reply(ODP('Podany **adres LTC** jest nieprawidłowy.', 'err'));
  await i.deferReply({ flags: ui.EPH });
  const bylo = await rozliczenia.adres(i.guildId);
  if (bylo === adres) return i.editReply(ui.forReply(ODP('**Brak zmian** do zapisania.', 'info')));
  await Guild.updateOne({ guildId: i.guildId }, { ltcAddress: adres }, { upsert: true });
  registry.refreshSoon(i.guild, 'settlePanel', 1000);
  await log(i.guild, 'finanse', 'Nowy adres LTC', [bylo ? ui.row('Poprzedni', ui.code(bylo), e('minus')) : null, ui.row('Nowy', ui.code(adres), e('plus')), zmienia(i)], { user: i.user });
  return i.editReply(ui.forReply(ODP(`Nowy adres do rozliczeń: ${ui.code(adres)}`)));
}

// ───────────── HISTORIA I PRZYPOMNIENIE ─────────────
async function historia(i) {
  const lista = await Due.find({ guildId: i.guildId, paidAt: { $ne: null } }).sort({ paidAt: -1 }).limit(15).lean();
  if (!lista.length) return ODP('Brak **zarejestrowanych wpłat**.', 'info');
  return karteczka('Historia wpłat', [ui.numery('Ostatnie wpłaty', lista.map((d) => `<@${d.sellerId}> [${ui.zl(d.amountGr)}] ${d.txid ? rozliczenia.linkTx(d.txid) : `[${d.method}]`} ${ui.ts(d.paidAt)}`))]);
}
const ostatnio = new Map(); // guildId → kiedy poszło (raz na 10 min, żeby nikt nie dostał serii PV)
async function przypomnij(i) {
  const kiedy = ostatnio.get(i.guildId) || 0;
  if (Date.now() - kiedy < 10 * 60 * 1000) return ODP(ui.fill(config.texts.errors.cooldown, { when: ui.ts(kiedy / 1000 + 600) }), 'err');
  ostatnio.set(i.guildId, Date.now());
  const n = await rozliczenia.przypomnijWszystkim(i.guild);
  return n ? ODP(`Przypomnienie wysłano do ${ui.code(ui.odm(n, 'osoby', 'osób', 'osób'))}.`) : ODP('Wszystkie rozliczenia są **opłacone**.', 'info');
}

// ───────────── OBSŁUGA ─────────────
const WIDOKI = { paid: (i) => ktoWisi(i, 'paid'), waive: (i) => ktoWisi(i, 'waive'), suspend: (i) => ktoWisi(i, 'suspend'), remind: przypomnij, who: ktoPlaci, history: historia };
async function handle(i) {
  const [, akcja, id, numery] = i.customId.split(':');
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'opt') {
    const v = i.values[0];
    if (v === 'plan') await okienkoPlanu(i);
    else if (v === 'ltc') await okienkoLtc(i);
    else {
      await i.deferReply({ flags: ui.EPH });
      await i.editReply(ui.forReply(await WIDOKI[v](i)));
    }
    return registry.reset(i, 'settlePanel');
  }
  if (akcja === 'planM') return zapiszPlan(i);
  if (akcja === 'ltcM') return zapiszLtc(i);
  if (!['paid', 'waive', 'suspend', 'who', 'undo'].includes(akcja)) return null;
  await i.deferUpdate();
  if (akcja === 'undo') {
    if (ids.swojeKonto(i.member, id)) return i.editReply(ui.forEdit(ODP(config.texts.errors.self, 'err')));
    const gr = await rozliczenia.cofnij(i.guild, id, numery.split(',').map(Number), i.user.id);
    return i.editReply(ui.forEdit(gr ? ODP(`Operacja cofnięta. Do zapłaty przez <@${id}>: ${ui.code(ui.zl(gr))}`) : ODP('Tej operacji **nie można** już cofnąć.', 'info')));
  }
  return i.editReply(ui.forEdit(akcja === 'who' ? await zapiszKtoPlaci(i) : await odhacz(i, akcja, i.values[0])));
}

module.exports = { name: 'panel rozliczeń', prefix: 'pr', handle };
