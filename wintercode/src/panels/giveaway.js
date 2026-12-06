// ❄️ WinterCode︲KONKURSY – ekipa tworzy konkurs na kanale „dodaj konkurs” (nagroda, czas, zwycięzcy, kto może),
// karta leci na #konkursy z przyciskiem Dołącz, a bot sam losuje zwycięzców o czasie – też po restarcie,
// bo liczy od zapisanej daty końca. Zakończ Teraz, Losuj Ponownie i Usuń są w panelu ekipy.
const crypto = require('crypto');
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, StringSelectMenuBuilder } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.giveaways;
const C = () => config.giveaways || {};
const D = () => db.load('giveaways');
const zapisz = () => db.save('giveaways');

// tylko własna emotka (<:wc_x:id>) – zwykłego emoji nie wstawiamy wcale
const ce = (k) => {
  const v = ui.e(k);
  return /^<a?:\w+:\d+>$/.test(v) ? v : null;
};
const linia = (k, tekst) => (ce(k) ? ui.quote(ce(k), tekst) : `> ${tekst}`);
const szara = (k, tekst) => (ce(k) ? `> -# ${ce(k)}${ui.sep()}${tekst}` : `> -# ${tekst}`);
const wiersz = (etykieta, wartosc, k = ui.ikonaWiersza(etykieta)) => `> ${ce(k) ? `${ce(k)}${ui.sep()}` : ''}**${etykieta}:** ${wartosc}`;
const ph = (tekst) => `»${ui.sep()}${tekst}`;
const nagrodaTxt = (g) => `**${ui.clean(g.nagroda)}**`;
const aktywne = () => D().list.filter((g) => !g.ended);
const cykle = () => (D().cykle || []).filter((c) => c.active !== false);
const kto = (lista) => lista.map((id) => `<@${id}>`).join(lista.length === 2 ? ' i ' : ', ');

// ───────────── karta konkursu (#konkursy) ─────────────
function wierszeZwyciezcow(g) {
  const w = g.winnersIds || [];
  if (w.length === 1) return [wiersz('Zwycięzca', `<@${w[0]}>`, 'crown')];
  return w.map((id, i) => wiersz(`Zwycięzca #${i + 1}`, `<@${id}>`, i === 0 ? 'crown' : 'medal'));
}
function buildKarta(g) {
  const koniec = Boolean(g.ended);
  const pusty = koniec && !(g.winnersIds || []).length;
  const zdanie = !koniec ? ui.fill(T().p1, { nagroda: nagrodaTxt(g) }) : pusty ? T().endedEmpty : T().endedP1;
  const wiersze = [
    wiersz('Nagroda', ui.code(g.nagroda), 'gift'),
    ...(koniec ? wierszeZwyciezcow(g) : [wiersz('Zwycięzcy', ui.code(g.winners), 'crown')]),
    wiersz('Uczestnicy', ui.code(g.users.length), 'users'),
    koniec ? null : wiersz('Kto Może', ui.code(T().req[g.req] || T().req.all), 'shield'),
    wiersz(koniec ? 'Zakończony' : 'Koniec', ui.ts(koniec ? g.endedAt : g.endAt, 'R'), 'time'),
    wiersz('Organizator', `<@${g.by}>`, 'user'),
  ].filter(Boolean);
  return ui.panel({
    title: T().title,
    blocks: [[linia('party', zdanie), g.opis && !koniec ? linia('info', ui.clean(g.opis)) : null, '', ...wiersze].filter((x) => x !== null).join('\n')],
    rows: [ui.buttons(ui.button(`ko:join:${g.id}`, koniec ? T().closed : T().join, ce('party'), 'gray', koniec))],
    banner: 'konkurs',
    footer: T().title,
  });
}

