// ❄️ WinterCode︲TICKETY (rozbudowane, wzorzec AquaCode):
// • panel z menu kategorii → formularz (paczka z cennika + płatność) → kanał w kategorii typu („🤖︲Tickety Boty”)
// • przypięte podsumowanie (klient + ile już u nas wydał, zamówienie, status) + przyciski JEDEN POD DRUGIM:
//   Zamknij Ticketa • Ustawienia Ticketa • Przejmij ↔ Odprzejmij Ticketa
// • od razu po otwarciu: wiadomość „Developer” z przyciskiem Powiadom Developera (ping osoby, która przejęła, albo roli)
// • przejęcie → kanał leci do kategorii „🔒︲Nick” i zmienia nazwę na „🔒︲nick-klient”; odprzejęcie → wraca na miejsce
// • Ustawienia → Oznacz jako zrealizowane → kanał „✅︲zrealizowane-klient” + prośba o LC na kanale i PV →
//   po legit checku ticket zamyka się sam → transkrypt (kanał + PV) → ocena obsługi
// • system wezwań: Wezwij klienta (kanał + PV z terminem) → „Już jestem!” / odpowiedź klienta → info dla ekipy;
//   brak odpowiedzi do terminu = ticket zamyka się sam
// • zamówienia: panel „Dopisz Funkcje” – klient dopisuje to, o czym zapomniał w formularzu (lista w panelu + info dla Developera)
// • ticket rekrutacji (ukryta kategoria) – otwiera go moduł rekrutacji, wygląd podsumowania daje recruitment.js
// • przypomnienie (kanał + PV) i auto-zamknięcie martwego ticketu. Wszystko liczone z zapisanych dat – przetrwa restart.
const {
  ModalBuilder,
  LabelBuilder,
  TextInputBuilder,
  TextInputStyle,
  StringSelectMenuBuilder,
  ChannelType,
  PermissionFlagsBits,
  UserSelectMenuBuilder,
  ActionRowBuilder,
  ContainerBuilder,
  AttachmentBuilder,
  FileBuilder,
  MessageFlags,
} = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const { ticketChannelName, cleanNick, slowa, brandName } = require('../style/symbols.js');
const registry = require('./registry.js');
const pricing = require('./pricing.js');
const paydata = require('./paydata.js');
const { renderTranscript, fetchAllMessages } = require('../transcript.js');
const { log } = require('../logs.js');

const T = () => config.texts.tickets;
const TK = () => config.tickets;
const D = () => db.load('tickets');
const zapisz = () => db.save('tickets');
const kat = (id) => config.tickets.categories.find((c) => c.id === id);
// obsługa kategorii: tickety Grafiki mówią „Grafik / Grafika” zamiast „Developer / Developera” (config: obsluga)
const obs = (t) => kat(t?.cat)?.obsluga || ['Developer', 'Developera'];
const podmien = (s, t) => (typeof s === 'string' && kat(t?.cat)?.obsluga ? s.replace(/Developera/g, obs(t)[1]).replace(/Developer/g, obs(t)[0]) : s);
const TT = (t) => (kat(t?.cat)?.obsluga ? new Proxy(T(), { get: (o, k) => podmien(o[k], t) }) : T());
const widoczne = () => config.tickets.categories.filter((c) => !c.hidden); // w menu ticketów (bez rekrutacji)
const rekrutacja = () => require('./recruitment.js'); // późny require – rekrutacja otwiera tickety
const losoweId = () => Array.from({ length: 8 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const rolaObslugi = (c) => [...new Set((c?.roles?.length ? c.roles : ['staff']).map(ids.roleId).filter(Boolean))];
// kto WIDZI ticket: obsługa kategorii + Zarząd (pingujemy tylko obsługę)
const widzaTicket = (c) => [...new Set([...rolaObslugi(c), ids.roleId('admin')].filter(Boolean))];
// kto OBSŁUGUJE ticket: administrator albo rangi, które go widzą (np. ticket Grafiki – Grafik i Zarząd, bez Developera)
const obslugaTicketu = (member, c) => Boolean(member) && (ids.isAdmin(member) || widzaTicket(c).some((r) => member.roles?.cache?.has(r)));
const kluczKategorii = (c) => `t_${slowa(c.kategoria || 'Tickety').toLowerCase().replace(/-/g, '_')}`;
// pytanie z formularza jako etykieta: „Kolor i styl (opcjonalnie)” → „Kolor i styl”
const bezOpcj = (l) => String(l).replace(/\s*\([^)]*\)\s*$/, '').replace(/\?$/, '');
const platnosc = (id) => config.payments.find((p) => p.id === id) || null;
const kwotaZ = (s) => {
  const n = Number(String(s || '').replace(',', '.').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
};
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
// odpowiedź po update()/deferReply() → followUp, inaczej zwykły reply
const odp = (interaction, p) => (interaction.replied || interaction.deferred ? interaction.followUp(p) : interaction.reply(p));

// ile klient już u nas wydał (zrealizowane zamówienia)
function wydal(userId) {
  const lista = (db.load('orders').list || []).filter((o) => o.userId === userId);
  return { suma: lista.reduce((s, o) => s + (o.kwota || 0), 0), ile: lista.length };
}
const statusTxt = (t) => (t.done ? 'Zrealizowane' : t.order?.paid ? 'Opłacone - w realizacji' : t.order?.cena ? 'Czeka na płatność' : 'Czeka na wycenę');
const statusOgolny = (t) => (kat(t.cat)?.order ? statusTxt(t) : t.claimedBy ? 'W trakcie' : `Czeka na ${obs(t)[1]}`);

// ───────────── panel ticketów ─────────────
function buildTicketPanel() {
  return ui.panel({
    title: T().title,
    blocks: [`${ui.quote(ui.e('ticket'), T().p1)}\n\n${ui.cta(T().cta)}`],
    rows: [ui.select('tk:open', null, widoczne().map((c) => ({ label: c.label, value: c.id, emoji: ui.e(c.emoji), description: c.description })))],
    banner: 'tickety',
    footer: T().footer,
  });
}
registry.register('tickets', () => buildTicketPanel());

// ───────────── podsumowanie w tickecie (przypięte) ─────────────
function buildSummary(t) {
  const c = kat(t.cat) || { label: t.cat, questions: [], intro: '' };
  if (c.recruit) return rekrutacja().buildTicket(t);
  const w = wydal(t.ownerId);
  const klient = [
    ui.sekcja(ui.e('user'), 'Informacje O Kliencie:'),
    ui.listRow('Ping', `<@${t.ownerId}>`),
    ui.listRow('TAG', ui.code(t.ownerTag)),
    ui.listRow('ID Użytkownika', ui.code(t.ownerId)),
    ui.listRow('Wydał U Nas', ui.code(ui.kwota(w.suma))),
    ui.listRow('Zamówienia', ui.code(w.ile || 'pierwsze zamówienie')),
  ].join('\n');
  const info = [ui.sekcja(ui.e('info'), c.order ? 'Informacje O Zamówieniu:' : 'Informacje O Tickecie:'), ui.listRow('ID Ticketa', ui.code(t.id)), ui.listRow('Kategoria Ticketa', ui.code(c.label))];
  const bloki = [];
  for (const q of c.questions || []) {
    if (q.type === 'produkt') {
      const p = pricing.produkt(t.order?.produkt);
      info.push(ui.listRow(bezOpcj(q.label), ui.code(p?.name || '—'), p?.emoji || 'package'));
      continue;
    }
    if (q.type === 'platnosc') {
      const m = platnosc(t.order?.platnosc);
      info.push(ui.listRow(bezOpcj(q.label), ui.code(m?.name || '—'), m?.emoji || 'card'));
      continue;
    }
    const v = t.answers?.[q.id];
    if (!v) continue;
    if (q.display === 'block') bloki.push(`${ui.quote(ui.e('pencil'), `**${bezOpcj(q.label)}:**`)}\n\`\`\`\n${String(v).replace(/```/g, 'ˋˋˋ').slice(0, 900)}\n\`\`\``);
    else info.push(ui.listRow(bezOpcj(q.label), ui.code(String(v).replace(/\n+/g, ' ').slice(0, 200)), q.emoji || 'chat'));
  }
  if (!c.order && c.product) info.push(ui.listRow('Paczka', ui.code(pricing.produkt(c.product)?.name || c.product)));
  if (c.order) info.push(ui.listRow('Do Zapłaty', ui.code(t.order?.cena ? ui.kwota(t.order.cena) : config.texts.pricing.customPrice)));
  if (c.order && t.order?.promo) info.push(ui.listRow('Promocja', ui.code(`-${t.order.promo.proc}%`)));
  if (c.order && t.order?.kod) info.push(ui.listRow('Kod Rabatowy', ui.code(`${t.order.kod.kod} (${kody().rabatTxt(t.order.kod)})`), 'ticket'));
  if (t.extras?.length) info.push(ui.listRow('Dopisane Funkcje', ui.code(t.extras.length), 'plus'));
  info.push(ui.listRow('Status', ui.code(statusOgolny(t))));
  if (t.summons) info.push(ui.listRow('Wezwania Klienta', ui.code(t.summons)));
  info.push(ui.listRow('Obsługuje', t.claimedBy ? `<@${t.claimedBy}>` : ui.code(`czeka na ${obs(t)[1]}`)));
  return ui.panel({
    title: T().summaryTitle,
    blocks: [ui.quote(ui.e('wave'), `**Siema** <@${t.ownerId}>! ${c.intro}`), { text: klient, thumbnail: t.avatar }, 'sep', [info.join('\n'), ...bloki].join('\n')],
    rows: ui.stos(
      ui.button('tk:close', 'Zamknij Ticketa', ui.e('no')),
      ui.button('tk:set', 'Ustawienia Ticketa', ui.e('settings')),
      t.claimedBy ? ui.button('tk:claim', 'Odprzejmij Ticketa', ui.e('unlock')) : ui.button('tk:claim', 'Przejmij Ticketa', ui.e('lock')),
    ),
    banner: c.banner || 'ticket',
    footer: T().summaryTitle,
  });
}

