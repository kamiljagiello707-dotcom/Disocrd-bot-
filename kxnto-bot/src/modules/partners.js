// 💙 kxnto™︲PARTNERSTWA + PANEL REALIZATORA
//   • realizator wrzuca reklamę partnera na #partnerstwa → bot sam sprawdza zaproszenie (działa? nie nasze? nie było niedawno?),
//     liczy stawkę wg liczby osób, daje ✅ i wysyła kartę „NAWIĄZANO PARTNERSTWO” (kto, z kim, ile już zrobił, ile zarobił),
//   • zła reklama znika, a realizator dostaje jej treść na PV z powodem, więc nic nie przepada,
//   • Panel Realizatora: Moje Statystyki, Historia, Topka, Stawki I Nasza Reklama, Poproś O Wypłatę, Dane Do Wypłaty,
//   • prośby o wypłatę lecą na #wypłaty (Wypłacono / Odrzuć), usunięcie reklamy cofa niewypłacone partnerstwo.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const liczniki = require('../services/liczniki.js');
const pings = require('./pings.js');
const { Partnership, Realizator, Payout, Guild } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const PT = config.partners;
const DZIEN = 24 * 60 * 60 * 1000;
const INVITE_RE = /(?:discord(?:app)?\.com\/invite|discord\.gg|dsc\.gg)\/([\w-]{2,32})/i;
const stawka = (osoby) => Math.round(([...PT.rates].sort((a, b) => b.min - a.min).find((r) => osoby >= r.min)?.rate || 0) * 100);
const partn = (n) => ui.odm(n, 'partnerstwo', 'partnerstwa', 'partnerstw');
const ODP = (tresc, typ = 'ok', tytul = 'Panel Realizatora') => ui.notice(tresc, typ, tytul);
const wTrakcie = new Set(); // dwa zgłoszenia naraz (ten sam serwer / ta sama wypłata) nie przejdą podwójnie

// saldo realizatora: niewypłacone partnerstwa, których nie ma w czekającej wypłacie
async function saldo(guildId, userId) {
  const czekajace = await Payout.find({ guildId, userId, status: 'pending' }).lean();
  const zablokowane = new Set(czekajace.flatMap((p) => p.partnerships.map(String)));
  const wolne = (await Partnership.find({ guildId, realizatorId: userId, paid: false }).lean()).filter((p) => !zablokowane.has(String(p._id)));
  return { wolne, doWyplatyGr: wolne.reduce((a, p) => a + p.rateGr, 0), wTrakcieGr: czekajace.reduce((a, p) => a + p.amountGr, 0) };
}
async function lacznie(guildId, userId) {
  const [r] = await Partnership.aggregate([{ $match: { guildId, realizatorId: userId } }, { $group: { _id: null, n: { $sum: 1 }, gr: { $sum: '$rateGr' }, wyplacone: { $sum: { $cond: ['$paid', '$rateGr', 0] } } } }]);
  return { n: r?.n || 0, gr: r?.gr || 0, wyplacone: r?.wyplacone || 0 };
}

// stały link do serwera (do naszej reklamy) – Discord oddaje istniejące zaproszenie, jeśli już je bot zrobił
async function link(guild) {
  const id = ids.channelId(guild.id, 'verify') || ids.channelId(guild.id, 'welcome');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  const inv = ch && (await ch.createInvite({ maxAge: 0, maxUses: 0, unique: false, reason: 'Reklama partnerstw' }).catch(() => null));
  if (inv?.url) {
    await Guild.updateOne({ guildId: guild.id }, { invite: inv.url });
    return inv.url;
  }
  const zapisany = (await Guild.findOne({ guildId: guild.id }, { invite: 1 }).lean())?.invite;
  return zapisany || (guild.vanityURLCode ? `https://discord.gg/${guild.vanityURLCode}` : 'https://discord.gg/...');
}

