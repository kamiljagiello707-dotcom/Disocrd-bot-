// 🎮 TanieGierki︲PARTNERSTWA + PANEL REALIZATORA:
//   • Stawka – tabela stawek wg wielkości serwera partnera + nasza reklama do skopiowania (z linkiem, który bot robi sam),
//   • Panel Realizatora – Dodaj Partnerstwo (bot sprawdza zaproszenie: nazwa i liczba osób → stawka, blokada powtórek),
//     Moje Statystyki, Historia, Dane Do Wypłaty, Poproś O Wypłatę (od X zł) → administracja klika Wypłacono / Odrzuć,
//   • kanał partnerstw – reklamy partnerów + panel „Zostań Partnerem” zawsze na dole, licznik w nazwie kanału.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const liczniki = require('../services/liczniki.js');
const tickets = require('./tickets.js');
const { Partnership, Realizator, Payout } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const PT = config.partners;
const DZIEN = 24 * 60 * 60 * 1000;
const stawka = (osoby) => Math.round(([...PT.rates].sort((a, b) => b.min - a.min).find((r) => osoby >= r.min)?.rate || 0) * 100);
const zakres = () => `${ui.kwota(Math.min(...PT.rates.map((r) => r.rate)))} - ${ui.kwota(Math.max(...PT.rates.map((r) => r.rate)))}`;

// saldo realizatora: niewypłacone partnerstwa, których nie ma w czekającej wypłacie
async function saldo(guildId, userId) {
  const czekajace = await Payout.find({ guildId, userId, status: 'pending' }).lean();
  const zablokowane = czekajace.flatMap((p) => p.partnerships.map(String));
  const wolne = (await Partnership.find({ guildId, realizatorId: userId, paid: false }).lean()).filter((p) => !zablokowane.includes(String(p._id)));
  return { wolne, doWyplatyGr: wolne.reduce((a, p) => a + p.rateGr, 0), wTrakcieGr: czekajace.reduce((a, p) => a + p.amountGr, 0) };
}

// stały link do serwera (do reklamy) – Discord oddaje istniejące zaproszenie, jeśli takie już jest
async function link(guild) {
  const id = ids.channelId(guild.id, 'verify') || ids.channelId(guild.id, 'welcome');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  const inv = ch && (await ch.createInvite({ maxAge: 0, maxUses: 0, unique: false, reason: 'Reklama partnerstw' }).catch(() => null));
  return inv?.url || (guild.vanityURLCode ? `https://discord.gg/${guild.vanityURLCode}` : 'https://discord.gg/...');
}

// ───────────── PANELE ─────────────
async function panelPartnerstw(guild) {
  const ile = await Partnership.countDocuments({ guildId: guild.id });
  return ui.panel({
    title: 'Partnerstwa',
    blocks: [
      [
        ui.quote(`**Masz serwer** i chcesz __partnerstwa__ z ${ui.marka()}? **Zgłoś się** - nasi realizatorzy **ogarną resztę**!`, e('handshake')),
        '',
        ui.row('Partnerstw', ui.code(ile)),
        '',
        ui.cta('**Kliknij** przycisk __**poniżej**__ i opisz swój serwer!'),
      ].join('\n'),
    ],
    rows: ui.stack(ui.button('pt:zostan', 'Kliknij, aby zostać partnerem!', e('handshake'))),
    banner: 'partnerstwa',
    footer: 'Partnerstwa',
  });
}
registry.register('partnersInfo', panelPartnerstw);

