// 💧 FastBuy™︲SELLER CHECK – serce serwera: kupujący zgłasza się PRZED zakupem, a my sprawdzamy sprzedawcę i piszemy, czy to scam.
// Formularz → ticket z danymi sprzedawcy i tym, co już o nim wiemy → weryfikator wydaje werdykt: 🟢 Legit / 🟡 Suspicious / 🔴 Scam
// → karta w tickecie, PV i publicznie na #verdicts (bez danych kupującego); Scam trafia sam na #scammers.
// QUICK SEARCH: od ręki sprawdza ID, nick, telefon, konto, e-mail albo link w naszych danych (przycisk, /check i prawy klik na osobę).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const proofy = require('../services/proofy.js');
const listy = require('../services/lists.js');
const identity = require('../services/identity.js');
const liczniki = require('../services/liczniki.js');
const tickets = require('./tickets.js');
const { SellerCheck, ScamReport, LegitCheck, ListEntry, Ticket, Counter } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const C = config.checks;
const W = C.verdicts;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);

// ───────────── PANEL „CHECK A SELLER” ─────────────
registry.register('check', async () => {
  const tx = config.texts.check;
  return ui.panel({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'shield')],
    rows: [ui.buttons(ui.button('ck:new', tx.button, e('shield')), ui.button('ck:find', tx.quick, e('search')))],
    banner: 'check',
    footer: 'Seller Check',
  });
});

// ───────────── WYNIK WYSZUKIWANIA (prywatny) ─────────────
const osobaTxt = (id, user, zapas) => (id ? `<@${id}>${user ? ` ${ui.code(user.username)}` : ''}` : ui.code(zapas));
async function wynik(guild, q) {
  const s = await identity.szukaj(guild, q);
  const sprawdz = ui.button(`ck:new:${(s.id || q).slice(0, 80)}`, 'Request A Check', e('shield'));
  const osoba = ui.row('Person', osobaTxt(s.id, s.user, q));
  const karta = (tytul, ikona, color, tresc, wiersze, przyciski) =>
    ui.panel({
      title: tytul,
      blocks: [{ text: ui.zaczepka({ body: tresc }, ikona, ...wiersze), thumbnail: s.user?.displayAvatarURL({ size: 256 }) || undefined }],
      rows: przyciski.filter(Boolean).length ? [ui.buttons(...przyciski)] : [],
      ephemeral: true,
      color,
      footer: 'Quick Search',
    });
  if (s.entry) {
    const L = listy.LISTY[s.entry.kind];
    const dowody = s.entry.proofs?.length ? ui.button(`ls:ev:${s.entry._id}`, 'View Evidence', e('proof')) : null;
    const szczegoly = [ui.row('Reason', ui.code(s.entry.reason)), ui.row('Added', ui.ts(s.entry.createdAt, 'D'))];
    if (s.podobny) return karta('Possible Match', 'caution', W.suspicious.color, `**Be careful.** A similar username is on our **__${L.jako}__**.`, [ui.row('Listed Person', listy.osoba(s.entry)), ...szczegoly], [dowody, sprawdz]);
    const tresc = s.entry.kind === 'scammer' ? `**Do not buy** from this person. They are on our **__${L.jako}__**.` : `**This person** is on our **__${L.jako}__**.`;
    return karta('Search Result', L.ikona, W.scam.color, tresc, [osoba, ...szczegoly, ['id', 'nick'].includes(s.r.type) ? null : ui.row('Matched By', ui.code(s.przez))], [dowody]);
  }
  if (s.check && !(s.seller && s.check.verdict === 'legit')) {
    const w = W[s.check.verdict];
    return karta('Search Result', w.emoji, w.color, w.text, [osoba, ui.row('Reason', ui.code(s.check.reason)), ui.row('Checked', ui.ts(s.check.decidedAt, 'D'))], [s.check.verdict === 'scam' ? null : sprawdz]);
  }
  if (s.seller) {
    const lc = await LegitCheck.countDocuments({ guildId: guild.id, sellerId: s.id });
    return karta('Search Result', 'safe', W.legit.color, 'This is a **__verified seller__**. Please do not exceed their **limit**.', [osoba, ui.row('Limit', ui.code(ui.zl(s.seller.limitGr))), lc ? ui.row('Legit Checks', ui.code(lc)) : null], [ui.button(`tk:open:purchase:${s.id}`, 'Start A Purchase', e('bag'))]);
  }
  return karta('Search Result', 'info', config.color, 'We have **no records** of this person. Request a **__check__** before you pay.', [osoba, s.user ? ui.row('Account Created', ui.ts(s.user.createdTimestamp / 1000, 'D')) : null], [sprawdz]);
}
// wspólna odpowiedź: przycisk Quick Search, /check i „Apps → Check Seller”
const ostatnie = new Map(); // `${guildId}:${userId}` → kiedy ostatnio szukał
async function odpowiedz(i, q) {
  const klucz = `${i.guildId}:${i.user.id}`;
  const wolneOd = (ostatnie.get(klucz) || 0) + C.searchCooldownSec * 1000;
  if (wolneOd > Date.now()) return i.reply(ODP(ui.fill(config.texts.errors.cooldown, { when: ui.ts(wolneOd / 1000) }), 'err'));
  ostatnie.set(klucz, Date.now());
  if (ostatnie.size > 5000) ostatnie.clear();
  await i.deferReply({ flags: ui.EPH });
  return i.editReply(ui.forEdit(await wynik(i.guild, String(q).trim().slice(0, 100))));
}