// ───────────── REKLAMA NA #PARTNERSTWA → KARTA ─────────────
async function karta(guild, p, inv) {
  const { n, gr } = await lacznie(guild.id, p.realizatorId);
  const partner = p.partnerUserId ? await guild.client.users.fetch(p.partnerUserId).catch(() => null) : null;
  const realizator = await guild.client.users.fetch(p.realizatorId).catch(() => null);
  return ui.panel({
    title: 'Nawiązano Partnerstwo',
    blocks: [
      {
        text: [
          `> ${ui.S(e('user'))}**Partnerstwo** __nawiązał__: <@${p.realizatorId}>`,
          `> ${ui.S(e('users'))}**Zawarto z:** ${partner ? `<@${partner.id}>` : ui.code(p.partnerName)}`,
          `> ${ui.S(e('invite'))}**Łącznie** __zrobił__ **On** partnerstw: ${ui.code(n)}`,
          `> ${ui.S(e('money'))}**Łącznie zarobił:** ${ui.code(ui.zl(gr))}`,
        ].join('\n'),
        thumbnail: inv?.guild?.iconURL?.({ size: 256 }) || (partner || realizator)?.displayAvatarURL({ size: 256 }),
      },
    ],
    footer: 'Partnerstwa',
  });
}

// zła reklama: znika z kanału, treść wraca na PV, na kanale krótka informacja na 15 s
async function odrzuc(msg, powod) {
  await msg.delete().catch(() => {});
  const dm = await msg.author
    .send(ui.panel({ title: 'Partnerstwo Odrzucone', small: true, blocks: [ui.quote(powod, e('no')), msg.content ? `${ui.sekcja(e('scroll'), 'Twoja Reklama:')}\n\`\`\`${msg.content.replace(/`/g, 'ˋ').slice(0, 1800)}\`\`\`` : null].filter(Boolean), footer: 'Partnerstwa' }))
    .catch(() => null);
  const inf = await msg.channel
    .send(ui.info([ui.quote(`<@${msg.author.id}> ${powod}`, e('no')), dm ? ui.cta('Treść reklamy masz na __PV__ - popraw i wrzuć **jeszcze raz**!') : null], { title: 'Partnerstwo Odrzucone', footer: 'Partnerstwa', color: ui.KOLORY.err, mentions: { users: [msg.author.id] } }))
    .catch(() => null);
  if (inf) setTimeout(() => inf.delete().catch(() => {}), 15000).unref?.();
  return null;
}

async function nowaReklama(msg) {
  const { guild } = msg;
  const kod = INVITE_RE.exec(msg.content || '')?.[1];
  // administracja może tu napisać zwykłą wiadomość (np. ogłoszenie) – bez zaproszenia to nie reklama
  if (!kod) return ids.maRole(msg.member, ['realizator']) ? odrzuc(msg, 'W reklamie **nie ma** zaproszenia na serwer (__discord.gg/...__)!') : null;
  if (!ids.isRealizator(msg.member)) return odrzuc(msg, config.texts.errors.noRealizator);
  const inv = await guild.client.fetchInvite(kod, { withCounts: true }).catch(() => null);
  if (!inv?.guild) return odrzuc(msg, 'To zaproszenie **nie działa** - weź od partnera __stały link__ (bez limitu czasu).');
  if (inv.guild.id === guild.id) return odrzuc(msg, 'To link do **naszego** serwera - wrzuć reklamę __partnera__!');
  const klucz = `${guild.id}:${inv.guild.id}`;
  if (wTrakcie.has(klucz)) return odrzuc(msg, 'To partnerstwo **już się dodaje**!');
  wTrakcie.add(klucz);
  try {
    const ost = await Partnership.findOne({ guildId: guild.id, partnerGuildId: inv.guild.id }).sort({ createdAt: -1 }).lean();
    const znowu = ost && ost.createdAt.getTime() + PT.repeatDays * DZIEN;
    if (znowu && znowu > Date.now()) return odrzuc(msg, `Partnerstwo z ${ui.code(inv.guild.name)} było ${ui.ts(ost.createdAt)} - następne możliwe ${ui.ts(znowu / 1000)}.`);
    const osoby = inv.memberCount || inv.approximateMemberCount || 0;
    // „Zawarto z” = osoba oznaczona w reklamie, a jak nikogo – ten, kto zrobił zaproszenie
    const oznaczony = msg.mentions?.users?.find?.((u) => !u.bot && u.id !== msg.author.id);
    const partnerUserId = oznaczony?.id || (inv.inviter && !inv.inviter.bot ? inv.inviter.id : null);
    const p = await Partnership.create({ guildId: guild.id, realizatorId: msg.author.id, partnerGuildId: inv.guild.id, partnerName: ui.tnij(inv.guild.name || 'Serwer', 100), invite: `https://discord.gg/${inv.code || kod}`, members: osoby, rateGr: stawka(osoby), partnerUserId, channelId: msg.channelId, messageId: msg.id });
    await msg.react(ui.parseEmoji(e('ok'))?.id || PT.reaction).catch(() => msg.react(PT.reaction).catch(() => {}));
    const k = await msg.channel.send(await karta(guild, p, inv));
    await Partnership.updateOne({ _id: p._id }, { cardId: k.id });
    if (PT.ping) await pings.ping(msg.channel, 'pingPartner');
    await liczniki.odswiez(guild, 'partners');
    registry.refreshSoon(guild, 'admin');
    await log(guild, 'partnerstwa', 'Nowe Partnerstwo', [ui.row('Realizator', `<@${msg.author.id}>`), ui.row('Serwer', `${ui.code(p.partnerName)} ${ui.code(ui.odm(osoby, 'osoba', 'osoby', 'osób'))}`), partnerUserId ? ui.row('Zawarto Z', `<@${partnerUserId}>`) : null, ui.row('Zarobek', ui.code(ui.zl(p.rateGr))), ui.row('Reklama', msg.url)], { user: msg.author });
    return p;
  } finally {
    wTrakcie.delete(klucz);
  }
}

