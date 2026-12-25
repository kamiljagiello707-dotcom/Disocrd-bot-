// ⚔️ AnarchiaShop︲PARTNERSTWA I PANEL REALIZATORA: realizator wrzuca reklamę partnera na #partnerstwa → bot sprawdza zaproszenie
// (działa? nie nasze? nie było go niedawno? mieści się w limicie na dziś?) i odpowiada kartą „NOWE PARTNERSTWO”.
// Zła reklama znika z kanału, a jej treść i powód wracają na PV, więc nic nie przepada.
// Panel Realizatora: zarobki, ostatnie partnerstwa, wypłata (→ #wypłaty: Wypłacono / Odrzuć), dane do wypłaty, nasza reklama, topka.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const registry = require('../panels/registry.js');
const paydata = require('../services/paydata.js');
const kasa = require('../services/kasa.js');
const cennik = require('./cennik.js');
const ustawienia = require('../services/ustawienia.js');
const { Partnership, Payout } = require('../db/models');
const { log } = require('../logs.js');
const { litery } = require('../style/symbols.js');

const { e } = ui;
const PT = config.partners;
const TX = config.texts.realizator;
const STAWKA = Math.round(PT.rate * 100);
const DZIEN = 24 * 60 * 60 * 1000;
const ZAPROSZENIE = /(?:discord(?:app)?\.com\/invite|discord\.gg)\/([\w-]{2,32})/i;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const partnerstw = (n) => ui.odm(n, 'partnerstwo', 'partnerstwa', 'partnerstw');
const naDzis = (n) => `${n}${PT.dailyMax ? `/${PT.dailyMax}` : ''}`;
const kanalPartnerstw = (guild) => ids.channelMention(guild.id, 'partners', '#partnerstwa');

// ───────────── SALDO ─────────────
const zrobioneDzis = (guildId, userId) => Partnership.countDocuments({ guildId, realizatorId: userId, day: ui.dzien() });
// → ile zrobione i zarobione od początku, ile czeka na wypłatę i ile jest już w wypłacie, której nikt jeszcze nie odhaczył
async function saldo(guildId, userId) {
  const [[r], [w]] = await Promise.all([
    Partnership.aggregate([{ $match: { guildId, realizatorId: userId } }, { $group: { _id: null, n: { $sum: 1 }, gr: { $sum: '$rateGr' }, wolne: { $sum: { $cond: [{ $ifNull: ['$payoutId', false] }, 0, '$rateGr'] } } } }]),
    Payout.aggregate([{ $match: { guildId, userId, status: 'pending' } }, { $group: { _id: null, gr: { $sum: '$amountGr' } } }]),
  ]);
  return { n: r?.n || 0, gr: r?.gr || 0, doWyplaty: r?.wolne || 0, czeka: w?.gr || 0 };
}

// ───────────── REKLAMA → KARTA ─────────────
async function karta(guild, p, ikona) {
  const [s, dzis] = await Promise.all([saldo(guild.id, p.realizatorId), zrobioneDzis(guild.id, p.realizatorId)]);
  const osoba = await guild.client.users.fetch(p.partnerUserId || p.realizatorId).catch(() => null);
  const tekst = [
    ui.sekcja(e('strzalki'), 'Nawiązano nowe partnerstwo!'),
    ui.row('Kto __nawiązał__', `<@${p.realizatorId}>`, e('osoba')),
    ui.row('Kto został __partnerem__', p.partnerUserId ? `<@${p.partnerUserId}>` : ui.code(p.partnerName), e('pinezka')),
    ui.row('Członkowie serwera partnerskiego', ui.code(p.members), e('osoba')),
    ui.row('Łączna liczba partnerstw', ui.code(s.n), e('ustawienia')),
    ui.row('Dzisiejsze partnerstwa', ui.code(naDzis(dzis)), e('kalendarz')),
    ui.row('Łączny zarobek', ui.code(ui.zl(s.gr)), e('pieniadze')),
  ].join('\n');
  return ui.panel({ title: config.texts.partners.title, blocks: [{ text: tekst, thumbnail: ikona || osoba?.displayAvatarURL({ size: 256 }) }], footer: 'Partnerstwo' });
}