// karta na kanale: edytuj, a jak zniknęła – wyślij od nowa
async function wyslijKarte(client, g) {
  const id = ids.channelId('giveaways');
  const ch = id && (await client.channels.fetch(id).catch(() => null));
  if (!ch) return null;
  const p = buildKarta(g);
  const stara = g.messageId && g.channelId === ch.id && (await ch.messages.fetch(g.messageId).catch(() => null));
  if (stara) return stara.edit({ ...p, attachments: [] }).catch((e) => console.error('⚠️ Konkurs (karta):', e.message));
  const msg = await ch.send(p).catch((e) => console.error('⚠️ Konkurs (karta):', e.message));
  if (msg) {
    Object.assign(g, { messageId: msg.id, channelId: ch.id });
    zapisz();
  }
  return msg;
}
// licznik uczestników – z małym opóźnieniem, żeby 50 kliknięć naraz nie robiło 50 edycji
const timeryKart = {};
function odswiezKarte(client, g) {
  const opozn = C().refreshDelay ?? 2;
  if (!opozn) return wyslijKarte(client, g);
  clearTimeout(timeryKart[g.id]);
  timeryKart[g.id] = setTimeout(() => wyslijKarte(client, g).catch(() => {}), opozn * 1000);
  timeryKart[g.id].unref?.();
  return null;
}
// po starcie: aktywne karty dostają aktualny wygląd
async function odswiezKarty(client) {
  for (const g of aktywne()) await wyslijKarte(client, g).catch(() => {});
}

// ───────────── panel ekipy (kanał „dodaj konkurs”) ─────────────
function buildAdminPanel() {
  const akt = aktywne();
  return ui.panel({
    title: T().adminTitle,
    blocks: [
      [
        linia('party', ui.fill(T().adminP1, { kanal: ids.channelMention('giveaways') })),
        '',
        wiersz('Aktywne Konkursy', ui.code(akt.length), 'party'),
        wiersz('Uczestnicy', ui.code(akt.reduce((s, g) => s + g.users.length, 0)), 'users'),
        wiersz('Zakończone', ui.code(D().list.length - akt.length), 'list'),
        wiersz('Cykliczne', ui.code(cykle().length), 'refresh'),
        '',
        szara('arrow', T().adminCta),
      ].join('\n'),
    ],
    rows: [
      ui.select('ko:menu', ph(T().placeholder), [
        { label: T().opt.add, value: 'add', emoji: ce('plus') },
        { label: T().opt.cyc, value: 'cyc', emoji: ce('calendar') },
        { label: T().opt.end, value: 'end', emoji: ce('time') },
        { label: T().opt.reroll, value: 'reroll', emoji: ce('refresh') },
        { label: T().opt.del, value: 'del', emoji: ce('minus') },
        { label: T().opt.cycStop, value: 'cycstop', emoji: ce('lock') },
      ]),
    ],
    footer: T().adminTitle,
  });
}
registry.register('giveawayAdmin', () => buildAdminPanel());

// ───────────── okienka ─────────────
const wybor = (akcja, lista, zdanie, ikona) => ({
  ...ui.maly(linia(ikona, zdanie), {
    rows: [ui.select(`ko:pick:${akcja}`, ph(T().pickPlaceholder), [...lista].reverse().slice(0, 25).map((g) => ({ label: `${g.nagroda} (${g.id})`, value: g.id })))],
  }),
  flags: ui.EPH,
});
function okienko(cykliczny = false) {
  const tekst = (id, label, { styl = TextInputStyle.Short, wymagane = true, max = 100, placeholder, wartosc } = {}) => {
    const i = new TextInputBuilder().setCustomId(id).setStyle(styl).setRequired(wymagane).setMaxLength(max);
    if (placeholder) i.setPlaceholder(placeholder);
    if (wartosc) i.setValue(String(wartosc));
    return new LabelBuilder().setLabel(label).setTextInputComponent(i);
  };
  const opcje = Object.entries(T().req).map(([value, label], i) => {
    const o = { label: `${ui.sep().trim()}${label}`, value };
    const em = ui.parseEmoji(ce(value === 'client' ? 'cart' : 'users'));
    if (em) o.emoji = em;
    if (i === 0) o.default = true;
    return o;
  });
  const kto = new LabelBuilder().setLabel('Kto może dołączyć?').setStringSelectMenuComponent(new StringSelectMenuBuilder().setCustomId('kto').addOptions(opcje));
  if (cykliczny) {
    return new ModalBuilder()
      .setCustomId('ko:cycsave')
      .setTitle(T().cycModal)
      .addLabelComponents(
        tekst('nagroda', 'Nagroda', { max: 80, placeholder: 'np. Rabat 20% na bota' }),
        tekst('co', 'Co ile nowy konkurs?', { max: 20, placeholder: 'np. 7d (co tydzień) albo 14d' }),
        tekst('czas', 'Ile trwa jeden konkurs?', { max: 20, placeholder: 'np. 2d albo 24h' }),
        tekst('zwyciezcy', 'Ilu zwycięzców?', { max: 2, wartosc: '1' }),
        kto,
      );
  }
  return new ModalBuilder()
    .setCustomId('ko:save')
    .setTitle(T().modalTitle)
    .addLabelComponents(
      tekst('nagroda', 'Nagroda', { max: 80, placeholder: 'np. Bot Shop za darmo' }),
      tekst('czas', 'Ile trwa?', { max: 20, placeholder: 'np. 1d, 12h, 30m albo 2d 12h' }),
      tekst('zwyciezcy', 'Ilu zwycięzców?', { max: 2, wartosc: '1' }),
      kto,
      tekst('opis', 'Dopisek (opcjonalnie)', { styl: TextInputStyle.Paragraph, wymagane: false, max: 200, placeholder: 'np. Wyniki ogłosimy na tym kanale' }),
    );
}