async function panelStawki(guild) {
  const stawki = [...PT.rates].sort((a, b) => a.min - b.min).map((r) => `> ${e('users')} ${ui.sep()} **Od ${r.min} osób** — ${ui.code(ui.kwota(r.rate))}`);
  const reklama = ui.fill(PT.ad, { link: await link(guild) });
  return ui.panel({
    title: 'Stawka',
    blocks: [
      [ui.quote(`**Ile zarobisz** za jedno __partnerstwo__? To zależy od **wielkości serwera** partnera!`, e('dolar')), '', ...stawki].join('\n'),
      [
        ui.li(`**Wypłata Od:** ${ui.code(ui.kwota(PT.minPayout))}`),
        ui.li(`**Ten Sam Serwer:** ${ui.code(`co ${PT.repeatDays} dni`)}`),
        ui.li(`**Liczy Się:** ${ui.code('tylko wstawione przez Panel Realizatora')}`),
      ].join('\n'),
      `${ui.sekcja(e('scroll'), 'Nasza Reklama:')}\n\`\`\`${reklama.replace(/`/g, 'ˋ')}\`\`\``,
      ui.cta(`**Wstawiaj** partnerstwa przez ${ids.channelMention(guild.id, 'realizatorPanel', '#panel-realizatora')} - kasa __liczy się sama__!`),
    ],
    banner: 'stawka',
    footer: 'Stawka',
  });
}
registry.register('rate', panelStawki);

async function panelRealizatora() {
  return ui.panel({
    title: 'Panel Realizatora',
    blocks: [
      [
        ui.quote('**Panel Zarządzania Realizatora**!', e('money')),
        ui.quote(`Sprawdź swoje **statystyki i zarobki**, poproś o **wypłatę** *(od ${ui.kwota(PT.minPayout)})* lub **dodaj dane płatności**!`, e('arrow')),
        '',
        ui.quote('**Wybierz** interesującą Cię **opcję** z menu poniżej!', e('arrow')),
      ].join('\n'),
    ],
    rows: [
      ui.select('pt:opt', 'Wybierz opcję z panelu realizatora!', [
        { label: 'Dodaj Partnerstwo', value: 'dodaj', emoji: e('plus') },
        { label: 'Moje Statystyki', value: 'staty', emoji: e('chart') },
        { label: 'Historia Partnerstw', value: 'historia', emoji: e('scroll') },
        { label: 'Poproś O Wypłatę', value: 'wyplata', emoji: e('dolar') },
        { label: 'Dane Do Wypłaty', value: 'dane', emoji: e('card') },
      ]),
    ],
    banner: 'realizator',
    footer: 'Panel Realizatora',
  });
}
registry.register('realizator', panelRealizatora);