// ───────────── FORMULARZ → TICKET ─────────────
const okienko = (kogo = '') =>
  ui.modal('ck:form', 'Check A Seller', [
    { id: 'who', label: "Seller's Discord ID, Username Or Link", placeholder: 'e.g. @colaq, +48 123 456 789', value: kogo, max: 100 },
    { id: 'product', label: 'What Do You Want To Buy?', placeholder: 'e.g. Discord Nitro - 1 month', max: 150 },
    { id: 'price', label: 'What Is The Price?', placeholder: `e.g. 20 ${config.currency}`, max: 40 },
    { id: 'place', label: 'Where Did You Meet The Seller?', placeholder: 'e.g. Discord server, Vinted, Instagram', max: 150 },
    { id: 'proofs', label: 'Screenshots Of The Offer (Optional)', type: 'file', required: false, maxValues: 10 },
  ]);

async function zlozony(i) {
  const v = (id) => ui.clean(ui.wartosc(i, id));
  const who = v('who');
  const w = await tickets.zalozZFormularza(i, 'check', async () => {
    const { id, user } = await identity.znajdzWTekscie(i.guild, who);
    if (id === i.user.id) return { stop: 'You **cannot check** __yourself__.' };
    // znany oszust → odpowiedź od razu, bez czekania na zespół
    const znany = (await identity.dane(i.guildId, { id, keys: identity.klucze(who).filter((k) => !k.startsWith('nick:')) })).wpisy.find((x) => x.kind === 'scammer');
    if (znany) return { stop: await wynik(i.guild, id || who) };
    const pola = [ui.row('Buyer', kto(i.user)), ui.row('Seller', osobaTxt(id, user, who)), ui.row('Product', ui.code(v('product'))), ui.row('Price', ui.code(v('price')))];
    const proofs = await proofy.zapisz(i.guild, 'Offer Evidence', pola, ui.pliki(i, 'proofs'), { user: i.user });
    const c = await SellerCheck.create({
      guildId: i.guildId, number: await Counter.nastepny(`${i.guildId}:checks`), buyerId: i.user.id, buyerTag: i.user.username,
      sellerId: id, sellerText: who, sellerTag: user?.username || '', keys: identity.kluczeOsoby({ id, tag: user?.username, tekst: who }),
      product: v('product'), price: v('price'), place: v('place'), proofs,
    });
    return { refId: String(c._id), cofnij: () => SellerCheck.deleteOne({ _id: c._id }) };
  });
  if (!w) return null;
  const c = await SellerCheck.findByIdAndUpdate(w.ticket.refId, { ticketCode: w.ticket.code }, { new: true }).lean();
  return log(i.guild, 'checki', `Check Requested #${c.number}`, [ui.row('Buyer', kto(i.user)), ui.row('Seller', osobaTxt(c.sellerId, c.sellerTag && { username: c.sellerTag }, c.sellerText)), ui.row('Product', ui.code(c.product)), ui.row('Price', ui.code(c.price)), ui.row('Ticket', `<#${w.channel.id}>`)], { user: i.user });
}

