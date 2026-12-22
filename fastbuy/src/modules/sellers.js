// 💧 FastBuy™︲VERIFIED SELLERS: panel z listą sprzedawców (nick z limitem, legit checki, oferta) i podania „Become A Seller”:
// administracja klika na tickecie Accept Seller, wpisuje limit, a bot sam daje rangę i nick „Colaq [LIMIT 20]”.
// Dodanie i zmiana limitu mają jedną wspólną drogę – korzystają z niej podania, Admin Panel i komenda /seller.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const listy = require('../services/lists.js');
const identity = require('../services/identity.js');
const tickets = require('./tickets.js');
const team = require('./team.js');
const { Seller, LegitCheck, Request, Ticket } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const DZIEN = 24 * 60 * 60 * 1000;
const NA_PANELU = 20; // tylu sprzedawców mieści panel, reszta jako „and X more”
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);

// ───────────── PANEL ─────────────
registry.register('sellers', async (guild) => {
  const tx = config.texts.sellers;
  const aktywni = await Seller.find({ guildId: guild.id, active: true }).lean();
  const lc = new Map((await LegitCheck.aggregate([{ $match: { guildId: guild.id, sellerId: { $in: aktywni.map((s) => s.userId) } } }, { $group: { _id: '$sellerId', n: { $sum: 1 } } }])).map((x) => [x._id, x.n]));
  const lista = [];
  for (const s of aktywni) {
    const m = await guild.members.fetch(s.userId).catch(() => null);
    if (m) lista.push({ id: s.userId, offer: s.offer, lc: lc.get(s.userId) || 0, zaufany: ids.maRole(m, ['seniorSeller']), urlop: ids.maRole(m, ['vacation']) });
  }
  // dostępni przed urlopowiczami, zaufani na górze, potem liczba legit checków
  lista.sort((a, b) => a.urlop - b.urlop || b.zaufany - a.zaufany || b.lc - a.lc);
  const linie = lista.slice(0, NA_PANELU).map((s) =>
    ui.li([`<@${s.id}>`, s.lc ? ui.code(`${s.lc} LC`) : '', s.urlop ? ui.code('On Vacation') : s.offer ? ui.code(ui.tnij(s.offer, 50)) : ''].filter(Boolean).join(' '), e(s.zaufany ? 'medal' : 'arrow')),
  );
  if (lista.length > NA_PANELU) linie.push(ui.cta(`and **${lista.length - NA_PANELU}** more`));
  return ui.panel({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'handshake', ...(linie.length ? linie : [ui.quote(tx.empty, e('info'))]))],
    rows: [ui.buttons(ui.button('tk:open:purchase', tx.buy, e('bag')), ui.button('tk:open:seller', tx.apply, e('handshake')))],
    banner: 'sellers',
    footer: 'Verified Sellers',
  });
});

// ───────────── DODANIE I LIMIT (podanie, Admin Panel, /seller) → tekst odpowiedzi ─────────────
const uwagaNick = (member, ok) => {
  if (ok) return '';
  return member.id === member.guild.ownerId ? ' Discord does not allow bots to rename the **server owner**.' : ' Please move the **bot role** above theirs, so it can set the __nickname__.';
};
// kogo nie wolno dodać → powód
async function nieWolno(guild, member) {
  if (!member || member.user.bot) return 'Please select a **member** of this __server__.';
  const wpis = await listy.naLiscie(guild.id, member.id);
  return wpis ? `<@${member.id}> is on the **${listy.LISTY[wpis.kind].jako}**.` : null;
}
async function oglos(guild, member, offer) {
  const id = ids.channelId(guild.id, 'news');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) return;
  const rola = ids.roleId(guild.id, 'pingSellers');
  await ch
    .send(
      ui.panel({
        title: 'New Verified Seller',
        blocks: [{ text: ui.zaczepka({ body: `<@${member.id}> has **passed** our __verification__.`, cta: '**Click** the button __**below**__ to start a **purchase**.' }, 'handshake', offer ? ui.row('Offer', ui.code(offer)) : null), thumbnail: member.user.displayAvatarURL({ size: 256 }) }],
        rows: [ui.buttons(ui.button(`tk:open:purchase:${member.id}`, config.texts.sellers.buy, e('bag')))],
        banner: 'sellers',
        footer: 'Verified Sellers',
        top: rola ? `<@&${rola}>` : undefined,
        mentions: { roles: rola ? [rola] : [] },
      }),
    )
    .catch((err) => console.error('⚠️ Ogłoszenie sprzedawcy:', err.message));
}

