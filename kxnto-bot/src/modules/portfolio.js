// 💙 kxnto™︲PORTFOLIO: karty projektów na #portfolio (opis, zdjęcia, link „Zobacz Na Żywo”, „Chcę Podobny Projekt” → gotowy formularz ticketa),
// na dole kanału panel z kategoriami do przeglądania. Projekty dodaje administracja z Discorda: Panel Admina → Portfolio → Dodaj Projekt.
// Zdjęcia wgrywamy od nowa do wiadomości bota (linki z okienka wygasają), licznik projektów siedzi w nazwie kanału.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const liczniki = require('../services/liczniki.js');
const pings = require('./pings.js');
const { Project } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const PF = config.portfolio;
const TX = config.texts.portfolio;
const kat = (id) => PF.categories.find((k) => k.id === id) || PF.categories[PF.categories.length - 1];
const ODP = (tresc, typ = 'ok') => ui.notice(tresc, typ, 'Portfolio');
const OBRAZ = /\.(png|jpe?g|gif|webp)$/i;

// poprawny link https://… ('' = brak, null = zły)
function adres(txt) {
  if (!String(txt || '').trim()) return '';
  return require('./site.js').adres(txt);
}

// ───────────── PANEL (na dole #portfolio) ─────────────
async function panelPortfolio(guild) {
  const ile = new Map((await Project.aggregate([{ $match: { guildId: guild.id } }, { $group: { _id: '$category', n: { $sum: 1 } } }])).map((x) => [x._id, x.n]));
  return ui.panel({
    title: TX.title,
    blocks: [[ui.quote(TX.body, e('folder')), '', ui.cta(TX.cta)].join('\n')],
    rows: [ui.select('pf:kat', TX.placeholder, PF.categories.map((k) => ({ label: `${k.label} (${ile.get(k.id) || 0})`, value: k.id, emoji: e(k.emoji) })))],
    banner: 'portfolio',
    footer: 'Portfolio',
  });
}
registry.register('portfolio', panelPortfolio);

// ───────────── KARTA PROJEKTU ─────────────
const tresc = (p) =>
  [
    ui.sekcja(e(kat(p.category).emoji), p.title),
    ui.quote(p.description),
    '',
    ui.row('Kategoria', ui.code(kat(p.category).label)),
    p.authorId ? ui.row('Wykonał', `<@${p.authorId}>`) : null,
  ]
    .filter((x) => x !== null)
    .join('\n');
const przyciski = (p) => ui.buttons(p.link ? ui.linkButton(p.link, 'Zobacz Na Żywo', e('site')) : null, ui.button(`pf:podobny:${p.code}`, TX.similar, e('puzzle')));
const nazwyZdjec = (p) => Array.from({ length: p.images }, (_, n) => `${p.code.toLowerCase()}-${n + 1}`);

// zdjecia = adresy do galerii (przy wysyłce i edycji: attachment://…)
function karta(p, zdjecia = []) {
  return ui.panel({ title: 'Nowy Projekt', blocks: [tresc(p), zdjecia.length ? 'sep' : null, zdjecia.length ? { gallery: zdjecia } : null].filter(Boolean), rows: [przyciski(p)], footer: `Portfolio | ${p.code}` });
}
async function wiadomosc(guild, p) {
  const ch = p.channelId && (await guild.channels.fetch(p.channelId).catch(() => null));
  return ch && p.messageId ? ch.messages.fetch(p.messageId).catch(() => null) : null;
}