async function messageCreate(msg) {
  if (!msg.guild || msg.author?.bot || msg.channelId !== ids.channelId(msg.guild.id, 'partners')) return;
  await nowaReklama(msg);
}

// reklama usunięta → niewypłacone partnerstwo znika (karta, licznik i kaska też), także z czekającej wypłaty
async function messageDelete(msg) {
  if (!msg.guild || msg.channelId !== ids.channelId(msg.guild.id, 'partners')) return;
  const p = await Partnership.findOneAndDelete({ guildId: msg.guild.id, messageId: msg.id, paid: false }).lean();
  if (!p) return;
  const w = await Payout.findOneAndUpdate({ guildId: msg.guild.id, status: 'pending', partnerships: p._id }, { $pull: { partnerships: p._id }, $inc: { amountGr: -p.rateGr } }, { new: true });
  if (w && w.amountGr <= 0) await Payout.updateOne({ _id: w._id }, { status: 'rejected' });
  if (w) await odswiezWyplate(msg.guild, w._id);
  const ch = msg.channel || (await msg.guild.channels.fetch(msg.channelId).catch(() => null));
  if (ch && p.cardId) await (await ch.messages.fetch(p.cardId).catch(() => null))?.delete().catch(() => {});
  await liczniki.odswiez(msg.guild, 'partners');
  await log(msg.guild, 'partnerstwa', 'Partnerstwo Usunięte', [ui.row('Realizator', `<@${p.realizatorId}>`), ui.row('Serwer', ui.code(p.partnerName)), ui.row('Cofnięto', ui.code(ui.zl(p.rateGr)))], { color: ui.KOLORY.err });
}

// ───────────── PANEL REALIZATORA ─────────────
async function panelRealizatora() {
  const tx = config.texts.realizator;
  return ui.panel({
    title: tx.title,
    blocks: [[ui.quote(tx.body, e('handshake')), '', ui.cta(tx.cta)].join('\n')],
    rows: [
      ui.select('pt:opt', tx.placeholder, [
        { label: 'MOJE STATYSTYKI', value: 'staty', emoji: e('chart'), description: 'Sprawdź ile partnerstw zrobiłeś i ile zarobiłeś' },
        { label: 'HISTORIA PARTNERSTW', value: 'historia', emoji: e('scroll'), description: 'Zobacz swoje ostatnie partnerstwa' },
        { label: 'TOPKA REALIZATORÓW', value: 'topka', emoji: e('crown'), description: 'Sprawdź kto zrobił najwięcej partnerstw' },
        { label: 'STAWKI I REKLAMA', value: 'stawki', emoji: e('megaphone'), description: 'Ile zarabiasz i nasza reklama do skopiowania' },
        { label: 'POPROŚ O WYPŁATĘ', value: 'wyplata', emoji: e('dolar'), description: `Wypłać swoją kaskę (od ${ui.kwota(PT.minPayout)})` },
        { label: 'DANE DO WYPŁATY', value: 'dane', emoji: e('card'), description: 'Ustaw gdzie mamy wysłać Twoją kaskę' },
      ]),
    ],
    banner: 'realizator',
    footer: 'Panel Realizatora',
  });
}
registry.register('realizator', panelRealizatora);