async function zmienLimit(guild, member, limitGr, byId) {
  const stary = await Seller.findOneAndUpdate({ guildId: guild.id, userId: member.id, active: true }, { limitGr }, { runValidators: true }).lean();
  if (!stary) return null;
  const s = { ...stary, limitGr };
  const nickOk = await sellers.wymus(member, s);
  if (stary.limitGr !== limitGr)
    await team.zmiana(guild, {
      tytul: 'Limit Changed', staffId: byId, osoba: member, wiersze: [['Limit', `${ui.code(ui.zl(stary.limitGr))} ${e('next')} ${ui.code(ui.zl(limitGr))}`, 'money']],
      pv: `**Your limit** at ${ui.marka()} has been __changed__.`,
    });
  for (const k of ['sellers', 'admin']) registry.refreshSoon(guild, k);
  return `<@${member.id}> is now ${ui.code(sellers.nickDla(s))}.${uwagaNick(member, nickOk)}`;
}

async function dodaj(guild, member, { limitGr, offer = '', byId }) {
  if (await sellers.aktywny(guild.id, member.id)) return zmienLimit(guild, member, limitGr, byId);
  const { seller, nickOk } = await sellers.dodaj(guild, member, limitGr, byId);
  const oferta = ui.tnij(ui.clean(offer), 100);
  if (oferta) await Seller.updateOne({ _id: seller._id }, { offer: oferta });
  await team.zmiana(guild, {
    tytul: 'New Seller', staffId: byId, osoba: member, wiersze: [['Limit', ui.code(ui.zl(limitGr)), 'money'], oferta ? ['Offer', ui.code(oferta), 'bag'] : null],
    pvWiersze: [['Limit', ui.code(ui.zl(limitGr)), 'money']],
    pv: `**Welcome!** You are now a __verified seller__ at ${ui.marka()}. Please add your **payment details** on ${ids.channelMention(guild.id, 'sellerPanel', '#seller-panel')}.`,
  });
  await oglos(guild, member, oferta);
  return `<@${member.id}> is now a **verified seller**: ${ui.code(sellers.nickDla(seller))}.${uwagaNick(member, nickOk)}`;
}