// ───────────── TICKET: dane sprzedawcy + nasze dane o nim + „Issue Verdict” ─────────────
tickets.rejestrujTyp('check', {
  pokaz: (i, pre) => i.showModal(okienko(pre.who)),
  bloki: async (t, guild) => {
    const c = t.refId && (await SellerCheck.findById(t.refId).lean());
    if (!c) return [];
    const user = c.sellerId ? await guild.client.users.fetch(c.sellerId).catch(() => null) : null;
    const wpisane = c.sellerText.toLowerCase().replace(/^@|[<@!>]/g, '');
    const { wpisy, check, seller } = await identity.dane(guild.id, { id: c.sellerId, keys: c.keys, bezChecka: c._id });
    const zgloszenia = await ScamReport.countDocuments({ guildId: guild.id, status: 'open', $or: [{ keys: { $in: c.keys } }, { suspectId: c.sellerId || 'none' }] });
    const znane = [
      ...wpisy.filter((x) => String(x.refId) !== String(c._id)).map((x) => ui.row(listy.LISTY[x.kind].nazwa, ui.code(x.reason), e(listy.LISTY[x.kind].ikona))),
      check ? ui.row('Previous Verdict', `${ui.code(W[check.verdict].label)} ${ui.ts(check.decidedAt, 'D')}`, e(W[check.verdict].emoji)) : null,
      zgloszenia ? ui.row('Open Reports', ui.code(zgloszenia), e('pirate')) : null,
      seller ? ui.row('Verified Seller', ui.code(`Limit ${ui.zl(seller.limitGr)}`), e('safe')) : null,
    ].filter(Boolean);
    const bloki = [
      {
        text: [
          ui.sekcja(e('search'), 'Seller Information:'),
          ui.row('Seller', osobaTxt(c.sellerId, user, c.sellerText)),
          c.sellerId ? ui.row('User ID', ui.code(c.sellerId)) : null,
          user ? ui.row('Account Created', ui.ts(user.createdTimestamp / 1000, 'D')) : null,
          c.sellerId && ![c.sellerId, user?.username].includes(wpisane) ? ui.row('Details', ui.code(c.sellerText)) : null,
          ui.row('Product', ui.code(c.product)),
          ui.row('Price', ui.code(c.price)),
          ui.row('Met On', ui.code(c.place)),
          c.proofs.length ? ui.row('Evidence', proofy.linki(c.proofs)) : null,
        ].filter(Boolean).join('\n'),
        thumbnail: user?.displayAvatarURL({ size: 256 }) || undefined,
      },
    ];
    if (znane.length) bloki.push([ui.sekcja(e('list'), 'Our Records:'), ...znane].join('\n'));
    if (c.verdict) bloki.push([ui.sekcja(e(W[c.verdict].emoji), `Verdict: ${W[c.verdict].label}`), ui.row('Reason', ui.code(c.reason)), ui.row('Checked By', `<@${c.decidedBy}>`)].join('\n'));
    return bloki;
  },
  przyciski: async (t) => {
    const c = t.refId && (await SellerCheck.findById(t.refId, { verdict: 1 }).lean());
    return c ? [ui.button('ck:verdict', c.verdict ? 'Change Verdict' : 'Issue Verdict', e('shield'))] : [];
  },
});

// ───────────── WERDYKT ─────────────
const okienkoWerdyktu = (c) =>
  ui.modal('ck:verdictM', c.verdict ? 'Change Verdict' : 'Issue Verdict', [
    { id: 'verdict', label: 'Verdict', type: 'select', placeholder: 'Select a verdict...', options: Object.entries(W).map(([id, w]) => ({ label: w.label, value: id, emoji: e(w.emoji), default: c.verdict === id })) },
    { id: 'reason', label: 'Reason', style: 'paragraph', placeholder: 'e.g. 150+ legit checks, active since 2021', value: c.reason, max: 400 },
    { id: 'seller', label: "Seller's Discord ID (Optional)", placeholder: 'e.g. 123456789012345678', value: c.sellerId, required: false, max: 20 },
    { id: 'proofs', label: 'Evidence (Optional)', type: 'file', required: false, maxValues: 10 },
  ]);