// zła reklama: znika z kanału, treść wraca na PV, a na kanale zostaje na chwilę krótka informacja
async function odrzuc(msg, powod) {
  await msg.delete().catch(() => {});
  const tytul = 'Partnerstwo Odrzucone';
  const tresc = msg.content ? `${ui.sekcja(e('zwoj'), 'Twoja Reklama:')}\n\`\`\`\n${msg.content.replace(/`/g, 'ˋ').slice(0, 1800)}\`\`\`` : null;
  await msg.author.send(ui.panel({ title: tytul, small: true, blocks: [ui.quote(powod, e('nie')), tresc].filter(Boolean), footer: 'Partnerstwo' })).catch(() => {});
  const info = await msg.channel.send(ui.info([ui.quote(`<@${msg.author.id}> ${powod}`, e('nie'))], { title: tytul, footer: 'Partnerstwo', color: ui.KOLORY.err, mentions: { users: [msg.author.id] } })).catch(() => null);
  if (info) setTimeout(() => info.delete().catch(() => {}), 15000).unref?.();
  return null;
}

async function reklama(msg) {
  const { guild } = msg;
  const kod = ZAPROSZENIE.exec(msg.content || '')?.[1];
  // administracja może tu napisać zwykłą wiadomość (np. ogłoszenie) – bez zaproszenia to nie reklama
  if (!kod) return ids.maRole(msg.member, ['realizator']) ? odrzuc(msg, 'W reklamie **brakuje** zaproszenia na serwer (__discord.gg/...__).') : null;
  if (!ids.isRealizator(msg.member)) return odrzuc(msg, config.texts.errors.noRealizator);
  const inv = await guild.client.fetchInvite(kod).catch(() => null);
  if (!inv?.guild) return odrzuc(msg, 'To zaproszenie **nie działa**. Weź od partnera __stały link__.');
  if (inv.guild.id === guild.id) return odrzuc(msg, 'To link do **naszego** serwera. Wrzuć reklamę __partnera__.');
  const bylo = await Partnership.findOne({ guildId: guild.id, partnerGuildId: inv.guild.id }).sort({ createdAt: -1 }).lean();
  const znowu = bylo ? bylo.createdAt.getTime() + PT.repeatDays * DZIEN : 0;
  if (znowu > Date.now()) return odrzuc(msg, `**Partnerstwo** z ${ui.code(inv.guild.name)} już __było__. Następne możliwe ${ui.ts(znowu / 1000)}.`);
  const dzis = await zrobioneDzis(guild.id, msg.author.id);
  if (PT.dailyMax && dzis >= PT.dailyMax) return odrzuc(msg, `**Na dziś** masz już ${ui.code(naDzis(dzis))} partnerstw. Wrzuć to __jutro__!`);

  // partner = osoba oznaczona w reklamie, a jak nikogo nie ma – ta, która zrobiła zaproszenie
  const oznaczona = msg.mentions?.users?.find?.((u) => !u.bot && u.id !== msg.author.id);
  const partner = oznaczona || (inv.inviter && !inv.inviter.bot ? inv.inviter : null);
  const p = await Partnership.create({
    guildId: guild.id, realizatorId: msg.author.id, partnerGuildId: inv.guild.id, partnerName: ui.tnij(inv.guild.name || 'Serwer', 100), invite: `https://discord.gg/${inv.code || kod}`,
    members: inv.memberCount || 0, rateGr: STAWKA, partnerUserId: partner?.id || null, day: ui.dzien(), channelId: msg.channelId, messageId: msg.id,
  });
  await msg.react(ui.reakcja('tak', PT.reaction)).catch(() => {});
  const k = await msg.reply({ ...(await karta(guild, p, inv.guild.iconURL?.({ size: 256 }))), allowedMentions: { parse: [], repliedUser: false } });
  await Partnership.updateOne({ _id: p._id }, { cardId: k.id });
  return log(guild, 'team', 'Nowe Partnerstwo', [ui.row('Realizator', `<@${msg.author.id}>`, e('osoba')), ui.row('Serwer', `${ui.code(p.partnerName)} ${ui.code(ui.odm(p.members, 'osoba', 'osoby', 'osób'))}`, e('osoby')), partner ? ui.row('Partner', `<@${partner.id}>`, e('partner')) : null, ui.row('Zarobek', ui.code(ui.zl(p.rateGr)), e('pieniadze')), ui.row('Reklama', msg.url, e('link'))], { user: msg.author });
}