// ───────────── losowanie ─────────────
async function losuj(client, g, wyklucz = []) {
  const guild = client.guilds.cache.get(g.guildId) || client.guilds.cache.first();
  if (guild) await guild.members.fetch().catch(() => null); // jedna paczka zamiast 300 zapytań
  const klient = ids.roleId('client');
  const pula = [];
  for (const uid of g.users) {
    if (wyklucz.includes(uid)) continue;
    const m = guild?.members?.cache?.get(uid);
    if (!m) continue; // wyszedł z serwera – nie wygrywa
    if (g.req === 'client' && klient && !m.roles?.cache?.has(klient)) continue;
    pula.push(uid);
  }
  for (let i = pula.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [pula[i], pula[j]] = [pula[j], pula[i]];
  }
  return pula.slice(0, g.winners);
}
// wiadomość ze zwycięzcami na #konkursy (ping zwycięzców) + PV dla każdego
async function ogloszWyniki(client, g, nowi, { ponownie = false } = {}) {
  const ch = g.channelId && (await client.channels.fetch(g.channelId).catch(() => null));
  const url = ids.channelUrl(g.guildId, 'tickets');
  const guzik = url ? [ui.buttons(ui.linkButton(url, T().claim, ce('ticket')))] : [];
  if (ch) {
    const tekst = nowi.length ? ui.fill(ponownie ? T().reroll : T().winners, { kto: kto(nowi) }) : ui.fill(T().noOne, { nagroda: nagrodaTxt(g) });
    await ch.send(ui.maly(linia('party', tekst), { rows: nowi.length ? guzik : [], footer: T().title, mentions: { users: nowi } })).catch((e) => console.error('⚠️ Konkurs (wyniki):', e.message));
  }
  if (C().dmWinners === false) return;
  for (const id of nowi) {
    const u = await client.users.fetch(id).catch(() => null);
    await u?.send(ui.maly(linia('gift', ui.fill(T().dm, { nagroda: nagrodaTxt(g), marka: ui.marka() })), { rows: guzik, footer: T().title })).catch(() => {});
  }
}
async function zakoncz(client, g, { przez = null } = {}) {
  if (g.ended) return;
  g.ended = true;
  g.endedAt = ui.now();
  zapisz();
  g.winnersIds = await losuj(client, g).catch(() => []);
  zapisz();
  await wyslijKarte(client, g);
  await ogloszWyniki(client, g, g.winnersIds);
  await registry.refresh(client, 'giveawayAdmin');
  const guild = client.guilds.cache.get(g.guildId);
  return log(guild, 'Konkurs Zakończony', [
    ui.row(ui.e('gift'), 'Nagroda', ui.code(g.nagroda)),
    ui.row(ui.e('users'), 'Uczestnicy', ui.code(g.users.length)),
    ...(g.winnersIds.length ? g.winnersIds.map((id, i) => ui.row(ui.e(i ? 'medal' : 'crown'), g.winnersIds.length > 1 ? `Zwycięzca #${i + 1}` : 'Zwycięzca', `<@${id}>`)) : [ui.row(ui.e('crown'), 'Zwycięzca', ui.code('brak'))]),
    ui.row(ui.e('support'), 'Zakończył', przez ? `<@${przez}>` : ui.code('bot (czas minął)')),
  ]).catch(() => {});
}