// ───────────── OBSŁUGA ─────────────
async function handle(i) {
  const [, akcja, a1] = i.customId.split(':');
  if (akcja === 'zostan') return tickets.pokazFormularz(i, 'partner');

  // panel realizatora
  if (akcja === 'opt') {
    if (!ids.isRealizator(i.member)) {
      await i.reply(ui.notice('To panel **dla realizatorów** - złóż podanie na __rekrutacji__!', 'err'));
      return registry.reset(i, 'realizator');
    }
    const v = i.values[0];
    if (v === 'dodaj') {
      await i.showModal(
        ui.modal('pt:dodajM', 'Dodaj Partnerstwo', [
          { id: 'invite', label: 'Zaproszenie na serwer partnera', placeholder: 'https://discord.gg/...', max: 100 },
          { id: 'reklama', label: 'Reklama partnera', style: 'paragraph', placeholder: 'Wklej reklamę serwera partnera...', max: 1800 },
          { id: 'kto', label: 'ID osoby z serwera partnera (opcjonalnie)', placeholder: '123456789012345678', required: false, max: 20 },
        ]),
      );
    } else if (v === 'dane') {
      const r = await Realizator.findOne({ guildId: i.guildId, userId: i.user.id }).lean();
      await i.showModal(
        ui.modal('pt:daneM', 'Dane Do Wypłaty', [
          { id: 'metoda', label: 'Metoda wypłaty', type: 'select', options: PT.payoutMethods.map((m) => ({ label: m, value: m, emoji: e('money'), default: r?.method === m })) },
          { id: 'dane', label: 'Numer / e-mail / adres portfela', placeholder: 'np. 123 456 789', value: r?.data || '', max: 120 },
        ]),
      );
    } else {
      if (v === 'staty') await i.reply(await staty(i));
      if (v === 'historia') {
        const lista = await Partnership.find({ guildId: i.guildId, realizatorId: i.user.id }).sort({ createdAt: -1 }).limit(12).lean();
        const linie = lista.map((p) => ui.li(`${ui.code(ui.tnij(p.partnerName, 40))} ${ui.code(`${p.members} osób`)} ${ui.code(ui.zl(p.rateGr))} ${ui.code(p.paid ? 'wypłacone' : 'do wypłaty')} ${ui.ts(p.createdAt)}`));
        await i.reply(ui.panel({ title: 'Historia Partnerstw', blocks: [linie.length ? linie.join('\n') : ui.quote('**Pusto!** Wstaw __pierwsze__ partnerstwo!', e('scroll'))], ephemeral: true, footer: 'Panel Realizatora' }));
      }
      if (v === 'wyplata') await i.reply(await wyplata(i));
    }
    return registry.reset(i, 'realizator');
  }

  if (akcja === 'daneM') {
    await Realizator.updateOne({ guildId: i.guildId, userId: i.user.id }, { method: ui.wartosc(i, 'metoda'), data: ui.wartosc(i, 'dane') }, { upsert: true, runValidators: true });
    return i.reply(ui.notice(`**Zapisano!** Wypłaty lecą na ${ui.code(ui.wartosc(i, 'metoda'))}.`, 'ok', 'Dane Do Wypłaty'));
  }

  if (akcja === 'dodajM') {
    if (!ids.isRealizator(i.member)) return i.reply(ui.notice(config.texts.errors.noStaff, 'err'));
    const kod = (/(?:discord(?:app)?\.com\/invite|discord\.gg)\/([\w-]{2,32})/i.exec(ui.wartosc(i, 'invite')) || [])[1] || ui.wartosc(i, 'invite').trim();
    await i.deferReply({ flags: ui.EPH });
    const inv = await i.client.fetchInvite(kod, { withCounts: true }).catch(() => null);
    if (!inv?.guild) return i.editReply(ui.forEdit(ui.notice('To zaproszenie **nie działa** - wklej __stały__ link (bez limitu czasu).', 'err')));
    if (inv.guild.id === i.guildId) return i.editReply(ui.forEdit(ui.notice('To link do **naszego** serwera 😄', 'err')));
    const ostatnie = await Partnership.findOne({ guildId: i.guildId, partnerGuildId: inv.guild.id }).sort({ createdAt: -1 }).lean();
    if (ostatnie && ostatnie.createdAt.getTime() + PT.repeatDays * DZIEN > Date.now())
      return i.editReply(ui.forEdit(ui.notice(`Partnerstwo z **${inv.guild.name}** było ${ui.ts(ostatnie.createdAt)} - kolejne możliwe ${ui.ts((ostatnie.createdAt.getTime() + PT.repeatDays * DZIEN) / 1000)}.`, 'err')));
    const osoby = inv.memberCount || inv.approximateMemberCount || 0;
    const rateGr = stawka(osoby);
    const ktoId = ui.wartosc(i, 'kto').replace(/\D/g, '');
    const p = await Partnership.create({ guildId: i.guildId, realizatorId: i.user.id, partnerGuildId: inv.guild.id, partnerName: ui.tnij(inv.guild.name, 100), invite: `https://discord.gg/${inv.code}`, members: osoby, rateGr, partnerUserId: ids.SNOWFLAKE.test(ktoId) ? ktoId : null });
    const id = ids.channelId(i.guildId, 'partners');
    const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
    if (ch) {
      const msg = await ch
        .send(
          ui.panel({
            title: 'Partnerstwo',
            small: true,
            blocks: [ui.tnij(ui.wartosc(i, 'reklama'), 1900), [ui.row('Serwer', ui.code(inv.guild.name)), ui.row('Link', `https://discord.gg/${inv.code}`), ui.row('Realizator', `<@${i.user.id}>`)].join('\n')],
            footer: 'Partnerstwa',
          }),
        )
        .catch(() => null);
      if (msg) await Partnership.updateOne({ _id: p._id }, { messageId: msg.id });
      sticky.poWiadomosci(ch, 'partnersInfo', 2000);
    }
    await liczniki.odswiez(i.guild, 'partners');
    await log(i.guild, 'finanse', 'Nowe Partnerstwo', [ui.row('Realizator', `<@${i.user.id}>`), ui.row('Serwer', ui.code(`${inv.guild.name} • ${osoby} osób`)), ui.row('Stawka', ui.code(ui.zl(rateGr)))], { user: i.user });
    return i.editReply(ui.forEdit(ui.notice(`**Partnerstwo dodane!** ${ui.code(inv.guild.name)} ${ui.code(`${osoby} osób`)} - zarabiasz ${ui.code(ui.zl(rateGr))}.`, 'ok', 'Partnerstwo')));
  }

  // decyzje administracji o wypłacie
  if (['wypSel', 'wyplac', 'odrzuc', 'odrzucM'].includes(akcja)) {
    if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
    const id = akcja === 'wypSel' ? i.values[0] : a1;
    const p = await Payout.findOne({ _id: id, guildId: i.guildId }).catch(() => null);
    if (!p) return i.reply(ui.notice('Tej wypłaty **nie ma**.', 'err'));
    if (p.status !== 'pending') return i.reply(ui.notice('Ta wypłata jest **już rozpatrzona**.', 'err'));
    if (akcja === 'wypSel')
      return i.update(
        ui.forEdit(
          ui.panel({
            title: 'Wypłata',
            blocks: [[ui.row('Realizator', `<@${p.userId}>`), ui.row('Kwota', ui.code(ui.zl(p.amountGr))), ui.row('Metoda', ui.code(p.method)), ui.row('Dane', ui.code(p.data)), ui.row('Partnerstwa', ui.code(p.partnerships.length))].join('\n')],
            rows: [ui.buttons(ui.button(`pt:wyplac:${p._id}`, 'Wypłacono', e('ok')), ui.button(`pt:odrzuc:${p._id}`, 'Odrzuć', e('no')))],
            ephemeral: true,
            footer: 'Panel Admina',
          }),
        ),
      );
    if (akcja === 'odrzuc') return i.showModal(ui.modal(`pt:odrzucM:${p._id}`, 'Odrzuć Wypłatę', [{ id: 'powod', label: 'Powód', style: 'paragraph', max: 300 }]));
    const wyplacono = akcja === 'wyplac';
    const powod = wyplacono ? '' : ui.wartosc(i, 'powod');
    p.set({ status: wyplacono ? 'paid' : 'rejected', decidedBy: i.user.id });
    await p.save();
    if (wyplacono) await Partnership.updateMany({ _id: { $in: p.partnerships } }, { paid: true });
    const u = await i.client.users.fetch(p.userId).catch(() => null);
    if (u)
      await u
        .send(ui.panel({ title: 'Wypłata', small: true, blocks: [ui.quote(wyplacono ? `**Wypłacone!** ${ui.code(ui.zl(p.amountGr))} poleciało na ${ui.code(p.method)} - **dzięki za robotę**!` : `Wypłata ${ui.code(ui.zl(p.amountGr))} została __odrzucona__.`, e(wyplacono ? 'ok' : 'no')), powod ? ui.cta(`**Powód:** ${ui.code(powod)}`) : null].filter(Boolean), footer: 'Panel Realizatora' }))
        .catch(() => {});
    await log(i.guild, 'finanse', wyplacono ? 'Wypłata Zrobiona' : 'Wypłata Odrzucona', [ui.row('Realizator', `<@${p.userId}>`), ui.row('Kwota', ui.code(ui.zl(p.amountGr))), powod ? ui.row('Powód', ui.code(powod)) : null, ui.row('Decyzja', `<@${i.user.id}>`)]);
    registry.refreshSoon(i.guild, 'admin');
    return i.reply(ui.notice(wyplacono ? `**Oznaczono** jako wypłacone - <@${p.userId}> dostał info.` : '**Odrzucono** wypłatę.', 'ok', 'Wypłata'));
  }
  return null;
}