// wiadomość „Developer” – od razu po otwarciu: nagłówek, 1 zdanie, przycisk
function buildDeveloper(t) {
  const T = () => TT(t); // „Developer” albo „Grafik” – zależnie od kategorii
  const linie = [ui.quote(ui.e('bell'), T().dev)];
  if (t.devAt) linie.push(`> -# ${ui.e('time')}${ui.sep()}${ui.fill(T().devLast, { czas: ui.ts(t.devAt, 'R') })}`);
  return ui.panel({
    title: T().devTitle,
    blocks: [linie.join('\n')],
    rows: [ui.buttons(ui.button('tk:dev', T().devButton, ui.e('bell')))],
    footer: T().devTitle,
  });
}

// „Dopisz Funkcje” – od razu po otwarciu zamówienia: klient dopisuje, o czym zapomniał w formularzu
const maxDopiskow = () => TK().extrasMax || 10;
function buildDopisz(t) {
  const T = () => TT(t);
  const lista = t.extras || [];
  const zamkniete = Boolean(t.done) || lista.length >= maxDopiskow();
  const dopiski = lista.map((x, i) => `> ${ui.code(String(i + 1).padStart(2, '0'))}${ui.sep()}${ui.clean(ui.tnij(String(x.text).replace(/\s+/g, ' '), 180))} - ${ui.ts(x.at, 'R')}`);
  return ui.panel({
    title: T().extraTitle,
    blocks: [
      [
        ui.quote(ui.e('pencil'), T().extraP1),
        '',
        ...(dopiski.length ? [ui.listRow('Dopisane', ui.code(`${lista.length}/${maxDopiskow()}`), 'list'), ...dopiski] : [ui.listRow('Dopisane', ui.code(T().extraNone), 'list')]),
        '',
        ui.cta(t.done ? T().extraDone : T().extraCta),
      ].join('\n'),
    ],
    rows: [ui.buttons(ui.button('tk:extra', T().extraButton, ui.e('plus'), 'gray', zamkniete))],
    footer: T().extraTitle,
  });
}
async function odswiezDopisz(client, t) {
  const msg = await wiadomosc(client, t, 'extraMsgId');
  if (msg) await msg.edit(ui.forEdit(buildDopisz(t))).catch(() => {});
}

const kody = () => require('./codes.js'); // późny require – kody pytają tickety o zamówienia klienta
// przyciski pod płatnością: „Skopiuj Dane” + „Kod Rabatowy” (gdy są jakieś kody albo kod już wbity)
function guzikiPlatnosci(t, m, otwarta) {
  if (!otwarta) return [];
  const lista = [doSkopiowania(m) ? ui.button('tk:copy', 'Skopiuj Dane', ui.e('list')) : null, t.order && (t.order.kod || kody().saKody(t.ownerId)) ? ui.button('tk:code', config.texts.codes.button, ui.e('ticket')) : null].filter(Boolean);
  return lista.length ? [ui.buttons(...lista)] : [];
}
// wiadomość „Płatność” w tickecie – 1 zdanie pod metodę + dane z panelu „Dane Płatności” (BLIK, przelew, PayPal, PSC, LTC…)
const doSkopiowania = (m) => Boolean(m && paydata.glowna(m.id)) && m.copy !== false;
function buildPlatnosc(t, { podglad = false } = {}) {
  const T = () => TT(t);
  const m = platnosc(t.order?.platnosc);
  const kwota = t.order?.cena ? ui.kwota(t.order.cena) : null;
  const zdanie = t.done ? T().paidDone : t.order?.paid ? T().paid : kwota && m?.info ? ui.fill(m.info, { kwota: ui.code(kwota) }) : T().paymentWait;
  const otwarta = !t.done && !t.order?.paid;
  const dane = m ? paydata.doTicketu(m.id, t.id) : { wiersze: [['Dane Do Wpłaty', config.texts.paydata.fallback]], tytul: null, opis: '' };
  return ui.panel({
    title: 'Płatność',
    blocks: [
      [
        ui.quote(ui.e('card'), zdanie),
        '',
        ui.listRow('Metoda', ui.code(m?.name || '—'), m?.emoji || 'card'),
        ...dane.wiersze.map(([l, v]) => ui.listRow(l, ui.code(v))),
        ui.listRow('Kwota', ui.code(kwota || config.texts.pricing.customPrice)),
        t.order?.kod ? ui.listRow('Kod Rabatowy', ui.code(`${t.order.kod.kod} (${kody().rabatTxt(t.order.kod)})`), 'ticket') : null,
        dane.tytul ? ui.listRow('Tytuł', ui.code(dane.tytul)) : null,
        ui.listRow('Status', ui.code(statusTxt(t))),
        ...(dane.opis && otwarta ? ['', `> -# ${ui.e('info')}${ui.sep()}${dane.opis.replace(/\n+/g, ' ')}`] : []),
      ]
        .filter((x) => x !== null)
        .join('\n'),
    ],
    rows: guzikiPlatnosci(t, m, !podglad && otwarta),
    footer: 'Płatność',
  });
}
// po zmianie w „Dane Płatności” – karty płatności w otwartych ticketach z tą metodą przemalowują się same
async function odswiezPlatnosci(client, metodaId) {
  let ile = 0;
  for (const t of Object.values(D().open)) {
    if (t.order?.platnosc !== metodaId || !t.payMsgId || t.done || t.order?.paid) continue;
    const msg = await wiadomosc(client, t, 'payMsgId');
    if (msg && (await msg.edit(ui.forEdit(buildPlatnosc(t))).then(() => true).catch(() => false))) ile += 1;
  }
  return ile;
}

async function wiadomosc(client, t, klucz) {
  const ch = await client.channels.fetch(t.channelId).catch(() => null);
  return (ch && t[klucz] && (await ch.messages.fetch(t[klucz]).catch(() => null))) || null;
}
async function odswiezPodsumowanie(client, t) {
  const msg = await wiadomosc(client, t, 'messageId');
  if (msg) await msg.edit(ui.forEdit(buildSummary(t))).catch((e) => console.error('⚠️ Podsumowanie:', e.message));
  const pay = await wiadomosc(client, t, 'payMsgId');
  if (pay) await pay.edit(ui.forEdit(buildPlatnosc(t))).catch(() => {});
}

// ───────────── nazwy kanałów i kategoria osoby, która przejęła ─────────────
const CL = () => config.tickets.claim || {};
const nickKlienta = (t) => cleanNick(t.ownerTag);
function nazwaKanalu(t) {
  const c = kat(t.cat) || {};
  const z = { klient: nickKlienta(t), staff: cleanNick(t.claimedNick || 'dev') };
  if (c.recruit && t.recStatus && t.recStatus !== 'pending') return ui.fill(config.recruitment[t.recStatus === 'accepted' ? 'channelAccepted' : 'channelRejected'], z).toLowerCase().slice(0, 100);
  if (t.done && CL().done) return ui.fill(CL().done, z).toLowerCase().slice(0, 100);
  if (t.claimedBy && CL().channel) return ui.fill(CL().channel, z).toLowerCase().slice(0, 100);
  return ticketChannelName(c.channelEmoji || ui.raw(c.emoji), c.slug || c.id, z.klient);
}

const tworzenie = new Map(); // staffId → Promise (żeby dwa przejęcia naraz nie zrobiły 2 kategorii)
async function kategoriaPrzejmujacego(guild, t) {
  if (!CL().category || !t.claimedBy) return null;
  if (tworzenie.has(t.claimedBy)) return tworzenie.get(t.claimedBy);
  const zadanie = (async () => {
    const d = D();
    d.claimCats ||= {};
    const nazwa = ui.fill(CL().category, { staff: t.claimedNick || 'Developer', emoji: config.names?.emoji || '🔒', marka: brandName() }).slice(0, 100);
    const id = d.claimCats[t.claimedBy];
    let k = id && (await guild.channels.fetch(id).catch(() => null));
    if (k) {
      if (k.name !== nazwa) await k.setName(nazwa).catch(() => {}); // ktoś zmienił nick
      return k.id;
    }
    const staff = widzaTicket(kat(t.cat));
    const widok = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory];
    k = await guild.channels
      .create({
        name: nazwa,
        type: ChannelType.GuildCategory,
        permissionOverwrites: [
          { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
          ...staff.map((x) => ({ id: x, allow: widok })),
          { id: guild.client.user.id, allow: [...widok, PermissionFlagsBits.ManageChannels] },
        ],
        reason: `${config.name} – ticket przejęty`,
      })
      .catch((e) => console.error('⚠️ Kategoria przejmującego:', e.message));
    if (!k) return null;
    // stawiamy ją tuż nad kategorią Administracja (pod ticketami)
    const admin = ids.categoryId('admin') && (await guild.channels.fetch(ids.categoryId('admin')).catch(() => null));
    if (admin && k.setPosition) await k.setPosition(admin.position).catch(() => {});
    d.claimCats[t.claimedBy] = k.id;
    zapisz();
    return k.id;
  })();
  tworzenie.set(t.claimedBy, zadanie);
  try {
    return await zadanie;
  } finally {
    tworzenie.delete(t.claimedBy);
  }
}

// puste kategorie po przejęciach znikają same
async function sprzatnijKategorie(guild) {
  const d = D();
  for (const [staffId, katId] of Object.entries(d.claimCats || {})) {
    const zajete = Object.values(d.open).some((x) => x.guildId === guild.id && x.claimedBy === staffId && !x.closing);
    if (zajete) continue;
    const k = await guild.channels.fetch(katId).catch(() => null);
    const dzieci = k ? guild.channels.cache.filter((c) => c.parentId === katId).size : 0;
    if (k && dzieci) continue;
    if (k) await k.delete(`${config.name} – pusta kategoria przejęć`).catch(() => {});
    delete d.claimCats[staffId];
    zapisz();
  }
}