// karta werdyktu: w tickecie (z pingiem kupującego), na PV i publicznie na #verdicts
function kartaWerdyktu(c, user, opcje = {}) {
  const w = W[c.verdict];
  return ui.panel({
    title: `Seller Check #${c.number}`,
    blocks: [
      {
        text: ui.zaczepka(
          { body: w.text },
          w.emoji,
          ui.row('Seller', c.sellerId ? osobaTxt(c.sellerId, user, '') : ui.code(identity.publicznie(c.sellerText))),
          c.sellerId ? ui.row('User ID', ui.code(c.sellerId)) : null,
          ui.row('Verdict', ui.code(w.label)),
          ui.row('Reason', ui.code(c.reason)),
          ui.row('Checked By', `<@${c.decidedBy}>`),
        ),
        thumbnail: user?.displayAvatarURL({ size: 256 }) || undefined,
      },
    ],
    rows: c.verdictProofs?.length ? [ui.buttons(ui.button(`ck:ev:${c._id}`, 'View Evidence', e('proof')))] : [],
    banner: w.banner,
    color: w.color,
    footer: 'Seller Check',
    ...opcje,
  });
}
async function opublikuj(guild, c, user) {
  if (!C.publishVerdicts) return null;
  const stary = c.channelId && (await guild.channels.fetch(c.channelId).catch(() => null));
  const msg = stary && c.messageId ? await stary.messages.fetch(c.messageId).catch(() => null) : null;
  const nowa = kartaWerdyktu(c, user);
  if (msg) return msg.edit({ ...nowa, attachments: [] }).catch((err) => console.error('⚠️ Karta werdyktu:', err.message)); // zmiana werdyktu = inny baner
  const id = ids.channelId(guild.id, 'verdicts');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  const wyslana = ch && (await ch.send(nowa).catch((err) => console.error('⚠️ Karta werdyktu:', err.message)));
  if (!wyslana) return null;
  await SellerCheck.updateOne({ _id: c._id }, { channelId: ch.id, messageId: wyslana.id });
  if (C.reaction) await wyslana.react(C.reaction).catch(() => {});
  return wyslana;
}