const doWyplaty = (guildId, userId) => Realizator.findOne({ guildId, userId }).lean();

async function staty(guild, user) {
  const l = await lacznie(guild.id, user.id);
  const s = await saldo(guild.id, user.id);
  const r = await doWyplaty(guild.id, user.id);
  const dzis = await Partnership.countDocuments({ guildId: guild.id, realizatorId: user.id, createdAt: { $gte: ui.poczatekDnia() } });
  const brak = !r?.method ? 'ustaw dane do wypłaty' : s.doWyplatyGr < PT.minPayout * 100 ? `brakuje ${ui.zl(PT.minPayout * 100 - s.doWyplatyGr)}` : null;
  return ui.panel({
    title: 'Moje Statystyki',
    blocks: [
      {
        text: [
          ui.row('Realizator', `<@${user.id}>`),
          ui.row('Partnerstwa', `${ui.code(l.n)} ${ui.code(`dzisiaj ${dzis}`)}`),
          ui.row('Zarobiłeś __łącznie__', ui.code(ui.zl(l.gr))),
          ui.row('Wypłacone', ui.code(ui.zl(l.wyplacone))),
          '',
          ui.row('Do Wypłaty', ui.code(ui.zl(s.doWyplatyGr))),
          s.wTrakcieGr ? ui.row('Czeka Na Przelew', ui.code(ui.zl(s.wTrakcieGr))) : null,
          ui.row('Możesz Wypłacić', brak ? `${ui.code('Jeszcze Nie')} ${ui.code(brak)}` : ui.code('Tak')),
        ]
          .filter((x) => x !== null)
          .join('\n'),
        thumbnail: user.displayAvatarURL({ size: 256 }),
      },
    ],
    ephemeral: true,
    footer: 'Panel Realizatora',
  });
}

async function historia(guild, userId) {
  const lista = await Partnership.find({ guildId: guild.id, realizatorId: userId }).sort({ createdAt: -1 }).limit(10).lean();
  if (!lista.length) return ODP(`**Pusto!** Wrzuć pierwszą reklamę na ${ids.channelMention(guild.id, 'partners', '#partnerstwa')} - resztę __policzy bot__!`, 'info', 'Historia Partnerstw');
  const linie = lista.map((p) => ui.li(`**${ui.tnij(ui.clean(p.partnerName), 40)}** - ${ui.code(ui.zl(p.rateGr))}${p.paid ? ` ${ui.code('wypłacone')}` : ''} ${ui.ts(p.createdAt)}`));
  return ui.panel({ title: 'Historia Partnerstw', blocks: [linie.join('\n')], ephemeral: true, footer: 'Panel Realizatora' });
}

async function topka(guild) {
  const top = await Partnership.aggregate([{ $match: { guildId: guild.id } }, { $group: { _id: '$realizatorId', n: { $sum: 1 }, gr: { $sum: '$rateGr' } } }, { $sort: { n: -1, gr: -1 } }, { $limit: 10 }]);
  if (!top.length) return ODP('**Topka jest pusta!** Zrób __pierwsze__ partnerstwo i **wskakuj**!', 'info', 'Topka Realizatorów');
  return ui.panel({ title: 'Topka Realizatorów', blocks: [top.map((t, n) => ui.li(`${ui.code(`${n + 1}.`)} <@${t._id}> - ${ui.code(partn(t.n))} ${ui.code(ui.zl(t.gr))}`)).join('\n')], ephemeral: true, footer: 'Panel Realizatora' });
}

async function stawki(guild) {
  const lista = [...PT.rates].sort((a, b) => a.min - b.min).map((r) => ui.row(r.min ? `Od ${r.min} Osób` : 'Każdy Serwer', ui.code(ui.kwota(r.rate)), e('users')));
  const reklama = ui.fill(PT.ad, { link: await link(guild) });
  return ui.panel({
    title: 'Stawki I Reklama',
    blocks: [
      [ui.quote('**Ile zarobisz** za jedno __partnerstwo__? Im **większy** serwer partnera, tym __lepiej__!', e('dolar')), '', ...lista, '', ui.row('Wypłata Od', ui.code(ui.kwota(PT.minPayout))), ui.row('Ten Sam Serwer', ui.code(`co ${ui.odm(PT.repeatDays, 'dzień', 'dni', 'dni')}`))].join('\n'),
      'sep',
      `${ui.sekcja(e('scroll'), 'Nasza Reklama:')}\n\`\`\`${reklama.replace(/`/g, 'ˋ')}\`\`\``,
      ui.cta(`**Skopiuj** naszą reklamę dla partnera, a jego reklamę **wrzuć** na ${ids.channelMention(guild.id, 'partners', '#partnerstwa')} i __oznacz go__!`),
    ],
    ephemeral: true,
    footer: 'Panel Realizatora',
  });
}