async function dodaj(guild, dane, pliki, byId) {
  const id = ids.channelId(guild.id, 'portfolio');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) return { blad: config.texts.errors.notSetup };
  const obrazy = pliki.filter((f) => OBRAZ.test(f.name || '') || /^image\//.test(f.contentType || '')).slice(0, PF.maxImages);
  let p = null;
  for (let n = 0; n < 5 && !p; n += 1)
    p = await Project.create({ guildId: guild.id, code: ui.losowyKod(6).toUpperCase(), ...dane, images: obrazy.length, authorId: byId, addedBy: byId }).catch((err) => {
      if (err.code === 11000) return null;
      throw err;
    });
  if (!p) throw new Error('Nie udało się wylosować kodu projektu');
  const files = obrazy.map((f, n) => ({ attachment: f.url, name: `${nazwyZdjec(p)[n]}.${(OBRAZ.exec(f.name || '')?.[1] || 'png').toLowerCase()}` }));
  let msg;
  try {
    const k = karta(p, files.map((f) => `attachment://${f.name}`));
    msg = await ch.send({ ...k, files: [...(k.files || []), ...files] });
  } catch (err) {
    await Project.deleteOne({ _id: p._id });
    throw err;
  }
  await Project.updateOne({ _id: p._id }, { channelId: ch.id, messageId: msg.id });
  await pings.ping(ch, 'pingPortfolio');
  sticky.poWiadomosci(ch, 'portfolio', 1500);
  registry.refreshSoon(guild, 'portfolio', 3000);
  await liczniki.odswiez(guild, 'portfolio');
  await log(guild, 'ogolne', 'Nowy Projekt', [ui.row('Projekt', ui.code(p.title)), ui.row('Kategoria', ui.code(kat(p.category).label)), ui.row('Dodał', `<@${byId}>`), ui.row('Karta', msg.url)]);
  return { p, msg };
}

async function edytuj(guild, code, zmiany, byId) {
  const p = await Project.findOneAndUpdate({ guildId: guild.id, code }, { $set: zmiany }, { new: true, runValidators: true }).lean();
  if (!p) return null;
  const msg = await wiadomosc(guild, p);
  // zdjęcia zostają te same – galeria pokazuje załączniki, które już wiszą na wiadomości
  if (msg) await msg.edit(ui.forEdit(karta(p, [...msg.attachments.values()].map((a) => `attachment://${a.name}`))));
  registry.refreshSoon(guild, 'portfolio');
  await log(guild, 'ogolne', 'Zmieniony Projekt', [ui.row('Projekt', ui.code(p.title)), ui.row('Zmienił', `<@${byId}>`)]);
  return p;
}

async function usun(guild, code, byId) {
  const p = await Project.findOneAndDelete({ guildId: guild.id, code }).lean();
  if (!p) return null;
  await (await wiadomosc(guild, p))?.delete().catch(() => {});
  await liczniki.odswiez(guild, 'portfolio');
  registry.refreshSoon(guild, 'portfolio');
  await log(guild, 'ogolne', 'Usunięty Projekt', [ui.row('Projekt', ui.code(p.title)), ui.row('Usunął', `<@${byId}>`)]);
  return p;
}

// ───────────── PRZEGLĄDANIE (prywatnie) ─────────────
async function widokKategorii(guild, id) {
  const k = kat(id);
  const lista = await Project.find({ guildId: guild.id, category: k.id }).sort({ createdAt: -1 }).limit(25).lean();
  if (!lista.length)
    return ui.panel({
      title: k.label,
      blocks: [[ui.quote('**Pierwsze projekty** wjadą tu __niedługo__! Chcesz, żeby to był **Twój**?', e(k.emoji)), '', ui.cta('**Kliknij** przycisk __**poniżej**__ i opisz swój pomysł!')].join('\n')],
      rows: [ui.buttons(ui.button(`tk:otworz:${k.ticket}`, 'Zamów Projekt', e('ticket')))],
      ephemeral: true,
      footer: 'Portfolio',
    });
  return ui.panel({
    title: k.label,
    blocks: [[ui.quote(`Mamy tu już ${ui.code(ui.odm(lista.length, 'projekt', 'projekty', 'projektów'))}. **Który** chcesz obejrzeć __z bliska__?`, e(k.emoji)), '', ui.cta('**Wybierz** projekt z menu __**poniżej**__!')].join('\n')],
    rows: [ui.select('pf:proj', 'Wybierz projekt, który Cię interesuje...', lista.map((p) => ({ label: p.title, value: p.code, description: ui.clean(p.description) })))],
    ephemeral: true,
    footer: 'Portfolio',
  });
}
async function widokProjektu(guild, p) {
  const msg = await wiadomosc(guild, p);
  const zdjecia = msg ? [...msg.attachments.values()].map((a) => a.url) : []; // świeże linki prosto z karty
  return ui.panel({ title: 'Projekt', blocks: [tresc(p), zdjecia.length ? 'sep' : null, zdjecia.length ? { gallery: zdjecia } : null].filter(Boolean), rows: [przyciski(p)], ephemeral: true, footer: `Portfolio | ${p.code}` });
}