// nazwa + kategoria kanału → kolejka na kanał (Discord: max 2 zmiany nazwy / 10 min – nic się nie gubi, najwyżej chwilę czeka)
const kolejka = new Map();
async function zastosujKanal(client, t) {
  const guild = client.guilds.cache.get(t.guildId);
  const ch = guild && (await guild.channels.fetch(t.channelId).catch(() => null));
  if (!ch || !D().open[t.channelId]) return;
  const c = kat(t.cat) || {};
  const typ = ids.categoryId(kluczKategorii(c)) || null;
  const parent = (t.claimedBy && (await kategoriaPrzejmujacego(guild, t))) || typ;
  const zmiany = {};
  const nazwa = nazwaKanalu(t);
  if (ch.name !== nazwa) zmiany.name = nazwa;
  if (parent && ch.parentId !== parent) Object.assign(zmiany, { parent, lockPermissions: false });
  if (Object.keys(zmiany).length) await ch.edit({ ...zmiany, reason: `${config.name} – ticket ${t.id}` }).catch((e) => console.error('⚠️ Kanał ticketu:', e.message));
  await sprzatnijKategorie(guild);
}
async function ustawKanal(client, t) {
  const stan = kolejka.get(t.channelId) || { biegnie: false, znowu: false };
  kolejka.set(t.channelId, stan);
  if (stan.biegnie) {
    stan.znowu = true;
    return;
  }
  stan.biegnie = true;
  try {
    do {
      stan.znowu = false;
      await zastosujKanal(client, t);
    } while (stan.znowu);
  } finally {
    stan.biegnie = false;
    kolejka.delete(t.channelId);
  }
}

// ───────────── otwieranie ─────────────
async function sprawdzLimit(interaction) {
  const d = D();
  const uid = interaction.user.id;
  for (const t of Object.values(d.open).filter((x) => x.ownerId === uid && x.guildId === interaction.guildId)) {
    const ch = await interaction.guild.channels.fetch(t.channelId).catch(() => null);
    if (!ch) {
      delete d.open[t.channelId]; // kanał ktoś usunął ręcznie
      continue;
    }
    if (Object.values(d.open).filter((x) => x.ownerId === uid && x.guildId === interaction.guildId).length >= config.tickets.limit) return ui.fill(T().alreadyOpen, { kanal: `<#${t.channelId}>` });
  }
  zapisz();
  const ostatni = d.cooldowns[uid] || 0;
  if (ostatni + config.tickets.cooldown > ui.now()) return ui.fill(T().cooldown, { czas: ui.ts(ostatni + config.tickets.cooldown, 'R') });
  return null;
}

const opcja = (label, value, emoji, domyslna = false) => {
  const o = { label: ui.tnij(`${ui.sep().trim()}${label}`, 100), value, default: domyslna };
  const em = ui.parseEmoji(emoji);
  if (em) o.emoji = em;
  return o;
};
// menu w formularzu: paczka z cennika (boty bez Custom – ten ma swoją kategorię) i metoda płatności
const menuProduktow = (q, pre) =>
  new StringSelectMenuBuilder()
    .setCustomId(q.id)
    .setPlaceholder(`${ui.raw(q.kat === 'strony' ? 'www' : 'bot')}${ui.sep()}Wybierz paczkę`)
    .addOptions(
      pricing
        .produkty(q.kat)
        .filter((p) => q.kat === 'strony' || !p.custom)
        .slice(0, 25)
        .map((p) => opcja(`${p.name} - ${pricing.cenaTxt(p)}`, p.id, ui.e(p.emoji), p.id === pre)),
    );
const menuPlatnosci = (id, pre) =>
  new StringSelectMenuBuilder()
    .setCustomId(id)
    .setPlaceholder(`${ui.raw('card')}${ui.sep()}Wybierz, jak płacisz`)
    .addOptions(config.payments.slice(0, 25).map((m) => opcja(m.name, m.id, ui.e(m.emoji), m.id === pre)));