// ───────────── WYPŁATY (#wypłaty) ─────────────
const STATUS = { pending: 'Czeka Na Przelew', paid: 'Wypłacone', rejected: 'Odrzucone' };
async function kartaWyplaty(guild, p) {
  const user = await guild.client.users.fetch(p.userId).catch(() => null);
  const czeka = p.status === 'pending';
  return ui.panel({
    title: 'Wypłata Realizatora',
    blocks: [
      {
        text: [ui.row('Realizator', `<@${p.userId}>`), ui.row('Kwota', ui.code(ui.zl(p.amountGr))), ui.row('Metoda', ui.code(p.method)), ui.row('Dane', ui.code(p.data)), ui.row('Partnerstwa', ui.code(p.partnerships.length)), ui.row('Status', ui.code(STATUS[p.status])), p.decidedBy ? ui.row('Decyzja', `<@${p.decidedBy}>`) : null].filter(Boolean).join('\n'),
        thumbnail: user?.displayAvatarURL({ size: 256 }),
      },
    ],
    rows: czeka ? ui.stack(ui.button(`pt:wyplac:${p._id}`, 'Wypłacono', e('ok')), ui.button(`pt:odrzuc:${p._id}`, 'Odrzuć Wypłatę', e('no'))) : [],
    color: p.status === 'paid' ? ui.KOLORY.ok : p.status === 'rejected' ? ui.KOLORY.err : undefined,
    footer: 'Wypłaty',
  });
}
async function odswiezWyplate(guild, id) {
  const p = await Payout.findById(id).lean();
  const chId = ids.channelId(guild.id, 'payouts');
  const ch = p?.messageId && chId && (await guild.channels.fetch(chId).catch(() => null));
  const msg = ch && (await ch.messages.fetch(p.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(await kartaWyplaty(guild, p))).catch(() => {});
}

async function popros(i) {
  const r = await doWyplaty(i.guildId, i.user.id);
  if (!r?.method || !r?.data) return ODP('Najpierw **ustaw**, gdzie wysłać kaskę - wybierz z menu __DANE DO WYPŁATY__!', 'err');
  const klucz = `wyplata:${i.guildId}:${i.user.id}`;
  if (wTrakcie.has(klucz)) return ODP('Twoja prośba **już leci** - __sekunda__!', 'info');
  wTrakcie.add(klucz);
  try {
    const s = await saldo(i.guildId, i.user.id);
    if (!s.doWyplatyGr && s.wTrakcieGr) return ODP(`Twoja wypłata ${ui.code(ui.zl(s.wTrakcieGr))} **czeka już** na przelew!`, 'info');
    if (s.doWyplatyGr < PT.minPayout * 100) return ODP(`Wypłata jest **od** ${ui.code(ui.kwota(PT.minPayout))}, a masz ${ui.code(ui.zl(s.doWyplatyGr))} - __lecimy dalej__!`, 'err');
    const id = ids.channelId(i.guildId, 'payouts');
    const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
    if (!ch) return ODP(config.texts.errors.notSetup, 'err');
    const p = await Payout.create({ guildId: i.guildId, userId: i.user.id, amountGr: s.doWyplatyGr, method: r.method, data: r.data, partnerships: s.wolne.map((x) => x._id) });
    const msg = await ch.send(await kartaWyplaty(i.guild, p));
    await Payout.updateOne({ _id: p._id }, { messageId: msg.id });
    await log(i.guild, 'partnerstwa', 'Prośba O Wypłatę', [ui.row('Realizator', `<@${i.user.id}>`), ui.row('Kwota', ui.code(ui.zl(p.amountGr))), ui.row('Karta', msg.url)], { user: i.user });
    registry.refreshSoon(i.guild, 'admin');
    return ODP(`**Poszło!** ${ui.code(ui.zl(p.amountGr))} na ${ui.code(r.method)} - administracja da Ci znać na __PV__.`);
  } finally {
    wTrakcie.delete(klucz);
  }
}

// ───────────── OBSŁUGA ─────────────
async function handle(i) {
  const [, akcja, a1] = i.customId.split(':');
  if (akcja === 'opt') {
    if (!ids.isRealizator(i.member)) {
      await i.reply(ui.notice(config.texts.errors.noRealizator, 'err'));
      return registry.reset(i, 'realizator');
    }
    const v = i.values[0];
    if (v === 'dane') {
      const r = await doWyplaty(i.guildId, i.user.id);
      await i.showModal(
        ui.modal('pt:daneM', 'Dane Do Wypłaty', [
          { id: 'metoda', label: 'Metoda Wypłaty', type: 'select', options: PT.payoutMethods.map((m) => ({ label: m, value: m, emoji: e('money'), default: r?.method === m })) },
          { id: 'dane', label: 'Numer / E-mail / Adres Portfela', placeholder: 'np. 123 456 789', value: r?.data || '', max: 120 },
        ]),
      );
    } else {
      await i.deferReply({ flags: ui.EPH });
      const widoki = { staty: () => staty(i.guild, i.user), historia: () => historia(i.guild, i.user.id), topka: () => topka(i.guild), stawki: () => stawki(i.guild), wyplata: () => popros(i) };
      await i.editReply(ui.forEdit(await widoki[v]()));
    }
    return registry.reset(i, 'realizator');
  }
  if (akcja === 'daneM') {
    if (!ids.isRealizator(i.member)) return i.reply(ui.notice(config.texts.errors.noRealizator, 'err'));
    const method = ui.wartosc(i, 'metoda');
    await Realizator.updateOne({ guildId: i.guildId, userId: i.user.id }, { method, data: ui.wartosc(i, 'dane') }, { upsert: true, runValidators: true });
    return i.reply(ODP(`**Zapisane!** Wypłaty polecą na ${ui.code(method)}.`));
  }

  // decyzje administracji
  if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'odrzuc') return i.showModal(ui.modal(`pt:odrzucM:${a1}`, 'Odrzuć Wypłatę', [{ id: 'powod', label: 'Powód', style: 'paragraph', max: 300 }]));
  if (akcja === 'wyplac' || akcja === 'odrzucM') {
    const ok = akcja === 'wyplac';
    const p = await Payout.findOneAndUpdate({ _id: a1, guildId: i.guildId, status: 'pending' }, { status: ok ? 'paid' : 'rejected', decidedBy: i.user.id }, { new: true }).catch(() => null);
    if (!p) return i.reply(ODP('Ta wypłata jest **już rozpatrzona**!', 'err', 'Wypłaty'));
    await i.deferReply({ flags: ui.EPH });
    if (ok) await Partnership.updateMany({ _id: { $in: p.partnerships } }, { paid: true });
    const powod = ok ? '' : ui.wartosc(i, 'powod');
    await odswiezWyplate(i.guild, p._id);
    const u = await i.client.users.fetch(p.userId).catch(() => null);
    if (u)
      await u
        .send(ui.panel({ title: 'Wypłata', small: true, blocks: [[ui.quote(ok ? `**Kaska poszła!** ${ui.code(ui.zl(p.amountGr))} leci na ${ui.code(p.method)} - **dzięki** za __robotę__!` : `Wypłata ${ui.code(ui.zl(p.amountGr))} została __odrzucona__ - kaska **wróciła** na Twoje saldo.`, e(ok ? 'ok' : 'no')), powod ? ui.row('Powód', ui.code(powod)) : null].filter(Boolean).join('\n')], footer: 'Panel Realizatora' }))
        .catch(() => {});
    await log(i.guild, 'finanse', ok ? 'Wypłata Realizatora' : 'Wypłata Odrzucona', [ui.row('Realizator', `<@${p.userId}>`), ui.row('Kwota', ui.code(ui.zl(p.amountGr))), powod ? ui.row('Powód', ui.code(powod)) : null, ui.row('Decyzja', `<@${i.user.id}>`)]);
    registry.refreshSoon(i.guild, 'admin');
    return i.editReply(ui.forEdit(ODP(ok ? `**Wypłacone!** <@${p.userId}> dostał info na __PV__.` : '**Odrzucone** - realizator dostał powód na __PV__.', 'ok', 'Wypłaty')));
  }
  return null;
}

module.exports = { name: 'partnerstwa', prefix: 'pt', handle, events: { messageCreate, messageDelete }, stawka, saldo, lacznie, link };