// ───────────── PODANIA „BECOME A SELLER” ─────────────
const S = config.sellers;
tickets.rejestrujTyp('seller', {
  sprawdz: async (i) => {
    if (await sellers.aktywny(i.guildId, i.user.id)) return 'You are **already** a __verified seller__.';
    const ost = await Request.findOne({ guildId: i.guildId, userId: i.user.id, kind: 'application' }).sort({ createdAt: -1 }).lean();
    if (ost?.status === 'open') return 'Your application is **already** being __reviewed__.';
    const od = ost?.status === 'rejected' ? ost.decidedAt.getTime() + S.applyCooldownDays * DZIEN : 0;
    return od > Date.now() ? `Your last application was **rejected**. You can apply again ${ui.ts(od / 1000)}.` : null;
  },
  przygotuj: async (i, v) => {
    const r = await Request.create({ guildId: i.guildId, kind: 'application', userId: i.user.id, limitGr: ui.grosze(v('limit')) });
    return { refId: String(r._id), cofnij: () => Request.deleteOne({ _id: r._id }) };
  },
  // co już wiemy o kandydacie (listy, werdykty, zgłoszenia) – tylko gdy coś jest
  bloki: async (t, guild) => {
    const znane = await listy.historia(guild, { id: t.userId, keys: identity.kluczeOsoby({ id: t.userId, tag: t.userTag }), refId: t.refId });
    return znane.length ? [[ui.sekcja(e('list'), 'Our Records:'), ...znane].join('\n')] : [];
  },
  przyciski: async (t) => ((await Request.exists({ _id: t.refId, status: 'open' })) ? [ui.button('sl:ok', 'Accept Seller', e('ok')), ui.button('sl:no', 'Reject Application', e('no'))] : []),
  // zamknięte bez decyzji → można złożyć jeszcze raz
  poZamknieciu: (t) => Request.deleteOne({ _id: t.refId, status: 'open' }),
});
// „20” albo „20.50” (do okienka)
const kwotaPole = (gr) => (gr % 100 ? (gr / 100).toFixed(2) : String(gr / 100));
const odpowiedz = (t, pytanie) => {
  const q = tickets.typ('seller').questions.find((x) => x.id === pytanie);
  return (q && t.answers.find((a) => a.label === (q.short || q.label))?.value) || '';
};

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  const t = await Ticket.findOne({ channelId: i.channelId, status: 'open', type: 'seller' });
  const r = t?.refId && (await Request.findById(t.refId).lean());
  if (!r) return i.reply(ODP('This ticket is **already closed**.', 'err'));
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  if (r.status !== 'open') return i.reply(ODP('This application has **already been reviewed**.', 'err'));

  if (akcja === 'ok')
    return i.showModal(
      ui.modal('sl:okM', 'Accept Seller', [
        { id: 'limit', label: `Limit (${config.currency})`, placeholder: 'e.g. 20', value: kwotaPole(r.limitGr), max: 10 },
        { id: 'offer', label: 'Offer (Public)', placeholder: 'e.g. Discord Nitro, game keys', value: odpowiedz(t, 'offer').slice(0, 100), max: 100 },
      ]),
    );
  if (akcja === 'no') return i.showModal(ui.modal('sl:noM', 'Reject Application', [{ id: 'reason', label: 'Reason', style: 'paragraph', placeholder: 'e.g. Not enough experience', max: 300 }]));
  if (akcja !== 'okM' && akcja !== 'noM') return null;

  const przyjete = akcja === 'okM';
  const limitGr = przyjete ? ui.grosze(ui.wartosc(i, 'limit')) : r.limitGr;
  const reason = przyjete ? '' : ui.clean(ui.wartosc(i, 'reason'));
  if (przyjete && !(limitGr >= 100)) return i.reply(ODP('Please enter the **limit** as a number, e.g. __20__.', 'err'));
  const member = await i.guild.members.fetch(t.userId).catch(() => null);
  const zakaz = przyjete ? await nieWolno(i.guild, member) : null;
  if (zakaz) return i.reply(ODP(zakaz, 'err'));
  await i.deferReply({ flags: ui.EPH });
  // decyzja zapada raz – dwa kliknięcia naraz nie dodadzą sprzedawcy dwa razy
  const zapis = await Request.updateOne({ _id: r._id, status: 'open' }, { status: przyjete ? 'accepted' : 'rejected', decidedBy: i.user.id, decidedAt: new Date(), reason, limitGr });
  if (!zapis.modifiedCount) return i.editReply(ui.forEdit(ODP('This application has **already been reviewed**.', 'err')));
  const wynik = przyjete ? await dodaj(i.guild, member, { limitGr, offer: ui.wartosc(i, 'offer'), byId: i.user.id }) : '**Application rejected.**';
  await tickets.odswiezPodsumowanie(i.guild, t);
  const tresc = przyjete ? '**Congratulations!** Your application has been __accepted__.' : '**Your application** has been __rejected__.';
  const wiersz = reason ? ui.row('Reason', ui.code(reason)) : null;
  await i.channel.send(ui.info([ui.zaczepka({ body: tresc }, przyjete ? 'ok' : 'no', wiersz)], { title: 'Seller Application', footer: 'Seller Application', top: `<@${t.userId}>`, mentions: { users: [t.userId] } }));
  if (!przyjete) {
    if (member) await member.send(ui.panel({ title: 'Seller Application', small: true, blocks: [ui.zaczepka({ body: tresc }, 'no', wiersz)], footer: 'Seller Application' })).catch(() => {});
    await log(i.guild, 'team', 'Seller Application Rejected', [ui.row('Person', member ? kto(member.user) : `<@${t.userId}>`), ui.row('Reason', ui.code(reason)), ui.row('Decision By', `<@${i.user.id}>`), ui.row('Ticket ID', ui.code(t.code))], { user: member?.user });
  }
  await i.editReply(ui.forEdit(ODP(wynik, 'ok', 'Seller Application')));
  return tickets.zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: przyjete ? 'Application accepted' : `Application rejected: ${reason}`, delaySec: 60 });
}

// sprzedawca wyszedł z serwera → znika z listy zweryfikowanych (karta na #team-changes pokaże, ile zostało do rozliczenia)
async function guildMemberRemove(member) {
  if (await sellers.aktywny(member.guild.id, member.id)) await team.wyrzuc(member.guild, member.id, { powod: 'Left the server' });
}

module.exports = { name: 'zweryfikowani sprzedawcy', prefix: 'sl', handle, events: { guildMemberRemove }, dodaj, zmienLimit, nieWolno, kwotaPole, uwagaNick };