// ───────────── nowy konkurs (z okienka albo z cyklu) ─────────────
async function nowyKonkurs(client, { guildId, nagroda, opis = null, sek, ile, req = 'all', by, cykl = null }) {
  const d = D();
  d.counter = (d.counter || 0) + 1;
  const g = { id: `K${d.counter}`, guildId, nagroda, opis: opis || null, winners: ile, req, by, startAt: ui.now(), endAt: ui.now() + sek, users: [], ended: false, winnersIds: [], channelId: null, messageId: null, cykl };
  d.list = [...d.list, g].slice(-100);
  zapisz();
  const msg = await wyslijKarte(client, g);
  if (!msg) {
    d.list = d.list.filter((x) => x.id !== g.id);
    zapisz();
    return null;
  }
  // ping – znika po chwili, powiadomienie zostaje
  const cel = C().ping === 'everyone' ? '@everyone' : C().ping && ids.roleId(C().ping) ? `<@&${ids.roleId(C().ping)}>` : null;
  if (cel) {
    const kanal = await client.channels.fetch(ids.channelId('giveaways')).catch(() => null);
    const ping = await kanal?.send({ content: cel, allowedMentions: cel === '@everyone' ? { parse: ['everyone'] } : { roles: [ids.roleId(C().ping)] } }).catch(() => null);
    if (ping && C().pingDelete) setTimeout(() => ping.delete().catch(() => {}), C().pingDelete * 1000).unref?.();
  }
  zaplanuj(client);
  await registry.refresh(client, 'giveawayAdmin');
  log(client.guilds.cache.get(guildId), cykl ? 'Nowy Konkurs (Cykliczny)' : 'Nowy Konkurs', [
    ui.row(ui.e('gift'), 'Nagroda', ui.code(nagroda)),
    ui.row(ui.e('crown'), 'Zwycięzcy', ui.code(ile)),
    ui.row(ui.e('shield'), 'Kto Może', ui.code(T().req[req] || T().req.all)),
    ui.row(ui.e('time'), 'Koniec', ui.ts(g.endAt, 'f')),
    ui.row(ui.e('support'), 'Organizator', `<@${by}>`),
  ]).catch(() => {});
  return g;
}

// cykle: o czasie startuje kolejny konkurs (po restarcie nadrabia jeden, nie wszystkie zaległe)
async function startujCykle(client) {
  const d = D();
  for (const c of cykle().filter((x) => x.next <= ui.now())) {
    while (c.next <= ui.now()) c.next += c.coIle;
    zapisz();
    const trwa = d.list.some((g) => g.cykl === c.id && !g.ended);
    if (trwa) continue; // poprzedni jeszcze leci – nie dublujemy
    await nowyKonkurs(client, { guildId: c.guildId, nagroda: c.nagroda, sek: c.czas, ile: c.winners, req: c.req, by: c.by, cykl: c.id }).catch((e) => console.error('⚠️ Konkurs cykliczny:', e.message));
  }
}

// ───────────── koniec o czasie (też po restarcie) ─────────────
let klient = null;
let timer = null;
function zaplanuj(client) {
  if (client) klient = client;
  clearTimeout(timer);
  const najblizszy = [...aktywne().map((g) => g.endAt), ...cykle().map((c) => c.next)].sort((a, b) => a - b)[0];
  if (!klient || najblizszy === undefined) return;
  const ms = Math.min(Math.max(0, (najblizszy - ui.now()) * 1000 + 500), 2 ** 31 - 1);
  timer = setTimeout(() => tick(klient).catch((e) => console.error('⚠️ Konkursy:', e.message)), ms);
  timer.unref?.();
}
async function tick(client) {
  klient = client;
  for (const g of aktywne().filter((x) => x.endAt <= ui.now())) await zakoncz(client, g).catch((e) => console.error('⚠️ Konkurs:', e.message));
  await startujCykle(client);
  zaplanuj(client);
}