// pole formularza; pre = wartość wpisana z góry (np. paczka wybrana w cenniku)
function pole(q, pre) {
  const l = new LabelBuilder().setLabel(ui.tnij(q.label, 45));
  if (q.type === 'produkt') return l.setStringSelectMenuComponent(menuProduktow(q, pre));
  if (q.type === 'platnosc') return l.setStringSelectMenuComponent(menuPlatnosci(q.id, pre));
  const input = new TextInputBuilder()
    .setCustomId(q.id)
    .setStyle(q.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
    .setRequired(q.required !== false)
    .setMaxLength(q.style === 'paragraph' ? 1000 : 200);
  if (q.placeholder) input.setPlaceholder(ui.tnij(q.placeholder, 100));
  if (pre) input.setValue(String(pre).slice(0, 200));
  return l.setTextInputComponent(input);
}
async function openTicketModal(interaction, catId, pre = {}) {
  const c = kat(catId);
  if (!c || c.hidden) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
  const blad = await sprawdzLimit(interaction);
  if (blad) return interaction.reply(ui.notice(blad, 'err'));
  const modal = new ModalBuilder().setCustomId(`tk:modal:${c.id}`).setTitle(ui.tnij(c.label, 45));
  for (const q of c.questions.slice(0, 5)) modal.addLabelComponents(pole(q, pre[q.id]));
  return interaction.showModal(modal);
}

// opcje (rekrutacja): { answers – gotowe odpowiedzi, extra – pola doklejane do ticketu, opened – tekst po otwarciu }
// zwraca ticket albo null (limit, błąd) – odpowiedź dla osoby jest już wysłana
async function createTicket(interaction, catId, opcje = {}) {
  const c = kat(catId);
  if (!c || (c.hidden && !opcje.answers)) {
    await interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    return null;
  }
  const guild = interaction.guild;
  const user = interaction.user;
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const stop = async (tekst) => {
    await interaction.editReply(ui.forEdit(ui.notice(tekst, 'err')));
    return null;
  };
  const blad = await sprawdzLimit(interaction);
  if (blad) return stop(blad);
  const answers = { ...(opcje.answers || {}) };
  const order = c.order ? { produkt: c.product || null, cena: null, platnosc: null, paid: false } : null;
  for (const q of c.questions.slice(0, 5)) {
    if (q.type === 'produkt') order.produkt = interaction.fields.getStringSelectValues(q.id)?.[0] || order.produkt;
    else if (q.type === 'platnosc') order.platnosc = interaction.fields.getStringSelectValues(q.id)?.[0] || null;
    else {
      const v = (interaction.fields.getTextInputValue(q.id) || '').trim();
      if (v) answers[q.id] = v;
    }
  }
  if (order) {
    const pp = pricing.produkt(order.produkt);
    order.cena = pp?.price ?? null; // wycena = null → Developer ustawi cenę
    order.promo = pp?.promo ? { id: pp.promo.id, nazwa: pp.promo.nazwa, proc: pp.promo.proc } : null; // cena z promki zostaje do końca ticketu
    order.cenaBaza = order.cena; // cena przed kodem rabatowym
  }
  const staff = rolaObslugi(c);
  const widok = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks];
  const t = {
    id: losoweId(),
    guildId: guild.id,
    ownerId: user.id,
    ownerTag: user.username,
    avatar: user.displayAvatarURL({ extension: 'png', size: 256 }),
    cat: c.id,
    answers,
    order,
    createdAt: ui.now(),
    claimedBy: null,
    lastClient: ui.now(),
    lastStaff: null,
    summons: 0,
    ...(opcje.extra || {}),
  };
  let ch;
  try {
    ch = await guild.channels.create({
      name: nazwaKanalu(t),
      type: ChannelType.GuildText,
      parent: ids.categoryId(kluczKategorii(c)) || undefined,
      topic: `${c.label} • ${user.username} • ${t.id}`,
      permissionOverwrites: [
        { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
        { id: user.id, allow: widok },
        ...widzaTicket(c).map((x) => ({ id: x, allow: [...widok, PermissionFlagsBits.ManageMessages] })),
        { id: interaction.client.user.id, allow: [...widok, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages] },
      ],
    });
  } catch (e) {
    console.error('⚠️ Tworzenie ticketu:', e.message);
    return stop(config.texts.errors.generic);
  }
  const d = D();
  d.counter += 1;
  Object.assign(t, { num: d.counter, channelId: ch.id });
  d.open[ch.id] = t;
  d.cooldowns[user.id] = ui.now();
  zapisz();
  const msg = await ch.send(buildSummary(t));
  t.messageId = msg.id;
  zapisz();
  await msg.pin().catch(() => {});
  if (order) {
    const pay = await ch.send(buildPlatnosc(t)).catch(() => null);
    if (pay) t.payMsgId = pay.id;
  }
  // „Dopisz Funkcje” – zapomniane rzeczy z formularza
  if (c.extras) {
    const dop = await ch.send(buildDopisz(t)).catch(() => null);
    if (dop) t.extraMsgId = dop.id;
  }
  // „Developer” – klient od razu może zawołać ekipę (w rekrutacji nie)
  if (!c.recruit) {
    const dev = await ch.send(buildDeveloper(t)).catch(() => null);
    if (dev) t.devMsgId = dev.id;
  }
  zapisz();
  // ping klienta i ekipy – znika po chwili
  const ping = await ch.send({ content: [`<@${user.id}>`, ...staff.map((x) => `<@&${x}>`)].join(' '), allowedMentions: { users: [user.id], roles: staff } }).catch(() => null);
  if (ping) setTimeout(() => ping.delete().catch(() => {}), (config.tickets.pingDelete ?? 3) * 1000);
  await interaction.editReply(ui.forEdit(ui.notice(ui.fill(opcje.opened || T().opened, { kanal: `<#${ch.id}>` }), 'ok')));
  const p = order && pricing.produkt(order.produkt);
  await log(guild, 'Nowy Ticket', [
    ui.row(ui.e('list'), 'ID Ticketa', ui.code(t.id)),
    ui.row(ui.e('user'), 'Klient', `<@${user.id}> ${ui.code(user.username)}`),
    ui.row(ui.e(c.emoji), 'Kategoria', ui.code(c.label)),
    p ? ui.row(ui.e(p.emoji), 'Paczka', ui.code(p.name)) : null,
    p ? ui.row(ui.e('price'), 'Cena', ui.code(pricing.cenaTxt(p))) : null,
    ui.row(ui.e('ticket'), 'Kanał', `<#${ch.id}>`),
  ].filter(Boolean));
  return t;
}

// ───────────── zamykanie + transkrypt (jak w AquaCode) ─────────────
function buildTranskrypt(t, ileWiad, { naPv = false } = {}) {
  const c = kat(t.cat);
  const p = t.order && pricing.produkt(t.order.produkt);
  const klient = [
    ui.sekcja(ui.e('user'), 'Informacje O Kliencie:'),
    ui.listRow('Ping', `<@${t.ownerId}>`),
    ui.listRow('TAG', ui.code(t.ownerTag)),
    ui.listRow('ID Użytkownika', ui.code(t.ownerId)),
  ].join('\n');
  const info = [
    ui.sekcja(ui.e('transcript'), 'Informacje O Tickecie:'),
    ui.listRow('ID Ticketa', ui.code(t.id)),
    ui.listRow('Kategoria Ticketa', ui.code(c?.label || t.cat)),
    p ? ui.listRow('Paczka', ui.code(p.name), p.emoji) : null,
    t.done ? ui.listRow('Zrealizowane', ui.code(ui.kwota(t.done.kwota))) : null,
    ui.listRow('Obsługiwał', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('nikt')),
    ui.listRow('Zamknął', t.closedBy ? `<@${t.closedBy}>` : ui.code('bot')),
    ui.listRow('Powód', ui.code(t.closeReason)),
    ui.listRow('Wiadomości', ui.code(ileWiad)),
    ui.listRow('Otwarty', ui.ts(t.createdAt, 'f')),
    ui.listRow('Zamknięty', ui.ts(t.closedAt, 'f')),
  ].filter(Boolean);
  return { klient, info: info.join('\n'), naPv };
}

async function closeTicket(guild, channel, t, kto, powod) {
  if (!t || t.closing) return;
  t.closing = true;
  zapisz();
  const czas = config.tickets.closeDelay;
  await channel.send(ui.info(ui.quote(ui.e('lock'), ui.fill(T().closing, { czas: ui.ts(ui.now() + czas, 'R') })))).catch(() => {});
  await sleep(czas * 1000);
  Object.assign(t, { closedAt: ui.now(), closedBy: kto, closeReason: powod || 'Brak' });
  const c = kat(t.cat);
  let html = '';
  let wiad = [];
  try {
    wiad = await fetchAllMessages(channel);
    html = renderTranscript({ guild, channel, messages: wiad, t: { ...t, num: t.id }, categoryLabel: c?.label });
  } catch (e) {
    console.error('⚠️ Transkrypt:', e.message);
  }
  const plik = `transkrypt-${t.id}.html`;
  const zalacznik = () => (html ? [new AttachmentBuilder(Buffer.from(html, 'utf8'), { name: plik })] : []);
  const plikV2 = () => (html ? [new FileBuilder().setURL(`attachment://${plik}`)] : []);
  const tr = buildTranskrypt(t, wiad.length);
  const tid = ids.channelId('transcripts');
  const tch = tid && (await guild.channels.fetch(tid).catch(() => null));
  const panelTr = ui.panel({ title: 'Transkrypt', blocks: [{ text: tr.klient, thumbnail: t.avatar }, 'sep', tr.info], footer: 'Transkrypty', extra: plikV2() });
  if (tch) await tch.send({ ...panelTr, files: zalacznik() }).catch((e) => console.error('⚠️ Transkrypt na kanał:', e.message));
  await log(guild, 'Ticket Zamknięty', [
    ui.row(ui.e('list'), 'ID Ticketa', ui.code(t.id)),
    ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}> ${ui.code(t.ownerTag)}`),
    ui.row(ui.e('support'), 'Obsługiwał', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('nikt')),
    ui.row(ui.e('rules'), 'Powód', ui.code(t.closeReason)),
  ], tch ? {} : { files: zalacznik(), extra: plikV2() });
  const owner = await guild.client.users.fetch(t.ownerId).catch(() => null);
  if (owner) await owner.send({ ...buildZamknietyDm(t, false, html ? plik : null), files: zalacznik() }).catch(() => {});
  if (!t.order?.paid && !t.done) kody().zwolnij(t.id); // nieopłacony ticket oddaje kod rabatowy
  const d = D();
  delete d.open[channel.id];
  d.history = [...(d.history || []), { ...t, closing: undefined }].slice(-300);
  zapisz();
  if (c?.recruit) await rekrutacja().poZamknieciu(guild.client, t).catch((e) => console.error('⚠️ Rekrutacja (zamknięcie):', e.message));
  await channel.delete(`${t.id} – ${t.closeReason}`).catch(() => {});
  await sprzatnijKategorie(guild);
}

// PV po zamknięciu: podsumowanie + transkrypt + ocena obsługi (menu z gwiazdkami)
const OCENY = [
  [5, 'Sztos, polecam'],
  [4, 'Dobrze'],
  [3, 'Może być'],
  [2, 'Słabo'],
  [1, 'Źle'],
];
function buildZamknietyDm(t, ocena = false, plik = null) {
  const c = kat(t.cat);
  const bezOceny = Boolean(c?.recruit); // rekrutacji się nie ocenia
  return ui.panel({
    title: 'Ticket Zamknięty',
    blocks: [
      [
        ui.quote(ui.e('wave'), ui.fill(T().closedDm, { serwer: ui.marka() })),
        '',
        ui.sekcja(ui.e('info'), 'Informacje O Tickecie:'),
        ui.listRow('ID Ticketa', ui.code(t.id)),
        ui.listRow('Kategoria Ticketa', ui.code(c?.label || t.cat)),
        ui.listRow('Obsługiwał', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('nikt')),
        ui.listRow('Powód', ui.code(t.closeReason)),
        '',
        bezOceny ? null : ocena ? ui.quote(ui.e('star'), ui.fill(T().rated, { ocena: ui.code(ui.stars(ocena)) })) : ui.cta(T().rateAsk),
      ]
        .filter((x) => x !== null)
        .join('\n'),
    ],
    extra: plik ? [new FileBuilder().setURL(`attachment://${plik}`)] : [],
    rows: ocena || bezOceny ? [] : [ui.select(`tk:rate:${t.id}`, `${ui.raw('star')}${ui.sep()}Oceń naszą obsługę`, OCENY.map(([n, l]) => ({ label: `${n}/5 - ${l}`, value: String(n) })))],
    footer: 'Ticket Zamknięty',
  });
}