async function werdykt(i, t, c) {
  const verdict = ui.wartosc(i, 'verdict');
  const reason = ui.clean(ui.wartosc(i, 'reason'));
  const idTxt = ui.wartosc(i, 'seller');
  const { r } = idTxt ? { r: identity.rozpoznaj(idTxt) } : {};
  if (!W[verdict]) return i.reply(ODP('Please select a **verdict** from the __list__.', 'err'));
  if (!reason) return i.reply(ODP('Please enter a **reason** for your __verdict__.', 'err'));
  if (r && r.type !== 'id') return i.reply(ODP('Please enter a valid **Discord ID**, e.g. __123456789012345678__.', 'err'));
  const sellerId = r?.value || null;
  const zakaz = verdict === 'scam' ? await listy.nieWolno(i.guild, sellerId) : null;
  if (zakaz) return i.reply(ODP(zakaz, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const { guild } = i;
  const user = sellerId ? await guild.client.users.fetch(sellerId).catch(() => null) : null;
  const pierwszy = !c.verdict;
  const poprzedni = c.verdict;
  const proofs = await proofy.zapisz(guild, 'Verdict Evidence', [ui.row('Seller', osobaTxt(sellerId, user, c.sellerText)), ui.row('Verdict', ui.code(W[verdict].label)), ui.row('Checked By', `<@${i.user.id}>`)], ui.pliki(i, 'proofs'), { user });
  c.set({
    verdict, reason, sellerId, sellerTag: user?.username || (sellerId === c.sellerId ? c.sellerTag : ''), decidedBy: i.user.id, decidedAt: new Date(),
    keys: identity.kluczeOsoby({ id: sellerId, tag: user?.username, tekst: c.sellerText }),
    ...(proofs.length ? { verdictProofs: proofs } : {}),
  });
  await c.save();
  // Scam → od razu na #scammers; zmiana zdania → wpis z tego sprawdzenia znika
  if (verdict === 'scam') await listy.dodaj(guild, 'scammer', { userId: sellerId, tag: user?.username || identity.publicznie(c.sellerText), tekst: c.sellerText, reason, proofs: c.verdictProofs, byId: i.user.id, source: 'check', refId: String(c._id) });
  else for (const wpis of await ListEntry.find({ guildId: guild.id, kind: 'scammer', refId: String(c._id) }).lean()) await listy.usun(guild, wpis, { byId: i.user.id, powod: `Verdict changed to ${W[verdict].label}` });
  const publiczna = await opublikuj(guild, c, user);
  await i.channel.send(kartaWerdyktu(c, user, { top: `<@${t.userId}>`, mentions: { users: [t.userId] } }));
  if (pierwszy) {
    t.set(tickets.zakonczony(i.user.id));
    await (t.claimedBy ? t.save() : tickets.przejmij(i, t, i.user.id));
    await tickets.prosbaOLc(guild, i.channel, t, { wzor: ui.fill(config.lc.patternCheck, { who: `@${i.user.username}` }), zdanie: '**Your seller check** is __complete__.', dm: false });
  }
  await tickets.odswiezPodsumowanie(guild, t);
  const kupujacy = await guild.client.users.fetch(c.buyerId).catch(() => null);
  if (kupujacy) await kupujacy.send(kartaWerdyktu(c, user, { small: true, rows: publiczna?.url ? [ui.buttons(ui.linkButton(publiczna.url, 'View Verdict', e('link')))] : [] })).catch(() => {});
  await log(
    guild,
    'checki',
    `${pierwszy ? 'Verdict Issued' : 'Verdict Changed'} #${c.number}`,
    [
      ui.row('Seller', user ? kto(user) : ui.code(c.sellerText)),
      ui.row('Verdict', ui.code(pierwszy ? W[verdict].label : `${W[poprzedni].label} → ${W[verdict].label}`), e(W[verdict].emoji)),
      ui.row('Reason', ui.code(reason)),
      ui.row('Checked By', `<@${i.user.id}>`),
      ui.row('Buyer', `<@${c.buyerId}>`),
      c.verdictProofs.length ? ui.row('Evidence', proofy.linki(c.verdictProofs)) : null,
      ui.row('Ticket ID', ui.code(t.code)),
    ],
    { user, color: W[verdict].color },
  );
  await liczniki.odswiez(guild, 'checks');
  for (const k of ['admin', 'owner']) registry.refreshSoon(guild, k);
  return i.editReply(ui.forEdit(ODP(`**Verdict ${pierwszy ? 'issued' : 'changed'}:** ${ui.code(W[verdict].label)}`, 'ok', 'Verdict')));
}

// ───────────── PRZYCISKI I OKIENKA ─────────────
async function handle(i) {
  const [, akcja, ...reszta] = i.customId.split(':');
  const a1 = reszta.join(':'); // link może mieć w sobie dwukropek
  if (akcja === 'new') return tickets.pokazFormularz(i, 'check', { who: a1 });
  if (akcja === 'form') return zlozony(i);
  if (akcja === 'find') return i.showModal(ui.modal('ck:findM', 'Quick Search', [{ id: 'q', label: 'Discord ID, Username, Phone Or Link', placeholder: 'e.g. @colaq, +48 123 456 789', max: 100 }]));
  if (akcja === 'findM') return odpowiedz(i, ui.wartosc(i, 'q'));
  if (akcja === 'ev') {
    const c = await SellerCheck.findById(a1).lean().catch(() => null);
    await i.deferReply({ flags: ui.EPH });
    const p = c && (await proofy.widok(i.guild, c.verdictProofs, `Evidence #${c.number}`));
    return i.editReply(ui.forEdit(p || ODP('This evidence is **no longer available**.', 'err')));
  }
  if (akcja === 'verdict' || akcja === 'verdictM') {
    if (!ids.isVerifier(i.member)) return i.reply(ODP(config.texts.errors.noVerifier, 'err'));
    const t = await Ticket.findOne({ channelId: i.channelId, status: 'open' });
    const c = t?.refId && (await SellerCheck.findById(t.refId));
    if (!c) return i.reply(ODP('This ticket is **already closed**.', 'err'));
    if (c.buyerId === i.user.id) return i.reply(ODP('You cannot issue a verdict for your **own** request.', 'err'));
    if (tickets.cudzy(i.member, t)) return i.reply(ODP(`This ticket is **handled** by <@${t.claimedBy}>.`, 'err', 'Ticket Claimed'));
    return akcja === 'verdict' ? i.showModal(okienkoWerdyktu(c)) : werdykt(i, t, c);
  }
  return null;
}

module.exports = { name: 'seller check', prefix: 'ck', handle, odpowiedz, wynik };