// ───────────── PANEL ADMINA → PORTFOLIO ─────────────
async function widokAdmina(guild) {
  const lista = await Project.find({ guildId: guild.id }).sort({ createdAt: -1 }).limit(25).lean();
  return ui.panel({
    title: 'Portfolio',
    blocks: [[ui.quote(`**Skończyłeś** projekt? **Wrzuć go** na ${ids.channelMention(guild.id, 'portfolio', '#portfolio')} - bot zrobi __kartę__, pingnie chętnych i **policzy** go sam!`, e('folder')), '', ui.cta('**Dodaj** projekt albo **wybierz** istniejący, żeby go __zmienić__!')].join('\n')],
    rows: [ui.buttons(ui.button('pf:dodaj', 'Dodaj Projekt', e('plus'))), lista.length ? ui.select('pf:zarz', 'Wybierz projekt do zmiany...', lista.map((p) => ({ label: p.title, value: p.code, description: kat(p.category).label }))) : null],
    ephemeral: true,
    footer: 'Panel Admina',
  });
}
const POLA = (p = {}) => [
  { id: 'tytul', label: 'Nazwa Projektu', placeholder: 'np. Bot Dla Sklepu Z Nitro', value: p.title, max: 100 },
  p.code ? null : { id: 'kategoria', label: 'Kategoria', type: 'select', options: PF.categories.map((k) => ({ label: k.label, value: k.id, emoji: e(k.emoji) })) },
  { id: 'opis', label: 'Co Potrafi Ten Projekt?', style: 'paragraph', placeholder: 'np. Tickety, legit checki, panel klienta i statystyki...', value: p.description, max: 1000 },
  { id: 'link', label: 'Link Do Projektu (Opcjonalnie)', placeholder: 'np. https://...', value: p.link, required: false, max: 300 },
  p.code ? { id: 'autor', label: 'Kto Robił? (Puste = Bez Zmian)', type: 'user', required: false } : { id: 'zdjecia', label: 'Zdjęcia (Screeny Projektu)', type: 'file', required: false, maxValues: PF.maxImages },
];