// ───────────── system wezwań ─────────────
function buildWezwanie(t) {
  const s = t.summon || {};
  const odpisal = Boolean(s.answeredAt);
  const linie = [
    ui.quote(ui.e('bell'), ui.fill(T().summon, { user: `<@${t.ownerId}>` })),
    ui.listRow('Wezwał', `<@${s.by}>`),
    '',
    odpisal ? ui.cta(ui.fill(T().summonAnswered, { czas: ui.ts(s.answeredAt, 'R') }), ui.e('ok')) : ui.cta(s.deadline ? ui.fill(T().summonCta, { czas: ui.ts(s.deadline, 'R') }) : T().summonCtaNoClose),
  ];
  return ui.panel({
    title: T().summonTitle,
    blocks: [linie.join('\n')],
    rows: [ui.buttons(ui.button('tk:here', odpisal ? 'Klient Jest' : T().summonButton, ui.e(odpisal ? 'ok' : 'wave'), 'gray', odpisal))],
    footer: T().summonTitle,
    mentions: odpisal ? { parse: [] } : { users: [t.ownerId] },
  });
}
function buildWezwanieDm(t, guildId) {
  const s = t.summon || {};
  return ui.panel({
    title: T().summonTitle,
    blocks: [
      [
        ui.quote(ui.e('bell'), ui.fill(T().summonDm, { serwer: ui.marka() })),
        ui.listRow('Wezwał Cię', `<@${s.by}>`),
        s.deadline ? ui.listRow('Odpisz Do', ui.ts(s.deadline, 'R')) : null,
      ]
        .filter((x) => x !== null)
        .join('\n'),
    ],
    rows: [ui.buttons(ui.linkButton(`https://discord.com/channels/${guildId}/${t.channelId}`, 'Przejdź do ticketa', ui.e('ticket')))],
    footer: T().summonTitle,
  });
}
async function wezwij(client, guild, t, kto) {
  const teraz = ui.now();
  t.summons = (t.summons || 0) + 1;
  t.summon = { n: t.summons, at: teraz, by: kto, deadline: TK().summonHours ? teraz + TK().summonHours * 3600 : null, answeredAt: null };
  zapisz();
  const ch = await guild.channels.fetch(t.channelId).catch(() => null);
  const msg = ch && (await ch.send(buildWezwanie(t)).catch(() => null));
  if (msg) t.summon.msgId = msg.id;
  zapisz();
  const u = await client.users.fetch(t.ownerId).catch(() => null);
  const dm = u && (await u.send(buildWezwanieDm(t, guild.id)).catch(() => null));
  await odswiezPodsumowanie(client, t);
  await log(guild, 'Wezwanie Klienta', [
    ui.row(ui.e('list'), 'ID Ticketa', ui.code(t.id)),
    ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}>`),
    ui.row(ui.e('bell'), 'Wezwanie', `${ui.code(`#${t.summon.n}`)} . <@${kto}>`),
    ui.row(ui.e('time'), 'Termin', t.summon.deadline ? ui.ts(t.summon.deadline, 'R') : ui.code('bez terminu')),
  ]);
  return { dm: Boolean(dm) };
}
// klient się odezwał (wiadomość albo „Już jestem!”) → wezwanie odhaczone, ekipa dostaje ping
async function klientJest(client, t, interaction = null) {
  if (!t.summon || t.summon.answeredAt) return false;
  t.summon.answeredAt = ui.now();
  zapisz();
  if (interaction) await interaction.update(ui.forEdit(buildWezwanie(t)));
  else {
    const m = await wiadomosc(client, { channelId: t.channelId, msgId: t.summon.msgId }, 'msgId');
    if (m) await m.edit(ui.forEdit(buildWezwanie(t))).catch(() => {});
  }
  const ch = await client.channels.fetch(t.channelId).catch(() => null);
  if (ch) await ch.send(ui.info(ui.quote(ui.e('party'), ui.fill(T().summonBack, { staff: `<@${t.summon.by}>` })), { mentions: { users: [t.summon.by] } })).catch(() => {});
  return true;
}

// ───────────── automaty: aktywność, wezwania, martwe tickety, zamknięcie po LC ─────────────
async function onMessage(message) {
  if (!message.guild || message.author?.bot) return;
  const t = D().open[message.channelId];
  if (!t) return;
  if (message.author.id === t.ownerId) {
    t.lastClient = ui.now();
    t.idleWarnAt = null; // klient odpisał – liczymy od nowa
    zapisz();
    await klientJest(message.client || message.guild.client, t).catch((e) => console.error('⚠️ Wezwanie:', e.message));
  } else if (obslugaTicketu(message.member, kat(t.cat))) {
    t.lastStaff = ui.now();
    zapisz();
  }
}
// co minutę (i po restarcie) – wszystko liczone z zapisanych dat, więc nic nie ginie
async function tick(client) {
  const teraz = ui.now();
  for (const t of Object.values(D().open)) {
    if (t.closing) continue;
    const guild = client.guilds.cache.get(t.guildId);
    const ch = guild && (await guild.channels.fetch(t.channelId).catch(() => null));
    if (!ch) continue;
    if (t.closeAt && teraz >= t.closeAt) {
      await closeTicket(guild, ch, t, null, t.closeReason || 'Legit check wystawiony');
      continue;
    }
    // wezwany klient nie odpisał do terminu
    if (t.summon && !t.summon.answeredAt && t.summon.deadline && teraz >= t.summon.deadline) {
      await closeTicket(guild, ch, t, null, `Brak odpowiedzi na wezwanie #${t.summon.n}`);
      continue;
    }
    // klient milczy po odpowiedzi ekipy → przypomnienie (kanał + PV) → samo zamknięcie
    if (TK().idleHours && t.lastStaff && t.lastStaff > (t.lastClient || 0) && !t.idleWarnAt && teraz - t.lastStaff >= TK().idleHours * 3600) {
      t.idleWarnAt = teraz;
      zapisz();
      const czas = ui.ts(teraz + TK().idleCloseHours * 3600, 'R');
      await ch.send(ui.info(ui.quote(ui.e('bell'), ui.fill(T().idle, { user: `<@${t.ownerId}>`, czas })), { mentions: { users: [t.ownerId] } })).catch(() => {});
      const u = await client.users.fetch(t.ownerId).catch(() => null);
      if (u) await u.send(ui.panel({ title: 'Przypomnienie', blocks: [ui.quote(ui.e('bell'), ui.fill(T().idleDm, { kanal: `<#${t.channelId}>`, czas }))], footer: 'Przypomnienie' })).catch(() => {});
    } else if (t.idleWarnAt && (t.lastClient || 0) < t.idleWarnAt && teraz - t.idleWarnAt >= TK().idleCloseHours * 3600) {
      await closeTicket(guild, ch, t, null, 'Brak odpowiedzi klienta');
    }
  }
}
// legit check klienta → jego zrealizowany ticket zamknie się sam (data zapisana – przetrwa restart)
async function onLegit(guild, userId) {
  const sek = config.tickets.autoCloseAfterLc;
  if (!sek) return null;
  let pierwszy = null;
  for (const t of Object.values(D().open).filter((x) => x.ownerId === userId && x.awaitingLc && x.guildId === guild.id)) {
    const ch = await guild.channels.fetch(t.channelId).catch(() => null);
    if (!ch) continue;
    t.awaitingLc = false;
    t.closeAt = ui.now() + sek;
    t.closeReason = 'Legit check wystawiony';
    zapisz();
    await ch.send(ui.info(ui.quote(ui.e('legit'), ui.fill(T().lcClose, { czas: ui.ts(t.closeAt, 'R') })))).catch(() => {});
    setTimeout(() => tick(guild.client).catch(() => {}), sek * 1000 + 50);
    pierwszy ||= t;
  }
  return pierwszy;
}
// po restarcie: tickety bez kanałów znikają z bazy, wiadomości dostają aktualny wygląd, nazwy i kategorie wracają na miejsce
async function cleanup(client) {
  const d = D();
  let ile = 0;
  for (const [id, t] of Object.entries(d.open)) {
    const ch = await client.channels.fetch(id).catch(() => null);
    if (!ch) {
      delete d.open[id];
      ile += 1;
      continue;
    }
    t.closing = false;
    await odswiezPodsumowanie(client, t);
    const dev = await wiadomosc(client, t, 'devMsgId');
    if (dev) await dev.edit(ui.forEdit(buildDeveloper(t))).catch(() => {});
    await odswiezDopisz(client, t);
    ustawKanal(client, t).catch(() => {});
  }
  zapisz();
  for (const g of client.guilds.cache.values()) await sprzatnijKategorie(g).catch(() => {});
  if (ile) console.log(`🧹 Usunięto z bazy ${ile} ticketów bez kanału`);
}
// cena przed kodem rabatowym (stare tickety jej nie mają – wtedy zwykła cena)
const cenaBazowa = (t) => (t.order?.cenaBaza !== undefined ? t.order.cenaBaza : (t.order?.cena ?? null));
// nowa cena zamówienia: kod rabatowy (jak jest) liczy się sam od ceny bazowej
function ustawCene(t, baza) {
  t.order.cenaBaza = baza ?? null;
  t.order.cena = baza === null || baza === undefined ? null : t.order.kod ? kody().rabat(t.order.kod, baza) : baza;
}
// po zmianie ceny w /cennik albo starcie / końcu promki – otwarte tickety z tą paczką (jeszcze nieopłacone) dostają nową kwotę.
// Koniec promki NIE podnosi ceny klientowi, który otworzył ticket w trakcie promki.
async function przeliczCeny(client, produktId) {
  const p = pricing.produkt(produktId);
  for (const t of Object.values(D().open)) {
    if (!t.order || t.order.produkt !== produktId || t.order.paid || t.done || t.order.cenaReczna) continue;
    const nowa = p?.price ?? null;
    const promo = p?.promo ? { id: p.promo.id, nazwa: p.promo.nazwa, proc: p.promo.proc } : null;
    const baza = cenaBazowa(t);
    if (t.order.promo && !promo && nowa !== null && baza !== null && nowa > baza) continue;
    if (nowa === baza && (t.order.promo?.id || null) === (promo?.id || null)) continue;
    ustawCene(t, nowa);
    t.order.promo = promo;
    zapisz();
    await odswiezPodsumowanie(client, t); // podsumowanie + karta płatności
  }
}

// ───────────── Ustawienia Ticketa (tylko ekipa, prywatnie) ─────────────
function opcjeUstawien(t) {
  const c = kat(t.cat);
  const zam = c?.order && !t.done;
  const rek = Boolean(c?.recruit);
  return [
    !t.done && !rek ? { label: 'Oznacz Jako Zrealizowane', value: 'done', emoji: ui.e('ok'), description: 'Nowa nazwa kanału i prośba o legit check' } : null,
    zam ? { label: 'Ustaw Cenę', value: 'price', emoji: ui.e('price'), description: 'Zmień kwotę do zapłaty' } : null,
    zam
      ? t.order?.paid
        ? { label: 'Cofnij Opłacenie', value: 'paid', emoji: ui.e('card'), description: 'Płatność jednak nie doszła' }
        : { label: 'Oznacz Jako Opłacone', value: 'paid', emoji: ui.e('card'), description: 'Klient zapłacił - startujemy z robotą' }
      : null,
    !t.done && !rek ? { label: 'Wyślij Dane Płatności', value: 'pay', emoji: ui.e('card'), description: 'Karta z danymi do wpłaty na kanał' } : null,
    { label: 'Wezwij Klienta', value: 'summon', emoji: ui.e('bell'), description: TK().summonHours ? `Ping na kanale i PV - ${TK().summonHours} h na odpowiedź` : 'Ping na kanale i PV' },
    { label: 'Dodaj Osobę', value: 'add', emoji: ui.e('plus'), description: 'Dodaj kogoś do ticketu' },
    { label: 'Usuń Osobę', value: 'remove', emoji: ui.e('minus'), description: 'Usuń kogoś z ticketu' },
    { label: 'Transkrypt', value: 'transcript', emoji: ui.e('transcript'), description: 'Zapis ticketu do pliku (tylko dla Ciebie)' },
    { label: 'Zamknij Ticket', value: 'close', emoji: ui.e('no'), description: 'Zamknij z powodem' },
  ].filter(Boolean);
}
function buildUstawienia(t) {
  return ui.panel({
    title: 'Ustawienia Ticketa',
    blocks: [
      [
        ui.quote(ui.e('settings'), ui.fill(T().settingsP1, { id: ui.code(t.id), status: ui.code(statusOgolny(t)) })),
      ].join('\n'),
    ],
    rows: [ui.select('tk:act', null, opcjeUstawien(t))],
    footer: 'Ustawienia Ticketa',
    ephemeral: true,
  });
}