// reklamy jednego serwera idą po kolei – limit na dziś i „już było” zgadzają się także przy dwóch naraz
const kolejka = new Map();
async function messageCreate(msg) {
  if (!msg.guild || msg.author?.bot || msg.channelId !== ids.channelId(msg.guild.id, 'partners')) return;
  const moja = (kolejka.get(msg.guild.id) || Promise.resolve()).then(() => reklama(msg));
  kolejka.set(msg.guild.id, moja.catch(() => {}));
  await moja;
}

// reklama usunięta → niewypłacone partnerstwo przestaje się liczyć (także w wypłacie, która jeszcze czeka)
async function messageDelete(msg) {
  if (!msg.guild || msg.channelId !== ids.channelId(msg.guild.id, 'partners')) return;
  const p = await Partnership.findOne({ guildId: msg.guild.id, messageId: msg.id }).lean();
  if (!p || (p.payoutId && !(await Payout.exists({ _id: p.payoutId, status: 'pending' })))) return;
  if (!(await Partnership.deleteOne({ _id: p._id })).deletedCount) return;
  if (p.payoutId) {
    const w = await Payout.findOneAndUpdate({ _id: p.payoutId, status: 'pending', count: { $gt: 1 } }, { $inc: { amountGr: -p.rateGr, count: -1 } }, { new: true });
    if (!w) await Payout.updateOne({ _id: p.payoutId, status: 'pending' }, { status: 'rejected', reason: 'Reklama usunięta', decidedAt: new Date() }); // to było jedyne partnerstwo w tej wypłacie
    await odswiezWyplate(msg.guild, p.payoutId);
  }
  const ch = await msg.guild.channels.fetch(msg.channelId).catch(() => null);
  if (ch && p.cardId) await (await ch.messages.fetch(p.cardId).catch(() => null))?.delete().catch(() => {});
  await log(msg.guild, 'team', 'Partnerstwo Usunięte', [ui.row('Realizator', `<@${p.realizatorId}>`, e('osoba')), ui.row('Serwer', ui.code(p.partnerName), e('osoby')), ui.row('Cofnięte', ui.code(ui.zl(p.rateGr)), e('minus'))], { color: ui.KOLORY.err });
}

// ───────────── PANEL REALIZATORA ─────────────
registry.register('realizator', async () =>
  ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'partner')],
    rows: [
      ui.select('pt:opt', TX.placeholder, [
        { label: 'Sprawdź ile zarobiłeś', value: 'zarobki', emoji: e('pieniadze') },
        { label: 'Sprawdź ostatnie partnerstwa', value: 'ostatnie', emoji: e('partner') },
        { label: 'Zleć wypłatę', value: 'wyplata', emoji: e('wyplata') },
        { label: 'Zarządzaj Swoimi Danymi', value: 'dane', emoji: e('ustawienia') },
        { label: 'Skopiuj naszą reklamę', value: 'reklama', emoji: e('megafon') },
        { label: 'Zobacz topkę realizatorów', value: 'topka', emoji: e('topka') },
      ], { emoji: config.brandEmoji }),
    ],
    banner: 'realizator',
    footer: TX.title,
  }),
);