async function staty(i) {
  const wszystkie = await Partnership.find({ guildId: i.guildId, realizatorId: i.user.id }).lean();
  const s = await saldo(i.guildId, i.user.id);
  const wyplacone = wszystkie.filter((p) => p.paid).reduce((a, p) => a + p.rateGr, 0);
  const dzis = wszystkie.filter((p) => p.createdAt >= ui.poczatekDnia()).length;
  const r = await Realizator.findOne({ guildId: i.guildId, userId: i.user.id }).lean();
  const moze = s.doWyplatyGr >= PT.minPayout * 100 && Boolean(r?.method);
  const czemu = !r?.method ? 'ustaw dane do wypłaty' : `brakuje ${ui.zl(PT.minPayout * 100 - s.doWyplatyGr)}`;
  return ui.panel({
    title: 'Statystyki Realizatora',
    small: false,
    blocks: [
      {
        text: [
          ui.sekcja(e('user'), `Statystyki realizatora: <@${i.user.id}>`),
          ui.row('Zrealizowane partnerstwa', ui.code(`${wszystkie.length} • dzisiaj ${dzis}`), e('handshake')),
          ui.row('Zarobione środki (saldo)', ui.code(ui.zl(s.doWyplatyGr)), e('money')),
          ui.row('Aktualna stawka', `${ui.code(zakres())} / partnerstwo`),
          ui.row('W trakcie wypłaty', ui.code(ui.zl(s.wTrakcieGr)), e('time')),
          ui.row('Wypłacone łącznie', ui.code(ui.zl(wyplacone)), e('dolar')),
          ui.row('Możliwość wypłaty', moze ? ui.code('Tak') : `${ui.code('Nie')} *(${czemu})*`, e(moze ? 'ok' : 'no')),
        ].join('\n'),
        thumbnail: i.user.displayAvatarURL({ size: 256 }),
      },
    ],
    ephemeral: true,
    footer: `Moje Statystyki • ${ui.ts(Date.now() / 1000, 't')}`,
  });
}