// ───────────── okienka ─────────────
const tekstPole = (id, label, { styl = TextInputStyle.Short, wymagane = true, max = 100, placeholder, wartosc } = {}) => {
  const i = new TextInputBuilder().setCustomId(id).setStyle(styl).setRequired(wymagane).setMaxLength(max);
  if (placeholder) i.setPlaceholder(placeholder);
  if (wartosc !== undefined && wartosc !== null && wartosc !== '') i.setValue(String(wartosc).slice(0, max));
  return new LabelBuilder().setLabel(label).setTextInputComponent(i);
};
const okienkoZamknij = (t, z) =>
  new ModalBuilder()
    .setCustomId(`tk:closem:${z}`)
    .setTitle(`Zamknij ticket ${t.id}`)
    .addLabelComponents(tekstPole('powod', 'Powód (opcjonalnie - dostanie go klient)', { styl: TextInputStyle.Paragraph, wymagane: false, max: 300, placeholder: 'np. Bot oddany, dzięki!' }));
function wybierzOsoby(customId, pytanie, emoji) {
  const c2 = new ContainerBuilder().setAccentColor(config.color).addTextDisplayComponents(ui.text(ui.quote(emoji, pytanie)));
  c2.addActionRowComponents(new ActionRowBuilder().addComponents(new UserSelectMenuBuilder().setCustomId(customId).setPlaceholder(`${ui.raw('user')}${ui.sep()}Wybierz osoby`).setMinValues(1).setMaxValues(5)));
  return { components: [c2], flags: ui.V2 };
}

// gotowy legit check jak w AquaCode: „+rep @realizator Bot Shop [30 zł] [BLIK]”
const nazwaZamowienia = (t) => pricing.produkt(t.order?.produkt)?.name || kat(t.cat)?.label || 'Zamówienie';
function gotowyLc(t) {
  const m = platnosc(t.order?.platnosc);
  const kto = t.done.byTag ? `@${t.done.byTag}` : `<@${t.done.by}>`;
  return `+rep ${kto} ${nazwaZamowienia(t)} [${ui.kwota(t.done.kwota)}]${m ? ` [${m.name}]` : ''}`;
}
const wzorLc = (t) => `${ui.quote(ui.e('pencil'), `**${config.texts.legit.template}**`)}\n\`\`\`\n${gotowyLc(t)}\n\`\`\``;
// sam wzór zwykłą wiadomością pod kartą – na telefonie przytrzymujesz i kopiujesz
const lcDoSkopiowania = (t) => ({ content: gotowyLc(t), allowedMentions: { parse: [] } });
const czyLink = (s) => /^https?:\/\/\S+$/i.test(String(s || '').trim());

// prośba o legit checka na kanale ticketu (po „Oznacz jako zrealizowane”)
function buildLcProsba(t, guildId) {
  const url = ids.channelUrl(guildId, 'legit');
  return ui.panel({
    title: T().lcTitle,
    blocks: [
      [
        ui.quote(ui.e('heart'), ui.fill(T().doneThanks, { user: `<@${t.ownerId}>`, paczka: ui.code(nazwaZamowienia(t)) })),
        ui.quote(ui.e('legit'), ui.fill(T().doneAsk, { legit: ids.channelMention('legit') })),
        '',
        wzorLc(t),
        '',
        ui.quote(ui.e('time'), T().doneCta),
      ].join('\n'),
    ],
    rows: url ? [ui.buttons(ui.linkButton(url, T().lcButton, ui.e('legit')))] : [],
    banner: 'legit',
    footer: T().lcTitle,
    mentions: { users: [t.ownerId] },
  });
}
// „Zamówienie Zrealizowane” na PV klienta (jak AquaCode): 2 zdania → wzór → Pobierz / Przejdź do ticketa
function buildZrealizowaneDm(t, guildId) {
  const link = czyLink(t.done.link) ? t.done.link.trim() : null;
  return ui.panel({
    title: T().doneTitle,
    blocks: [
      [
        ui.quote(ui.e('ok'), ui.fill(T().doneDm, { id: ui.code(`#${t.id}`), paczka: `**${nazwaZamowienia(t)}**` })),
        ui.quote(ui.e('arrow'), ui.fill(T().doneAsk, { legit: ids.channelMention('legit') })),
        t.done.note || (t.done.link && !link) ? '' : null,
        t.done.note ? ui.quote(ui.e('chat'), `**Wiadomość Od ${obs(t)[1]}:** ${ui.code(t.done.note)}`) : null,
        t.done.link && !link ? ui.quote(ui.e('package'), `**Do Pobrania:** ${ui.code(t.done.link)}`) : null,
      ]
        .filter((x) => x !== null)
        .join('\n'),
      'sep',
      wzorLc(t),
    ],
    rows: [
      ui.buttons(
        link ? ui.linkButton(link, 'Pobierz Pliki', ui.e('package')) : null,
        ui.linkButton(`https://discord.com/channels/${guildId}/${t.channelId}`, 'Przejdź do ticketa', ui.e('lock')),
      ),
    ],
    footer: T().lcTitle,
  });
}