const karteczka = (title, blocks, rows = []) => ui.panel({ title, blocks, rows, ephemeral: true, footer: TX.title });
async function zarobki(i) {
  const [s, dzis] = await Promise.all([saldo(i.guildId, i.user.id), zrobioneDzis(i.guildId, i.user.id)]);
  const wiersz = (l, v) => ui.li(`**${l}:** ${ui.code(v)}`);
  return karteczka('Twoje Zarobki', [
    [
      ui.quote('**Oto podsumowanie Twoich zarobków za partnerstwa:**', e('pieniadze')),
      '',
      wiersz('Łączny zarobek z partnerstw', ui.zl(s.gr)),
      wiersz('Zrobione partnerstwa łącznie', s.n),
      wiersz('Dzisiejsze partnerstwa', naDzis(dzis)),
      wiersz('Do wypłaty', ui.zl(s.doWyplaty)),
      s.czeka ? wiersz('Czeka na przelew', ui.zl(s.czeka)) : null,
      '',
      ui.cta(`*Za partnerstwo wpada ${ui.kwota(PT.rate)}. Wypłata od ${ui.kwota(PT.minPayout)}.*`, e('info')),
    ].filter((x) => x !== null).join('\n'),
  ]);
}
async function ostatnie(i) {
  const lista = await Partnership.find({ guildId: i.guildId, realizatorId: i.user.id }).sort({ createdAt: -1 }).limit(10).lean();
  if (!lista.length) return ODP(`**Nie masz** jeszcze żadnych partnerstw. Wrzuć pierwszą __reklamę__ na ${kanalPartnerstw(i.guild)}!`, 'info');
  return karteczka('Twoje Partnerstwa', [ui.numery('Ostatnie Partnerstwa', lista.map((p) => `${ui.tnij(ui.clean(p.partnerName), 60)} [${ui.zl(p.rateGr)}] ${ui.ts(p.createdAt)}`))]);
}
async function topka(i) {
  const top = await Partnership.aggregate([{ $match: { guildId: i.guildId } }, { $group: { _id: '$realizatorId', n: { $sum: 1 } } }, { $sort: { n: -1, _id: 1 } }, { $limit: 10 }]);
  if (!top.length) return ODP('**Topka** jest jeszcze __pusta__.', 'info');
  return karteczka('Topka Realizatorów', [top.map((r, n) => ui.linia(n < 3 ? e(`nr${n + 1}`) : ui.code(`${n + 1}.`), `<@${r._id}> - ${ui.code(partnerstw(r.n))}`)).join('\n')]);
}