async function wyplata(i) {
  const r = await Realizator.findOne({ guildId: i.guildId, userId: i.user.id }).lean();
  if (!r?.method || !r?.data) return ui.notice('Najpierw **ustaw dane** do wypłaty w menu - __Dane Do Wypłaty__!', 'err');
  const s = await saldo(i.guildId, i.user.id);
  if (s.doWyplatyGr < PT.minPayout * 100) return ui.notice(`Wypłata od ${ui.code(ui.kwota(PT.minPayout))} - masz ${ui.code(ui.zl(s.doWyplatyGr))}. **Wstawiaj** dalej!`, 'err');
  const p = await Payout.create({ guildId: i.guildId, userId: i.user.id, amountGr: s.doWyplatyGr, method: r.method, data: r.data, partnerships: s.wolne.map((x) => x._id) });
  const msg = await log(i.guild, 'finanse', 'Prośba O Wypłatę', [ui.row('Realizator', `<@${i.user.id}>`), ui.row('Kwota', ui.code(ui.zl(p.amountGr))), ui.row('Metoda', ui.code(r.method)), ui.row('Dane', ui.code(r.data)), ui.row('Partnerstwa', ui.code(s.wolne.length))], {
    user: i.user,
    rows: [ui.buttons(ui.button(`pt:wyplac:${p._id}`, 'Wypłacono', e('ok')), ui.button(`pt:odrzuc:${p._id}`, 'Odrzuć', e('no')))],
  });
  if (msg) await Payout.updateOne({ _id: p._id }, { messageId: msg.id });
  registry.refreshSoon(i.guild, 'admin');
  return ui.notice(`**Prośba wysłana!** ${ui.code(ui.zl(p.amountGr))} na ${ui.code(r.method)} - __administracja__ da znać na PV.`, 'ok', 'Wypłata');
}

module.exports = { name: 'partnerstwa', prefix: 'pt', handle, stawka, saldo };