// ───────────── obsługa interakcji tk:* ─────────────
async function handle(interaction) {
  const [, akcja, a1] = interaction.customId.split(':');
  const guild = interaction.guild;

  if (akcja === 'open') {
    await openTicketModal(interaction, interaction.values[0]);
    return registry.reset(interaction, 'tickets');
  }
  if (akcja === 'modal') return createTicket(interaction, a1);

  // ocena z PV
  if (akcja === 'rate') {
    const d = D();
    const t = (d.history || []).find((x) => x.id === a1);
    if (!t) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    if (d.ratings.some((r) => r.id === t.id)) return interaction.reply(ui.notice(T().rateAgain, 'info'));
    const n = Math.max(1, Math.min(5, Number(interaction.values?.[0]) || 5));
    d.ratings.push({ id: t.id, userId: interaction.user.id, n, at: ui.now(), staff: t.claimedBy });
    zapisz();
    await interaction.update(ui.forEdit(buildZamknietyDm(t, n)));
    return log(interaction.client.guilds.cache.get(t.guildId), 'Ocena Obsługi', [
      ui.row(ui.e('list'), 'Ticket', ui.code(t.id)),
      ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}>`),
      ui.row(ui.e('support'), 'Obsługiwał', t.claimedBy ? `<@${t.claimedBy}>` : ui.code('nikt')),
      ui.row(ui.e('star'), 'Ocena', ui.code(ui.stars(n))),
    ]);
  }

  const t = D().open[interaction.channelId];
  if (!t) return interaction.reply(ui.notice(config.texts.errors.notTicket, 'err'));
  const c = kat(t.cat);
  const staff = obslugaTicketu(interaction.member, c);
  const klient = interaction.user.id === t.ownerId;

  // Powiadom Developera – od razu po otwarciu (osoba, która przejęła, albo cała rola)
  if (akcja === 'dev') {
    const za = (t.devAt || 0) + TK().devCooldownMinutes * 60;
    if (za > ui.now()) return interaction.reply(ui.notice(ui.fill(TT(t).devCooldown, { czas: ui.ts(za, 'R') }), 'info'));
    t.devAt = ui.now();
    zapisz();
    await interaction.update(ui.forEdit(buildDeveloper(t)));
    const role = rolaObslugi(c);
    const kto = t.claimedBy ? `<@${t.claimedBy}>` : role.map((x) => `<@&${x}>`).join(' ') || ui.code(obs(t)[0]);
    return interaction.channel
      .send(ui.info(ui.quote(ui.e('bell'), ui.fill(T().devCalled, { user: `<@${interaction.user.id}>`, kto })), { mentions: t.claimedBy ? { users: [t.claimedBy] } : { roles: role } }))
      .catch(() => {});
  }

  // „Skopiuj Dane” pod płatnością – prywatna wiadomość z samym numerem / kontem, nic więcej
  if (akcja === 'copy') {
    const m = platnosc(t.order?.platnosc);
    if (!doSkopiowania(m)) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    return interaction.reply({ components: [new ContainerBuilder().setAccentColor(config.color).addTextDisplayComponents(ui.text(paydata.glowna(m.id)))], flags: ui.EPH });
  }

  // „Już jestem!” pod wezwaniem – tylko klient
  if (akcja === 'here') {
    if (!klient) return interaction.reply(ui.notice(T().onlyClient, 'info'));
    const ok = await klientJest(interaction.client, t, interaction);
    if (!ok) return interaction.reply(ui.notice(T().summonDone, 'info'));
    return null;
  }

  // Zamknij Ticketa – klient albo ekipa, z powodem
  if (akcja === 'close') {
    if (!staff && !klient) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    return interaction.showModal(okienkoZamknij(t, 'p'));
  }
  if (akcja === 'closem') {
    if (!staff && !klient) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    if (a1 === 's') await interaction.update(ui.forEdit(buildUstawienia(t)));
    await odp(interaction, ui.notice(T().closingNow, 'ok'));
    const powod = (interaction.fields.getTextInputValue('powod') || '').trim();
    return closeTicket(guild, interaction.channel, t, interaction.user.id, powod.slice(0, 300) || (klient ? 'Zamknięty przez klienta' : `Zamknięty przez ${obs(t)[1]}`));
  }

  // „Kod Rabatowy” pod płatnością – klient (albo ekipa) wpisuje kod, cena przelicza się sama
  if (akcja === 'code' || akcja === 'codem') {
    const TC = config.texts.codes;
    if (!staff && !klient) return interaction.reply(ui.notice(TC.onlyOwner, 'err'));
    if (!t.order || t.order.paid || t.done) return interaction.reply(ui.notice(TC.paidAlready, 'info'));
    if (akcja === 'code') return interaction.showModal(new ModalBuilder().setCustomId('tk:codem').setTitle(TC.title).addLabelComponents(tekstPole('kod', TC.inputLabel, { max: 20, placeholder: 'np. ZIMA10' })));
    const w = kody().sprawdz(interaction.fields.getTextInputValue('kod'), { userId: t.ownerId, produkt: config.products.find((p) => p.id === t.order.produkt) || null, ticketId: t.id });
    if (w.err) return interaction.reply(ui.notice(w.err, 'err'));
    const baza = cenaBazowa(t);
    kody().zarezerwuj(w.k, t.ownerId, t.id);
    t.order.kod = { kod: w.k.kod, typ: w.k.typ, wartosc: w.k.wartosc };
    ustawCene(t, baza);
    zapisz();
    await odswiezPodsumowanie(interaction.client, t);
    const rabat = ui.code(kody().rabatTxt(t.order.kod));
    await interaction.reply(ui.notice(t.order.cena === null ? ui.fill(TC.appliedPending, { rabat }) : ui.fill(TC.applied, { kwota: ui.code(ui.kwota(t.order.cena)), stara: ui.code(ui.kwota(baza)) }), 'ok'));
    await interaction.channel.send(ui.info(ui.quote(ui.e('ticket'), ui.fill(TC.appliedInfo, { user: `<@${interaction.user.id}>`, kod: ui.code(t.order.kod.kod), rabat })))).catch(() => {});
    return log(guild, 'Kod Rabatowy Użyty', [
      ui.row(ui.e('list'), 'ID Ticketa', ui.code(t.id)),
      ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}>`),
      ui.row(ui.e('ticket'), 'Kod', ui.code(t.order.kod.kod)),
      ui.row(ui.e('price'), 'Rabat', rabat),
      ui.row(ui.e('money'), 'Do Zapłaty', ui.code(t.order.cena === null ? config.texts.pricing.customPrice : ui.kwota(t.order.cena))),
    ]);
  }

  // „Dopisz Funkcje” – klient (albo ekipa) dopisuje to, o czym zapomniał w formularzu
  if (akcja === 'extra' || akcja === 'extram') {
    if (!staff && !klient) return interaction.reply(ui.notice(T().onlyClient, 'err'));
    if (!c?.extras) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    if (t.done) return interaction.reply(ui.notice(TT(t).extraDone, 'info'));
    if ((t.extras || []).length >= maxDopiskow()) return interaction.reply(ui.notice(ui.fill(TT(t).extraLimit, { max: maxDopiskow() }), 'info'));
    if (akcja === 'extra') {
      return interaction.showModal(
        new ModalBuilder()
          .setCustomId('tk:extram')
          .setTitle(TT(t).extraModal)
          .addLabelComponents(tekstPole('funkcja', TT(t).extraLabel, { styl: TextInputStyle.Paragraph, max: 500, placeholder: TT(t).extraPlaceholder })),
      );
    }
    const tekst = (interaction.fields.getTextInputValue('funkcja') || '').trim().slice(0, 500);
    if (tekst.replace(/\s/g, '').length < 3) return interaction.reply(ui.notice(TT(t).extraShort, 'err'));
    t.extras = [...(t.extras || []), { text: tekst, by: interaction.user.id, at: ui.now() }];
    zapisz();
    await interaction.reply(ui.notice(TT(t).extraOk, 'ok'));
    await odswiezDopisz(interaction.client, t);
    await odswiezPodsumowanie(interaction.client, t);
    // info na kanale (ping osoby, która przejęła) + PV dla niej
    const kto = t.claimedBy && t.claimedBy !== interaction.user.id ? t.claimedBy : null;
    await interaction.channel
      .send(ui.info([ui.quote(ui.e('plus'), ui.fill(TT(t).extraAdded, { user: `<@${interaction.user.id}>` })), `\`\`\`\n${tekst.replace(/```/g, 'ˋˋˋ')}\n\`\`\``, kto ? `-# <@${kto}>` : null].filter(Boolean), { mentions: { users: kto ? [kto] : [] } }))
      .catch(() => {});
    if (kto) {
      const dev = await interaction.client.users.fetch(kto).catch(() => null);
      if (dev) await dev.send(ui.panel({ title: TT(t).extraTitle, blocks: [[ui.quote(ui.e('plus'), ui.fill(TT(t).extraDm, { kanal: `<#${t.channelId}>` })), `\`\`\`\n${tekst.replace(/```/g, 'ˋˋˋ')}\n\`\`\``].join('\n')], rows: [ui.buttons(ui.linkButton(`https://discord.com/channels/${t.guildId}/${t.channelId}`, 'Przejdź do ticketa', ui.e('lock')))], footer: TT(t).extraTitle })).catch(() => {});
    }
    return log(guild, 'Dopisana Funkcja', [
      ui.row(ui.e('list'), 'ID Ticketa', ui.code(t.id)),
      ui.row(ui.e('user'), 'Kto', `<@${interaction.user.id}>`),
      ui.row(ui.e('plus'), 'Dopisek', ui.code(ui.tnij(tekst.replace(/\s+/g, ' '), 200))),
      ui.row(ui.e('ticket'), 'Kanał', `<#${t.channelId}>`),
    ]);
  }

  // od tu tylko ekipa
  if (!staff) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));

  // Przejmij ↔ Odprzejmij
  if (akcja === 'claim') {
    if (t.claimedBy && t.claimedBy !== interaction.user.id && !ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(ui.fill(T().claimedOther, { staff: `<@${t.claimedBy}>` }), 'info'));
    const bylo = t.claimedBy;
    if (bylo) Object.assign(t, { claimedBy: null, claimedNick: null });
    else Object.assign(t, { claimedBy: interaction.user.id, claimedNick: interaction.member?.displayName || interaction.user.username });
    zapisz();
    await interaction.update(ui.forEdit(buildSummary(t)));
    const tekst = ui.fill(bylo ? T().unclaimed : T().claimed, { staff: `<@${interaction.user.id}>` });
    // przejęcie: karta Developera (awatar + zrealizowane zamówienia, oceny, opinie) • oddanie: krótka linijka
    await interaction.channel.send(bylo ? ui.info(ui.quote(ui.e('unlock'), tekst)) : require('./team.js').buildPrzejecie(interaction.member || interaction.user, tekst)).catch(() => {});
    ustawKanal(interaction.client, t).catch((e) => console.error('⚠️ Przejęcie:', e.message));
    return log(guild, bylo ? 'Ticket Odprzejęty' : 'Ticket Przejęty', [ui.row(ui.e('list'), 'ID Ticketa', ui.code(t.id)), ui.row(ui.e('support'), 'Kto', `<@${interaction.user.id}>`), ui.row(ui.e('ticket'), 'Kanał', `<#${t.channelId}>`)]);
  }

  // Ustawienia Ticketa → prywatne menu akcji
  if (akcja === 'set') return interaction.reply(buildUstawienia(t));

  if (akcja === 'act') {
    const v = interaction.values[0];
    if (v === 'close') return interaction.showModal(okienkoZamknij(t, 's'));
    if (v === 'price') {
      return interaction.showModal(
        new ModalBuilder().setCustomId('tk:pricem:s').setTitle('Ustaw Cenę').addLabelComponents(tekstPole('kwota', `Kwota do zapłaty (${config.currency})`, { max: 12, wartosc: t.order?.cena ?? '', placeholder: 'np. 45' })),
      );
    }
    if (v === 'done') {
      if (t.done) return interaction.update(ui.forEdit(buildUstawienia(t)));
      return interaction.showModal(
        new ModalBuilder()
          .setCustomId('tk:donem:s')
          .setTitle(`Zrealizuj ${t.id}`)
          .addLabelComponents(
            tekstPole('kwota', `Ile klient zapłacił? (${config.currency})`, { max: 12, wartosc: t.order?.cena ?? '', placeholder: 'np. 40' }),
            tekstPole('link', 'Link do plików / bota (opcjonalnie)', { wymagane: false, max: 300, placeholder: 'np. https://… - pójdzie klientowi na PV' }),
            tekstPole('notka', 'Wiadomość dla klienta (opcjonalnie)', { styl: TextInputStyle.Paragraph, wymagane: false, max: 300, placeholder: 'np. Token wpisz w .env, a potem /setup' }),
          ),
      );
    }
    if (v === 'paid') {
      if (!t.order || t.done) return interaction.update(ui.forEdit(buildUstawienia(t)));
      t.order.paid = !t.order.paid;
      t.order.paidBy = t.order.paid ? interaction.user.id : null;
      t.order.paidAt = t.order.paid ? ui.now() : null;
      if (t.order.paid && !t.claimedBy) Object.assign(t, { claimedBy: interaction.user.id, claimedNick: interaction.member?.displayName || interaction.user.username });
      zapisz();
      kody().oplacone(t.id, t.order.paid); // kod rabatowy: użycie liczy się po opłaceniu
      await interaction.update(ui.forEdit(buildUstawienia(t)));
      await odswiezPodsumowanie(interaction.client, t);
      ustawKanal(interaction.client, t).catch(() => {});
      await interaction.channel
        .send(ui.info(ui.quote(ui.e(t.order.paid ? 'rocket' : 'card'), t.order.paid ? `<@${t.ownerId}> ${T().paid}` : ui.fill(T().unpaid, { staff: `<@${interaction.user.id}>` })), { mentions: { users: t.order.paid ? [t.ownerId] : [] } }))
        .catch(() => {});
      return log(guild, t.order.paid ? 'Płatność Zaksięgowana' : 'Płatność Cofnięta', [
        ui.row(ui.e('list'), 'ID Ticketa', ui.code(t.id)),
        ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}>`),
        ui.row(ui.e('money'), 'Kwota', ui.code(t.order.cena ? ui.kwota(t.order.cena) : config.texts.pricing.customPrice)),
        ui.row(ui.e('support'), 'Kto', `<@${interaction.user.id}>`),
      ]);
    }
    if (v === 'pay') {
      if (t.done) return interaction.update(ui.forEdit(buildUstawienia(t)));
      const c2 = new ContainerBuilder().setAccentColor(config.color).addTextDisplayComponents(ui.text(ui.quote(ui.e('card'), T().payPick)));
      c2.addActionRowComponents(ui.select('tk:paym', `»${ui.sep()}Kliknij, aby wybrać metodę`, config.payments.map((m) => ({ label: m.name, value: m.id, emoji: ui.e(m.emoji), default: m.id === t.order?.platnosc }))));
      return interaction.update({ components: [c2], flags: ui.V2 });
    }
    if (v === 'summon') {
      await interaction.update(ui.forEdit(buildUstawienia(t)));
      const w = await wezwij(interaction.client, guild, t, interaction.user.id);
      await interaction.editReply(ui.forEdit(buildUstawienia(t))).catch(() => {});
      return interaction.followUp(ui.notice(ui.fill(T().summoned, { gdzie: w.dm ? 'na **kanale** i na __PV__' : 'na **kanale** (PV zablokowane)' }), 'ok'));
    }
    if (v === 'add') return interaction.update(wybierzOsoby('tk:add', '**Kogo** dodać do __ticketu__?', ui.e('plus')));
    if (v === 'remove') return interaction.update(wybierzOsoby('tk:remove', '**Kogo** usunąć z __ticketu__?', ui.e('minus')));
    if (v === 'transcript') {
      await interaction.deferUpdate();
      const html = renderTranscript({ guild, channel: interaction.channel, messages: await fetchAllMessages(interaction.channel), t: { ...t, num: t.id, closeReason: 'ticket nadal otwarty' }, categoryLabel: c?.label });
      const plik = `transkrypt-${t.id}.html`;
      const p = ui.panel({ title: 'Transkrypt', blocks: [ui.quote(ui.e('transcript'), `**Trzymaj** zapis ticketu ${ui.code(t.id)} - otwórz plik w __przeglądarce__.`)], footer: 'Transkrypt', extra: [new FileBuilder().setURL(`attachment://${plik}`)] });
      return interaction.editReply({ components: p.components, files: [new AttachmentBuilder(Buffer.from(html, 'utf8'), { name: plik })], attachments: [], flags: ui.V2 });
    }
    return interaction.update(ui.forEdit(buildUstawienia(t)));
  }

  if (akcja === 'pricem') {
    const n = kwotaZ(interaction.fields.getTextInputValue('kwota'));
    if (!n) return interaction.reply(ui.notice(config.texts.errors.badAmount, 'err'));
    if (!t.order) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    ustawCene(t, n); // kod rabatowy klienta odejmie się sam
    t.order.cenaReczna = true; // ręczna cena – zmiana w /cennik jej nie nadpisze
    zapisz();
    if (a1 === 's') await interaction.update(ui.forEdit(buildUstawienia(t)));
    await odswiezPodsumowanie(interaction.client, t);
    const kwotaTxt = t.order.kod && t.order.cena !== n ? `${ui.code(ui.kwota(n))} - z kodem ${ui.code(ui.kwota(t.order.cena))}` : ui.code(ui.kwota(n));
    await odp(interaction, ui.notice(ui.fill(T().priceOk, { kwota: kwotaTxt }), 'ok'));
    return interaction.channel.send(ui.info(ui.quote(ui.e('price'), ui.fill(T().priceSet, { staff: `<@${interaction.user.id}>`, kwota: kwotaTxt })))).catch(() => {});
  }
  if (akcja === 'donem') {
    const kw = kwotaZ(interaction.fields.getTextInputValue('kwota'));
    if (!kw) return interaction.reply(ui.notice(config.texts.errors.badAmount, 'err'));
    if (t.done) return interaction.reply(ui.notice(T().alreadyDone, 'info'));
    const link = (interaction.fields.getTextInputValue('link') || '').trim().slice(0, 300);
    const note = (interaction.fields.getTextInputValue('notka') || '').trim().slice(0, 300);
    if (!t.claimedBy) Object.assign(t, { claimedBy: interaction.user.id, claimedNick: interaction.member?.displayName || interaction.user.username });
    t.order ||= { produkt: c?.product || null, cena: null, platnosc: null, paid: false };
    Object.assign(t.order, { cena: kw, paid: true });
    kody().oplacone(t.id, true);
    t.done = { kwota: kw, by: interaction.user.id, byTag: interaction.user.username, at: ui.now(), link, note };
    t.awaitingLc = Boolean(config.tickets.autoCloseAfterLc);
    zapisz();
    if (a1 === 's') await interaction.update(ui.forEdit(buildUstawienia(t)));
    const o = db.load('orders');
    o.counter = (o.counter || 0) + 1;
    o.list = [...(o.list || []), { id: t.id, userId: t.ownerId, produkt: t.order?.produkt, kwota: kw, by: interaction.user.id, dev: t.claimedBy, at: ui.now() }].slice(-5000);
    db.save('orders');
    // rozliczenia: działka dla osoby, która przejęła ticket (saldo + PV)
    const dzialka = await require('./devpay.js')
      .nalicz(interaction.client, { devId: t.claimedBy, ticketId: t.id, kwota: kw, klientId: t.ownerId })
      .catch((e) => (console.error('⚠️ Rozliczenia:', e.message), null));
    // ranga Klient sama; panel klienta się odświeża
    await require('./client.js').poZamowieniu(guild, t.ownerId).catch(() => null);
    await odswiezPodsumowanie(interaction.client, t);
    await odswiezDopisz(interaction.client, t);
    ustawKanal(interaction.client, t).catch((e) => console.error('⚠️ Zrealizowane:', e.message)); // ✅︲zrealizowane-klient
    await interaction.channel.send(buildLcProsba(t, guild.id)).catch((e) => console.error('⚠️ Prośba o LC:', e.message));
    await interaction.channel.send(lcDoSkopiowania(t)).catch(() => {});
    const u = await interaction.client.users.fetch(t.ownerId).catch(() => null);
    const dm = u && (await u.send(buildZrealizowaneDm(t, guild.id)).catch(() => null));
    if (dm) await u.send(lcDoSkopiowania(t)).catch(() => {});
    await odp(interaction, ui.notice(ui.fill(T().doneOk, { gdzie: dm ? 'na **kanale i PV**' : 'na **kanale** (PV zablokowane)' }), 'ok'));
    const p = pricing.produkt(t.order?.produkt);
    return log(guild, 'Zamówienie Zrealizowane', [
      ui.row(ui.e('list'), 'ID Ticketa', ui.code(t.id)),
      ui.row(ui.e('user'), 'Klient', `<@${t.ownerId}>`),
      ui.row(ui.e(p?.emoji || 'package'), 'Paczka', ui.code(p?.name || c?.label || '—')),
      ui.row(ui.e('money'), 'Kwota', ui.code(ui.kwota(kw))),
      ui.row(ui.e('support'), 'Realizował', `<@${interaction.user.id}>`),
      ...(dzialka ? [ui.row(ui.e('chart'), `Działka ${obs(t)[1]}`, ui.code(`${ui.kwota(dzialka.kwota)} (${dzialka.proc}%) dla ${t.claimedNick || 'dev'}`))] : []),
    ]);
  }
  // „Wyślij Dane Płatności” → wybrana metoda: nowa karta „Płatność” na dole kanału (stara znika)
  if (akcja === 'paym') {
    const id = interaction.values[0];
    const m = platnosc(id);
    if (!m || t.done) return interaction.update(ui.forEdit(buildUstawienia(t)));
    t.order ||= { produkt: c?.product || null, cena: null, platnosc: null, paid: false };
    t.order.platnosc = id;
    zapisz();
    await interaction.update(ui.forEdit(buildUstawienia(t)));
    const stara = await wiadomosc(interaction.client, t, 'payMsgId');
    const nowa = await interaction.channel.send(buildPlatnosc(t)).catch(() => null);
    if (!nowa) return null;
    if (stara) await stara.delete().catch(() => {});
    t.payMsgId = nowa.id;
    zapisz();
    await odswiezPodsumowanie(interaction.client, t);
    return interaction.followUp(ui.notice(ui.fill(T().paySent, { metoda: ui.code(m.name) }), 'ok'));
  }

  if (akcja === 'add' || akcja === 'remove') {
    const osoby = interaction.values.filter((id) => id !== t.ownerId && id !== interaction.client.user.id);
    for (const id of osoby) {
      if (akcja === 'add') await interaction.channel.permissionOverwrites.edit(id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true }).catch(() => {});
      else await interaction.channel.permissionOverwrites.delete(id).catch(() => {});
    }
    const lista = osoby.map((id) => `<@${id}>`).join(', ') || ui.code('nikt');
    await interaction.update(ui.forEdit(ui.notice(`${akcja === 'add' ? '**Dodano**' : '**Usunięto**'}: ${lista}`, 'ok')));
    return interaction.channel.send(ui.info(ui.quote(ui.e(akcja === 'add' ? 'plus' : 'minus'), `${lista} ${akcja === 'add' ? '**dołącza** do' : '**opuszcza**'} __ticket__ (<@${interaction.user.id}>)`))).catch(() => {});
  }
  return null;
}

module.exports = {
  buildTicketPanel, buildSummary, buildDeveloper, buildDopisz, odswiezDopisz, buildPlatnosc, buildUstawienia, buildWezwanie, buildWezwanieDm, buildLcProsba, buildZrealizowaneDm, buildZamknietyDm,
  odswiezPodsumowanie, odswiezPlatnosci, openTicketModal, createTicket, closeTicket, wezwij, onMessage, tick, onLegit, cleanup, przeliczCeny, handle, kluczKategorii, wydal, nazwaKanalu, ustawKanal, sprzatnijKategorie,
};