// stały link do naszego serwera (bot robi go raz i pamięta; skasowany → robi nowy; '' = bot nie może zrobić zaproszenia)
async function naszLink(guild) {
  const zapisany = state.get(guild.id).settings.partnerInvite;
  if (zapisany && (await guild.client.fetchInvite(zapisany).catch(() => null))) return `https://discord.gg/${zapisany}`;
  const id = ids.channelId(guild.id, 'verify') || ids.channelId(guild.id, 'welcome');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  const inv = ch && (await ch.createInvite({ maxAge: 0, maxUses: 0, unique: true, reason: `${config.name} – reklama do partnerstw` }).catch((err) => console.error('⚠️ Zaproszenie do reklamy:', err.message)));
  if (inv) await state.ustaw(guild.id, 'settings', 'partnerInvite', inv.code);
  return inv ? `https://discord.gg/${inv.code}` : '';
}
const BEZ_LINKU = '**Nie mogę** zrobić zaproszenia na serwer. Napisz do __administracji__!';
// config.partners.ad + aktualne dane; linijka bez danych wypada, a po niej podwójny odstęp ('' = nie ma linku)
async function trescReklamy(guild) {
  const [link, [c]] = await Promise.all([naszLink(guild), cennik.lista(guild.id)]);
  if (!link) return '';
  const [zwykly, wiekszy] = kasa.progi(c);
  const kaska = (p) => (p ? kasa.pelna(p.kurs).replace(/\u00a0/g, ' ') : '');
  const metody = ustawienia.wlaczone(guild.id).filter((m) => m.id !== 'krypto').map((m) => m.name); // „Inne Crypto” samo nic nie mówi
  const dane = {
    link, mode: c?.name || '', rate: kaska(zwykly), big: kaska(wiekszy), bigFrom: wiekszy ? kasa.pln(wiekszy.odGr).replace(/\u00a0/g, ' ') : '',
    drop: Math.max(0, ...config.drop.rewards.map((r) => r.pct)) ? `-${Math.max(...config.drop.rewards.map((r) => r.pct))}%` : '',
    methods: metody.slice(0, 4).join(', ') + (metody.length > 4 ? ' i nie tylko' : ''),
    jobs: ustawienia.stanowiska(guild.id).filter((p) => p.open).map((p) => p.name).join(', '),
  };
  const linie = PT.ad.split('\n').filter((l) => [...l.matchAll(/\{(\w+)\}/g)].every(([, k]) => dane[k])).join('\n').replace(/\n{3,}/g, '\n\n');
  return litery(ui.fill(linie, dane), {}).replace(/`/g, 'ˋ');
}
async function naszaReklama(i) {
  const tresc = await trescReklamy(i.guild);
  if (!tresc) return ODP(BEZ_LINKU, 'err');
  return ui.panel({ title: 'Nasza Reklama', blocks: [`\`\`\`\n${tresc}\`\`\``, ui.cta(`**Reklamę** partnera wrzuć na ${kanalPartnerstw(i.guild)}!`)], rows: [ui.buttons(ui.button('pt:ad', 'Kopiuj', e('zwoj')))], ephemeral: true, footer: TX.title });
}
// goły tekst (na telefonie wystarczy przytrzymać i dać „Kopiuj tekst”) + grafika do zapisania
async function kopiujReklame(i) {
  await i.deferReply({ flags: ui.EPH });
  const tresc = await trescReklamy(i.guild);
  const grafika = ui.bannerOf('ad')?.file;
  return i.editReply(tresc ? { content: tresc, files: grafika ? [grafika] : [], allowedMentions: { parse: [] } } : ui.forReply(ODP(BEZ_LINKU, 'err')));
}