// ───────────── OBSŁUGA ─────────────
async function handle(i) {
  const [, akcja, kod] = i.customId.split(':');
  if (akcja === 'kat') {
    await i.reply(await widokKategorii(i.guild, i.values[0]));
    return registry.reset(i, 'portfolio');
  }
  if (akcja === 'proj') {
    const p = await Project.findOne({ guildId: i.guildId, code: i.values[0] }).lean();
    return i.update(ui.forEdit(p ? await widokProjektu(i.guild, p) : ODP('Tego projektu **już nie ma** w portfolio.', 'err')));
  }
  if (akcja === 'podobny') {
    const p = await Project.findOne({ guildId: i.guildId, code: kod }).lean();
    if (!p) return i.reply(ODP('Tego projektu **już nie ma** w portfolio.', 'err'));
    return require('./tickets.js').pokazFormularz(i, kat(p.category).ticket, { opis: `Chcę coś podobnego do projektu: ${p.title} (${p.code}).\n` });
  }

  // zarządzanie – tylko administracja
  if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'dodaj') return i.showModal(ui.modal('pf:dodajM', 'Dodaj Projekt', POLA()));
  if (akcja === 'dodajM') {
    const link = adres(ui.wartosc(i, 'link'));
    if (link === null) return i.reply(ODP('Ups, **zły link** - wklej cały adres, np. __https://twojastrona.pl__.', 'err'));
    await i.deferReply({ flags: ui.EPH });
    const r = await dodaj(i.guild, { title: ui.wartosc(i, 'tytul'), category: kat(ui.wartosc(i, 'kategoria')).id, description: ui.wartosc(i, 'opis'), link }, ui.pliki(i, 'zdjecia'), i.user.id);
    return i.editReply(ui.forEdit(r.blad ? ODP(r.blad, 'err') : ODP(`**Dodane!** Projekt ${ui.code(r.p.title)} wisi tutaj ${r.msg.url}`)));
  }
  if (akcja === 'zarz') {
    const p = await Project.findOne({ guildId: i.guildId, code: i.values[0] }).lean();
    if (!p) return i.update(ui.forEdit(ODP('Tego projektu **już nie ma**.', 'err')));
    return i.update(ui.forEdit(ui.panel({ title: 'Projekt', blocks: [tresc(p)], rows: [ui.buttons(ui.button(`pf:edytuj:${p.code}`, 'Edytuj', e('pencil')), ui.button(`pf:usun:${p.code}`, 'Usuń', e('no')))], ephemeral: true, footer: 'Panel Admina' })));
  }
  if (akcja === 'edytuj') {
    const p = await Project.findOne({ guildId: i.guildId, code: kod }).lean();
    if (!p) return i.reply(ODP('Tego projektu **już nie ma**.', 'err'));
    return i.showModal(ui.modal(`pf:edytujM:${kod}`, 'Edytuj Projekt', POLA(p)));
  }
  if (akcja === 'edytujM') {
    const link = adres(ui.wartosc(i, 'link'));
    if (link === null) return i.reply(ODP('Ups, **zły link** - wklej cały adres, np. __https://twojastrona.pl__.', 'err'));
    await i.deferReply({ flags: ui.EPH });
    const autor = ui.osoby(i, 'autor')[0];
    const p = await edytuj(i.guild, kod, { title: ui.wartosc(i, 'tytul'), description: ui.wartosc(i, 'opis'), link, ...(autor ? { authorId: autor } : {}) }, i.user.id);
    return i.editReply(ui.forEdit(p ? ODP(`**Zapisane!** Karta ${ui.code(p.title)} jest już __odświeżona__.`) : ODP('Tego projektu **już nie ma**.', 'err')));
  }
  if (akcja === 'usun') {
    await i.deferUpdate();
    const p = await usun(i.guild, kod, i.user.id);
    return i.editReply(ui.forEdit(p ? ODP(`**Usunięte!** Projekt ${ui.code(p.title)} zniknął z portfolio.`) : ODP('Tego projektu **już nie ma**.', 'err')));
  }
  return null;
}

// ktoś skasował kartę ręcznie → projekt znika z bazy, menu i licznika
async function messageDelete(msg) {
  if (!msg.guild || msg.channelId !== ids.channelId(msg.guild.id, 'portfolio')) return;
  const p = await Project.findOneAndDelete({ guildId: msg.guild.id, messageId: msg.id });
  if (!p) return;
  await liczniki.odswiez(msg.guild, 'portfolio');
  registry.refreshSoon(msg.guild, 'portfolio');
}
async function messageCreate(msg) {
  if (msg.guild && !msg.author?.bot && msg.channelId === ids.channelId(msg.guild.id, 'portfolio')) sticky.poWiadomosci(msg.channel, 'portfolio');
}

module.exports = { name: 'portfolio', prefix: 'pf', handle, events: { messageDelete, messageCreate }, widokAdmina, dodaj, karta };