// ───────────── obsługa ko:* ─────────────
async function handle(interaction) {
  const [, akcja, arg] = interaction.customId.split(':');
  const d = D();

  // publiczny przycisk „Dołącz” – drugi klik wypisuje
  if (akcja === 'join') {
    const g = d.list.find((x) => x.id === arg);
    if (!g || g.ended) return interaction.reply(ui.notice(T().over, 'info'));
    const uid = interaction.user.id;
    if (g.users.includes(uid)) {
      g.users = g.users.filter((x) => x !== uid);
      zapisz();
      odswiezKarte(interaction.client, g);
      return interaction.reply(ui.notice(T().left, 'info'));
    }
    const rola = ids.roleId('client');
    if (g.req === 'client' && rola && !interaction.member?.roles?.cache?.has(rola)) return interaction.reply(ui.notice(T().noReq, 'err'));
    g.users.push(uid);
    zapisz();
    await interaction.reply(ui.notice(T().joined, 'ok'));
    return odswiezKarte(interaction.client, g);
  }

  if (!ids.isStaff(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));

  if (akcja === 'menu') {
    const v = interaction.values[0];
    const zakonczone = d.list.filter((g) => g.ended && g.users.length);
    if (v === 'add') await interaction.showModal(okienko());
    else if (v === 'cyc') await interaction.showModal(okienko(true));
    else if (v === 'cycstop') {
      const lista = cykle();
      await interaction.reply(
        lista.length
          ? { ...ui.maly(linia('lock', T().pickCyc), { rows: [ui.select('ko:pick:cycstop', ph(T().pickPlaceholder), lista.slice(0, 25).map((c) => ({ label: ui.tnij(`${c.nagroda} (co ${ui.dlugosc(c.coIle)})`, 100), value: c.id })))] }), flags: ui.EPH }
          : ui.notice(T().noCyc, 'info'),
      );
    }
    else if (v === 'end') await interaction.reply(aktywne().length ? wybor('end', aktywne(), T().pickEnd, 'time') : ui.notice(T().none, 'info'));
    else if (v === 'reroll') await interaction.reply(zakonczone.length ? wybor('reroll', zakonczone, T().pickReroll, 'refresh') : ui.notice(T().noneEnded, 'info'));
    else if (v === 'del') await interaction.reply(d.list.length ? wybor('del', d.list, T().pickDel, 'minus') : ui.notice(T().noneAll, 'info'));
    return registry.reset(interaction, 'giveawayAdmin'); // placeholder wraca – można wybrać to samo jeszcze raz
  }

  if (akcja === 'pick' && arg === 'cycstop') {
    const c = (d.cykle || []).find((x) => x.id === interaction.values[0]);
    if (!c) return interaction.update(ui.forEdit(ui.notice(T().noCyc, 'info')));
    d.cykle = d.cykle.filter((x) => x.id !== c.id);
    zapisz();
    zaplanuj(interaction.client);
    await interaction.update(ui.forEdit(ui.notice(ui.fill(T().cycStopped, { nagroda: nagrodaTxt(c) }), 'ok')));
    await registry.refresh(interaction.client, 'giveawayAdmin');
    return log(interaction.guild, 'Konkurs Cykliczny Zatrzymany', [ui.row(ui.e('gift'), 'Nagroda', ui.code(c.nagroda)), ui.row(ui.e('support'), 'Zatrzymał', `<@${interaction.user.id}>`)]).catch(() => {});
  }

  if (akcja === 'pick') {
    const g = d.list.find((x) => x.id === interaction.values[0]);
    if (!g) return interaction.update(ui.forEdit(ui.notice(T().noneAll, 'info')));
    if (arg === 'end') {
      if (g.ended) return interaction.update(ui.forEdit(ui.notice(T().over, 'info')));
      await interaction.deferUpdate();
      await zakoncz(interaction.client, g, { przez: interaction.user.id });
      zaplanuj(interaction.client);
      return interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().endedOk, { nagroda: nagrodaTxt(g) }), 'ok')));
    }
    if (arg === 'reroll') {
      await interaction.deferUpdate();
      let nowi = await losuj(interaction.client, g, g.winnersIds || []);
      if (!nowi.length) nowi = await losuj(interaction.client, g); // wszyscy już wygrali – losujemy z całej puli
      if (!nowi.length) return interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().rerollNone, { nagroda: nagrodaTxt(g) }), 'info')));
      g.winnersIds = nowi;
      g.rerolls = (g.rerolls || 0) + 1;
      zapisz();
      await wyslijKarte(interaction.client, g);
      await ogloszWyniki(interaction.client, g, nowi, { ponownie: true });
      await interaction.editReply(ui.forEdit(ui.notice(ui.fill(T().rerollOk, { nagroda: nagrodaTxt(g) }), 'ok')));
      return log(interaction.guild, 'Losowanie Ponowne', [
        ui.row(ui.e('gift'), 'Nagroda', ui.code(g.nagroda)),
        ...nowi.map((id, i) => ui.row(ui.e(i ? 'medal' : 'crown'), nowi.length > 1 ? `Zwycięzca #${i + 1}` : 'Zwycięzca', `<@${id}>`)),
        ui.row(ui.e('support'), 'Losował', `<@${interaction.user.id}>`),
      ]).catch(() => {});
    }
    if (arg === 'del') {
      d.list = d.list.filter((x) => x.id !== g.id);
      zapisz();
      clearTimeout(timeryKart[g.id]);
      const ch = g.channelId && (await interaction.client.channels.fetch(g.channelId).catch(() => null));
      const msg = ch && (await ch.messages.fetch(g.messageId).catch(() => null));
      if (msg) await msg.delete().catch(() => {});
      zaplanuj(interaction.client);
      await interaction.update(ui.forEdit(ui.notice(ui.fill(T().deleted, { nagroda: nagrodaTxt(g) }), 'ok')));
      await registry.refresh(interaction.client, 'giveawayAdmin');
      return log(interaction.guild, 'Konkurs Usunięty', [ui.row(ui.e('gift'), 'Nagroda', ui.code(g.nagroda)), ui.row(ui.e('support'), 'Usunął', `<@${interaction.user.id}>`)]).catch(() => {});
    }
    return null;
  }

  if (akcja === 'save' || akcja === 'cycsave') {
    const cykliczny = akcja === 'cycsave';
    const nagroda = String(interaction.fields.getTextInputValue('nagroda') || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    const opis = cykliczny ? '' : String(interaction.fields.getTextInputValue('opis') || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    const sek = ui.czasZ(interaction.fields.getTextInputValue('czas'));
    const ile = Number(String(interaction.fields.getTextInputValue('zwyciezcy') || '1').trim());
    const req = interaction.fields.getStringSelectValues('kto')?.[0] || 'all';
    const maxDni = C().maxDays || 60;
    const maxW = C().maxWinners || 20;
    if (!sek || sek < 60 || sek > maxDni * 86400) return interaction.reply(ui.notice(ui.fill(T().badTime, { max: maxDni }), 'err'));
    if (!Number.isInteger(ile) || ile < 1 || ile > maxW) return interaction.reply(ui.notice(ui.fill(T().badWinners, { max: maxW }), 'err'));
    const coIle = cykliczny ? ui.czasZ(interaction.fields.getTextInputValue('co')) : null;
    if (cykliczny && (!coIle || coIle <= sek || coIle > maxDni * 86400)) return interaction.reply(ui.notice(ui.fill(T().cycBadEvery, { max: maxDni }), 'err'));
    if (!ids.channelId('giveaways')) return interaction.reply(ui.notice(T().noChannel, 'err'));
    await interaction.deferReply({ flags: ui.EPH });
    let cykl = null;
    if (cykliczny) {
      d.cykleCounter = (d.cykleCounter || 0) + 1;
      cykl = { id: `C${d.cykleCounter}`, guildId: interaction.guildId, nagroda, coIle, czas: sek, winners: ile, req, by: interaction.user.id, next: ui.now() + coIle, active: true, createdAt: ui.now() };
      d.cykle = [...(d.cykle || []), cykl].slice(-25);
      zapisz();
    }
    const g = await nowyKonkurs(interaction.client, { guildId: interaction.guildId, nagroda, opis, sek, ile, req, by: interaction.user.id, cykl: cykl?.id || null });
    if (!g) {
      if (cykl) {
        d.cykle = d.cykle.filter((x) => x.id !== cykl.id);
        zapisz();
      }
      return interaction.editReply(ui.forEdit(ui.notice(T().noChannel, 'err')));
    }
    const tekst = cykliczny
      ? ui.fill(T().cycCreated, { nagroda: nagrodaTxt(g), co: ui.code(ui.dlugosc(coIle)) })
      : ui.fill(T().created, { nagroda: nagrodaTxt(g), kanal: ids.channelMention('giveaways') });
    return interaction.editReply(ui.forEdit(ui.notice(tekst, 'ok')));
  }
  return null;
}

module.exports = { buildKarta, buildAdminPanel, losuj, zakoncz, nowyKonkurs, startujCykle, tick, zaplanuj, odswiezKarty, handle };