// ───────────── WYPŁATY ─────────────
async function wyplata(i) {
  const s = await saldo(i.guildId, i.user.id);
  if (!s.doWyplaty && s.czeka) return ODP(`**Twoja wypłata** ${ui.code(ui.zl(s.czeka))} czeka już na __przelew__.`, 'info');
  if (s.doWyplaty < PT.minPayout * 100) return ODP(`**Wypłata** jest od ${ui.code(ui.kwota(PT.minPayout))}, a masz ${ui.code(ui.zl(s.doWyplaty))}.`, 'info');
  const dane = paydata.zapisane(await paydata.wyplaty.pobierz(i.guildId, i.user.id));
  if (!dane.length) return karteczka('Twoja Wypłata', [ui.quote('Najpierw **dodaj** dane, na które mamy __wysłać kaskę__.', e('info'))], [ui.buttons(ui.button('pd:data:wyplaty', 'Dodaj Dane', e('olowek')))]);
  return karteczka('Twoja Wypłata', [ui.zaczepka({ body: `**Do wypłaty** masz ${ui.code(ui.zl(s.doWyplaty))}. Gdzie to __wysłać__?`, cta: '**Wybierz** metodę **__poniżej__**!' }, 'wyplata')], [ui.select('pt:gdzie', 'Wybierz metodę wypłaty!', dane.map((d) => ({ label: d.nazwa, value: d.id, emoji: e(d.emoji) })))]);
}
const zlecane = new Set(); // dwa kliknięcia naraz = jedna wypłata
async function zlec(i, metodaId) {
  const pole = paydata.pole(metodaId);
  const dane = pole && (await paydata.wyplaty.pobierz(i.guildId, i.user.id))?.[pole.id];
  if (!dane) return ODP('**Tych danych** już __nie ma__. Dodaj je jeszcze raz!', 'err');
  const id = ids.channelId(i.guildId, 'payouts');
  const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
  if (!ch) return ODP(config.texts.errors.notSetup, 'err');
  const klucz = `${i.guildId}:${i.user.id}`;
  if (zlecane.has(klucz)) return ODP('**Spokojnie**, Twoja wypłata już się __robi__.', 'info');
  zlecane.add(klucz);
  try {
    const wolne = await Partnership.find({ guildId: i.guildId, realizatorId: i.user.id, payoutId: null }, { rateGr: 1 }).lean();
    const amountGr = wolne.reduce((a, p) => a + p.rateGr, 0);
    if (amountGr < PT.minPayout * 100) return ODP(`**Wypłata** jest od ${ui.code(ui.kwota(PT.minPayout))}, a masz ${ui.code(ui.zl(amountGr))}.`, 'info');
    const w = await Payout.create({ guildId: i.guildId, userId: i.user.id, amountGr, count: wolne.length, method: pole.nazwa, data: dane });
    await Partnership.updateMany({ _id: { $in: wolne.map((p) => p._id) } }, { payoutId: w._id });
    const rola = ids.roleId(i.guildId, 'owner');
    const msg = await ch.send(await kartaWyplaty(i.guild, w.toObject(), rola)).catch(async (err) => {
      await Partnership.updateMany({ payoutId: w._id }, { payoutId: null }); // bez karty nikt by jej nie odhaczył
      await Payout.deleteOne({ _id: w._id });
      throw err;
    });
    await Payout.updateOne({ _id: w._id }, { channelId: ch.id, messageId: msg.id });
    return ODP(`**Wypłata** ${ui.code(ui.zl(amountGr))} jest już __zlecona__. Damy znać na **PV**!`);
  } finally {
    zlecane.delete(klucz);
  }
}

const STATUS = { paid: 'Wypłacone', rejected: 'Odrzucone' };
async function kartaWyplaty(guild, w, rola) {
  const user = await guild.client.users.fetch(w.userId).catch(() => null);
  const pole = paydata.POLA.find((p) => p.nazwa === w.method);
  const wiersze = [
    ui.row('Realizator', `<@${w.userId}>`, e('osoba')),
    ui.row('Kwota', ui.code(ui.zl(w.amountGr)), e('pieniadze')),
    ui.row('Za', ui.code(partnerstw(w.count)), e('partner')),
    ui.row(w.method, ui.code(w.data), e(pole?.emoji || 'karta')),
    w.status === 'pending' ? null : ui.row('Status', ui.code(STATUS[w.status]), e(w.status === 'paid' ? 'tak' : 'nie')),
    w.reason ? ui.row('Powód', ui.code(w.reason), e('info')) : null,
    w.decidedBy ? ui.row('Zatwierdza', `<@${w.decidedBy}>`, e('korona')) : null,
  ];
  return ui.panel({
    title: 'Wypłata Realizatora',
    blocks: [{ text: wiersze.filter(Boolean).join('\n'), thumbnail: user?.displayAvatarURL({ size: 256 }) }],
    rows: w.status === 'pending' ? ui.stack(ui.button(`pt:ok:${w._id}`, 'Wypłacono', e('tak')), ui.button(`pt:no:${w._id}`, 'Odrzuć Wypłatę', e('nie'))) : [],
    color: { paid: ui.KOLORY.ok, rejected: ui.KOLORY.err }[w.status],
    footer: 'Wypłaty',
    top: rola ? `<@&${rola}>` : undefined,
    mentions: rola ? { roles: [rola] } : undefined,
  });
}
async function odswiezWyplate(guild, id) {
  const w = await Payout.findById(id).lean();
  const ch = w?.channelId && (await guild.channels.fetch(w.channelId).catch(() => null));
  const msg = ch && (await ch.messages.fetch(w.messageId).catch(() => null));
  if (msg) await ui.edytuj(msg, await kartaWyplaty(guild, w)).catch((err) => console.error('⚠️ Karta wypłaty:', err.message));
}
// decyzja administracji (atomowo – dwa kliknięcia niczego nie zdublują); odrzucona kaska wraca na saldo
async function decyzja(i, id, ok, reason = '') {
  const w = await Payout.findOneAndUpdate({ _id: id, guildId: i.guildId, status: 'pending' }, { status: ok ? 'paid' : 'rejected', reason, decidedBy: i.user.id, decidedAt: new Date() }, { new: true }).lean();
  if (!w) return ODP('Ta **wypłata** jest już __rozpatrzona__.', 'err');
  if (!ok) await Partnership.updateMany({ payoutId: w._id }, { payoutId: null });
  await odswiezWyplate(i.guild, w._id);
  const user = await i.client.users.fetch(w.userId).catch(() => null);
  const powod = reason ? ui.row('Powód', ui.code(reason), e('info')) : null;
  await user?.send(ui.panel({ title: 'Wypłata Realizatora', small: true, blocks: [[ui.quote(ok ? `**Kaska poszła!** ${ui.code(ui.zl(w.amountGr))} leci na Twój __${w.method}__.` : `**Wypłata** ${ui.code(ui.zl(w.amountGr))} jest __odrzucona__ - kaska **wróciła** na Twoje saldo.`, e(ok ? 'tak' : 'nie')), powod].filter(Boolean).join('\n')], footer: TX.title })).catch(() => {});
  await log(i.guild, 'finanse', ok ? 'Wypłata Realizatora' : 'Wypłata Odrzucona', [ui.row('Realizator', `<@${w.userId}>`, e('osoba')), ui.row('Kwota', ui.code(ui.zl(w.amountGr)), e('pieniadze')), ui.row('Metoda', ui.code(w.method), e('karta')), powod, ui.row('Zatwierdza', `<@${i.user.id}>`, e('korona'))], { color: ok ? ui.KOLORY.ok : ui.KOLORY.err });
  return ODP(ok ? '**Wypłata** jest już __odhaczona__.' : '**Wypłata** jest __odrzucona__.');
}

// ───────────── OBSŁUGA ─────────────
const WIDOKI = { zarobki, ostatnie, wyplata, reklama: naszaReklama, topka, dane: (i) => require('./payments.js').widokDanych(i, 'wyplaty') };
async function handle(i) {
  const [, akcja, id] = i.customId.split(':');
  if (['opt', 'gdzie', 'ad'].includes(akcja)) {
    if (!ids.isRealizator(i.member)) return i.reply(ODP(config.texts.errors.noRealizator, 'err'));
    if (akcja === 'ad') return kopiujReklame(i);
    if (akcja === 'gdzie') {
      await i.deferUpdate();
      return i.editReply(ui.forEdit(await zlec(i, i.values[0])));
    }
    const widok = WIDOKI[i.values[0]];
    if (!widok) return null;
    await i.deferReply({ flags: ui.EPH });
    await i.editReply(ui.forReply(await widok(i)));
    return registry.reset(i, 'realizator');
  }
  if (!['ok', 'no', 'noM'].includes(akcja)) return null;
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  const w = await Payout.findOne({ _id: id, guildId: i.guildId }, { userId: 1 }).lean();
  if (ids.swojeKonto(i.member, w?.userId)) return i.reply(ODP(config.texts.errors.self, 'err'));
  if (akcja === 'no') return i.showModal(ui.modal(`pt:noM:${id}`, 'Odrzuć Wypłatę', [{ id: 'powod', label: 'Powód', placeholder: 'np. reklama zniknęła z serwera partnera', max: 200 }]));
  await i.deferReply({ flags: ui.EPH });
  return i.editReply(ui.forReply(await decyzja(i, id, akcja === 'ok', akcja === 'ok' ? '' : ui.clean(ui.wartosc(i, 'powod')))));
}

module.exports = { name: 'partnerstwa', prefix: 'pt', handle, events: { messageCreate, messageDelete } };
