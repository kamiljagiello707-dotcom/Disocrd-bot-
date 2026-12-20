// 🐼 PandaShop︲CENNIKI TRYBÓW: kanał + panel na każdy tryb („12 000$ - 1 PLN ➜ jeżeli mniej niż 100 PLN”)
// Pod panelem JEDEN przycisk „Zmień Cennik” (tylko administracja) → okienko z kursami → panel przemalowuje się sam,
// kalkulator i tickety od razu liczą po nowych kursach, a zmiana leci na #zmiany. Tryby dodajesz/usuwasz w Panelu Admina.
const { ChannelType, ContainerBuilder, MediaGalleryBuilder, MediaGalleryItemBuilder, ActionRowBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const logs = require('../logs.js');
const registry = require('../panels/registry.js');
const kasa = require('../services/kasa.js');
const { channelName } = require('../style/symbols.js');
const { Tryb, Guild } = require('../db/models');

const { e } = ui;
const T = () => config.texts.cennik;
const kluczPanelu = (key) => `cennik:${key}`;

const lista = (guildId, { dostepne = false } = {}) => Tryb.find({ guildId, ...(dostepne ? { soldOut: false } : {}) }).sort({ order: 1, createdAt: 1 }).lean();
const jeden = (guildId, key) => Tryb.findOne({ guildId, key }).lean();

// ───────────── wygląd cennika ─────────────
// „**12 000$** - 1 PLN ➜ __jeżeli mniej niż__ **100 PLN**.”
function linieKursow(t) {
  const p = kasa.progi(t);
  const kurs = (x) => `**${kasa.pelna(x.kurs, t.currency)}** - 1 PLN`;
  const zl = (od) => `**${Number(od).toFixed(od % 1 ? 2 : 0)} PLN**`;
  if (p.length === 1) return [`> ${kurs(p[0])}.`];
  return p.map((x, i) => {
    if (i === 0) return `> ${kurs(x)} ➜ __jeżeli mniej niż__ ${zl(p[1].od)}.`;
    if (i === p.length - 1) return `> ${kurs(x)} ➜ __jeżeli więcej niż__ ${zl(x.od)}.`;
    return `> ${kurs(x)} ➜ __od__ ${zl(x.od)} __do__ ${zl(p[i + 1].od)}.`;
  });
}

async function panelTrybu(guild, key) {
  const t = await jeden(guild.id, key);
  const c = new ContainerBuilder().setAccentColor(config.color);
  if (!t) {
    c.addTextDisplayComponents(ui.text(`## ${ui.S(e('ban'))}Tryb usunięty`));
    return { components: [c], flags: ui.V2, allowedMentions: { parse: [] } };
  }
  const tresc = [...linieKursow(t), '', ui.cta(ui.fill(T().min, { min: ui.kwota(t.min) }))];
  if (t.soldOut) tresc.push('', ui.quote(T().soldOut, e('ban')));
  else if ((await Guild.findOne({ guildId: guild.id }, { shopClosed: 1 }).lean())?.shopClosed) tresc.push('', ui.quote('**Sklep jest chwilowo zamknięty** - zamówienia wracają __niedługo__!', e('lock')));
  c.addTextDisplayComponents(ui.text(`## ${ui.S(e('dolar'))}${t.name}`));
  c.addSeparatorComponents(ui.divider());
  c.addTextDisplayComponents(ui.text(tresc.join('\n')));
  const files = [];
  const b = ui.bannerOf('cennik');
  if (b) {
    c.addSeparatorComponents(ui.divider());
    c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(b.url)));
    if (b.file) files.push(b.file);
  }
  c.addSeparatorComponents(ui.divider());
  c.addTextDisplayComponents(ui.footer(t.name));
  // na samym dole – jeden przycisk dla administracji
  const przycisk = new ActionRowBuilder().addComponents(ui.button(`cn:zmien:${t.key}`, T().button, e('pencil')));
  return { components: [c, przycisk], files, flags: ui.V2, allowedMentions: { parse: [] } };
}
registry.registerPrefix('cennik', panelTrybu);

// ───────────── kanały trybów ─────────────
const slug = (s) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24) || 'tryb';

async function kanalTrybu(guild, t) {
  const parent = ids.categoryId(guild.id, 'catCennik') || null;
  const nazwa = channelName(t.emoji || '💸', t.name);
  let ch = t.channelId && (await guild.channels.fetch(t.channelId).catch(() => null));
  let nowy = 0;
  if (!ch) ch = guild.channels.cache.find((c) => c.type === ChannelType.GuildText && c.name === nazwa && c.parentId === parent);
  const perms = require('../setup.js').uprawnienia(guild, 'public', state.get(guild.id).roles, guild.client.user.id);
  if (!ch) {
    ch = await guild.channels.create({ name: nazwa, type: ChannelType.GuildText, parent: parent || undefined, permissionOverwrites: perms, reason: `${config.name} – cennik trybu` });
    nowy = 1;
  } else {
    if (parent && ch.parentId !== parent) await ch.setParent(parent, { lockPermissions: false }).catch(() => {});
    await ch.permissionOverwrites.set(perms).catch(() => {});
    if (ch.name !== nazwa) await ch.setName(nazwa).catch(() => {});
  }
  if (t.channelId !== ch.id) await Tryb.updateOne({ _id: t._id }, { $set: { channelId: ch.id } });
  return { ch, nowy };
}

// tryby na górze kategorii, pod nimi kalkulator i metody płatności
async function ulozKanaly(guild) {
  const tryby = await lista(guild.id);
  const kolejnosc = [...tryby.map((t) => t.channelId), ids.channelId(guild.id, 'calc'), ids.channelId(guild.id, 'payments')]
    .filter(Boolean)
    .map((id) => guild.channels.cache.get(id))
    .filter(Boolean);
  if (kolejnosc.length < 2) return;
  const start = Math.min(...kolejnosc.map((c) => c.rawPosition ?? c.position ?? 0));
  if (kolejnosc.every((c, i) => (c.rawPosition ?? c.position) === start + i)) return;
  await guild.channels.setPositions(kolejnosc.map((c, i) => ({ channel: c.id, position: start + i }))).catch(() => {});
}

// /setup: pierwsze tryby z configu → baza (tylko raz), kanał na każdy tryb, kolejność kanałów
async function zapewnij(guild) {
  const g = await Guild.findOne({ guildId: guild.id }).lean();
  if (!g?.seeded && !(await Tryb.exists({ guildId: guild.id }))) {
    await Tryb.insertMany(
      (config.tryby || []).map((t, i) => ({ guildId: guild.id, key: t.key, name: t.name, tag: t.tag || '', emoji: t.emoji || '💸', currency: t.currency || '$', min: t.min || 0, tiers: t.tiers, order: i })),
      { ordered: false },
    ).catch((err) => console.error('⚠️ Tryby z configu:', err.message));
  }
  await Guild.updateOne({ guildId: guild.id }, { $set: { seeded: true } }, { upsert: true });
  let nowe = 0;
  for (const t of await lista(guild.id)) nowe += (await kanalTrybu(guild, t).catch((err) => (console.error(`⚠️ Kanał trybu ${t.key}:`, err.message), { nowy: 0 }))).nowy;
  await ulozKanaly(guild).catch(() => {});
  return nowe;
}

async function wyslijPanele(guild) {
  let n = 0;
  for (const t of await lista(guild.id)) {
    const ch = t.channelId && (await guild.channels.fetch(t.channelId).catch(() => null));
    if (ch && (await registry.sendPanel(ch, kluczPanelu(t.key)).catch((err) => console.error(`⚠️ Cennik ${t.key}:`, err.message)))) n += 1;
  }
  return n;
}

// po każdej zmianie trybów: cennik trybu + kalkulator (lista trybów w menu)
// wszystkie panele trybów naraz (np. po otwarciu / zamknięciu sklepu)
async function odswiezWszystkie(guild) {
  for (const t of await lista(guild.id)) await registry.refresh(guild, kluczPanelu(t.key)).catch(() => {});
}

async function poZmianie(guild, key) {
  if (key) await registry.refresh(guild, kluczPanelu(key)).catch(() => {});
  registry.refreshSoon(guild, 'calc', 1500);
}

// ───────────── okienka ─────────────
const STATUS = [
  { label: 'Dostępny', value: 'ok', emoji: e('ok') },
  { label: 'Brak Kaski (Wyprzedane)', value: 'brak', emoji: e('ban') },
];
function okno(customId, tytul, t = {}) {
  return ui.modal(customId, tytul, [
    { id: 'nazwa', label: 'Nazwa Trybu', placeholder: 'np. Anarchia Lifesteal', max: 40, value: t.name },
    { id: 'kursy', label: 'Kursy (od ilu zł: ile kasy za 1 zł)', style: 'paragraph', placeholder: '0: 12000\n100: 12500', max: 200, value: t.tiers ? kasa.progiDoTekstu(t) : '' },
    { id: 'min', label: 'Minimalne Zamówienie (zł)', placeholder: 'np. 10', max: 7, value: t.min !== undefined ? String(t.min) : '' },
    { id: 'waluta', label: 'Waluta W Grze', placeholder: '$', max: 6, value: t.currency || '$' },
    t.key
      ? { id: 'status', label: 'Status', type: 'select', options: STATUS.map((s) => ({ ...s, default: (s.value === 'brak') === Boolean(t.soldOut) })) }
      : { id: 'emoji', label: 'Emotka Kanału (opcjonalnie)', placeholder: '💸', required: false, max: 8 },
  ]);
}

// wspólne sprawdzenie pól okienka → { dane } albo { err }
function zOkna(i) {
  const name = ui.wartosc(i, 'nazwa').replace(/\s+/g, ' ').trim();
  if (name.length < 2) return { err: 'Nazwa trybu musi mieć **min. 2 znaki**.' };
  const p = kasa.progiZTekstu(ui.wartosc(i, 'kursy'));
  if (p.err) return { err: p.err };
  const minTxt = ui.wartosc(i, 'min').replace(',', '.');
  const min = minTxt === '' ? 0 : Number(minTxt);
  if (!Number.isFinite(min) || min < 0 || min > 100000) return { err: 'Minimum wpisz jako liczbę złotych, np. `10`.' };
  const currency = ui.wartosc(i, 'waluta').replace(/\s+/g, '') || '$';
  return { dane: { name, tiers: p.tiers, min: Math.round(min * 100) / 100, currency } };
}

// opis kursów do logu (#zmiany)
const opis = (t) => kasa.progi(t).map((x) => `${ui.code(`od ${x.od} zł`)} ${e('arrow')} ${ui.code(kasa.pelna(x.kurs, t.currency))}`).join('\n> ');

async function logZmiany(guild, user, tytul, linie) {
  await logs.log(guild, 'zmiany', tytul, linie, { user, footer: 'Zmiany' });
}

// ───────────── widok trybów (Panel Admina → Tryby) ─────────────
async function widokTrybow(i, update = false) {
  const tryby = await lista(i.guild.id);
  const linie = tryby.length
    ? tryby.map((t) => ui.row(t.name, `${ui.code(kasa.pelna(kasa.progi(t)[0]?.kurs, t.currency))} ${t.soldOut ? ui.code('Brak Kaski') : ''} ${t.channelId ? `<#${t.channelId}>` : ''}`.trim(), e('dolar'))).join('\n')
    : ui.quote('**Brak trybów** - dodaj pierwszy przyciskiem __poniżej__!', e('info'));
  const p = ui.panel({
    title: 'Tryby',
    blocks: [linie],
    rows: [
      ui.buttons(
        ui.button('cn:dodaj', 'Dodaj Tryb', e('plus'), 'green', tryby.length >= (config.cennik.maxTryby || 20)),
        ui.button('cn:usunW', 'Usuń Tryb', e('no'), 'red', !tryby.length),
        ui.button('cn:odswiez', 'Wyślij Panele', e('refresh')),
      ),
    ],
    ephemeral: true,
    footer: 'Panel Admina',
  });
  return update ? i.update(ui.forEdit(p)) : i.reply(p);
}

// ───────────── obsługa ─────────────
async function handle(i) {
  const [, akcja, arg] = i.customId.split(':');
  if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));

  if (akcja === 'zmien') {
    const t = await jeden(i.guild.id, arg);
    if (!t) return i.reply(ui.notice('Tego trybu **już nie ma** - odśwież panel w __Panelu Admina__.', 'err'));
    return i.showModal(okno(`cn:zapisz:${t.key}`, `Zmień Cennik - ${t.name}`, t));
  }

  if (akcja === 'zapisz') {
    const t = await jeden(i.guild.id, arg);
    if (!t) return i.reply(ui.notice('Tego trybu **już nie ma**.', 'err'));
    const { dane, err } = zOkna(i);
    if (err) return i.reply(ui.notice(err, 'err'));
    dane.soldOut = ui.wartosc(i, 'status') === 'brak';
    await Tryb.updateOne({ _id: t._id }, { $set: { ...dane, updatedBy: i.user.id } }, { runValidators: true });
    const nowy = { ...t, ...dane };
    await i.reply(ui.notice(`**Cennik ${ui.code(dane.name)} zmieniony!** Panel, kalkulator i tickety liczą już po nowych kursach.`, 'ok'));
    if (dane.name !== t.name && t.channelId) {
      const ch = await i.guild.channels.fetch(t.channelId).catch(() => null);
      if (ch) await ch.setName(channelName(t.emoji || '💸', dane.name)).catch(() => {});
    }
    await poZmianie(i.guild, t.key);
    const linie = [ui.row('Tryb', ui.code(dane.name)), ui.row('Zmienił', `<@${i.user.id}>`)];
    if (t.name !== dane.name) linie.push(ui.row('Stara Nazwa', ui.code(t.name)));
    if (opis(t) !== opis(nowy)) linie.push('', ui.row('Było', ''), `> ${opis(t)}`, ui.row('Jest', ''), `> ${opis(nowy)}`);
    if (t.min !== dane.min) linie.push(ui.row('Minimum', `${ui.code(ui.kwota(t.min))} ${e('arrow')} ${ui.code(ui.kwota(dane.min))}`));
    if (Boolean(t.soldOut) !== dane.soldOut) linie.push(ui.row('Status', ui.code(dane.soldOut ? 'Brak Kaski' : 'Dostępny')));
    return logZmiany(i.guild, i.user, 'Zmiana Cennika', linie);
  }

  if (akcja === 'dodaj') return i.showModal(okno('cn:dodajM', 'Dodaj Tryb'));
  if (akcja === 'dodajM') {
    const { dane, err } = zOkna(i);
    if (err) return i.reply(ui.notice(err, 'err'));
    if ((await Tryb.countDocuments({ guildId: i.guild.id })) >= (config.cennik.maxTryby || 20)) return i.reply(ui.notice(`Masz już **maksymalną liczbę** trybów (${config.cennik.maxTryby}).`, 'err'));
    let key = slug(dane.name);
    for (let n = 2; await Tryb.exists({ guildId: i.guild.id, key }); n += 1) key = `${slug(dane.name).slice(0, 21)}-${n}`;
    const emotka = (ui.wartosc(i, 'emoji') || '').trim();
    const ostatni = await Tryb.findOne({ guildId: i.guild.id }).sort({ order: -1 }).lean();
    await i.deferReply({ flags: ui.EPH });
    const t = await Tryb.create({ guildId: i.guild.id, key, ...dane, emoji: ui.parseEmoji(emotka) && !/^</.test(emotka) ? emotka : '💸', tag: dane.name.split(/\s+/).map((w) => w[0]).join('').toUpperCase().slice(0, 8), order: (ostatni?.order ?? -1) + 1, updatedBy: i.user.id });
    const { ch } = await kanalTrybu(i.guild, t.toObject());
    await registry.sendPanel(ch, kluczPanelu(key));
    await ulozKanaly(i.guild).catch(() => {});
    await poZmianie(i.guild);
    await i.editReply(ui.forEdit(ui.notice(`**Tryb ${ui.code(dane.name)} dodany!** Cennik wisi na <#${ch.id}>.`, 'ok')));
    return logZmiany(i.guild, i.user, 'Nowy Tryb', [ui.row('Tryb', ui.code(dane.name)), ui.row('Kanał', `<#${ch.id}>`), ui.row('Dodał', `<@${i.user.id}>`), '', ui.row('Kursy', ''), `> ${opis(t)}`]);
  }

  if (akcja === 'usunW') {
    const tryby = await lista(i.guild.id);
    return i.reply(
      ui.panel({
        title: 'Usuń Tryb',
        blocks: [ui.quote('**Wybierz** tryb do usunięcia - kanał z cennikiem __zniknie razem z nim__.', e('warn'))],
        rows: [ui.select('cn:usun', 'Wybierz tryb do usunięcia...', tryby.map((t) => ({ label: t.name, value: t.key, emoji: e('dolar') })))],
        ephemeral: true,
        footer: 'Panel Admina',
      }),
    );
  }
  if (akcja === 'usun') {
    const key = i.values?.[0];
    const t = key && (await jeden(i.guild.id, key));
    if (!t) return i.update(ui.forEdit(ui.notice('Tego trybu **już nie ma**.', 'err')));
    await Tryb.deleteOne({ _id: t._id });
    await state.usun(i.guild.id, 'panels', kluczPanelu(key)).catch(() => {});
    const ch = t.channelId && (await i.guild.channels.fetch(t.channelId).catch(() => null));
    if (ch) await ch.delete(`${config.name} – tryb usunięty`).catch(() => {});
    await poZmianie(i.guild);
    await i.update(ui.forEdit(ui.notice(`**Tryb ${ui.code(t.name)} usunięty** razem z kanałem.`, 'ok')));
    return logZmiany(i.guild, i.user, 'Tryb Usunięty', [ui.row('Tryb', ui.code(t.name)), ui.row('Usunął', `<@${i.user.id}>`)]);
  }

  if (akcja === 'odswiez') {
    await i.deferReply({ flags: ui.EPH });
    const nowe = await zapewnij(i.guild);
    const n = await wyslijPanele(i.guild);
    registry.refreshSoon(i.guild, 'calc', 500);
    return i.editReply(ui.forEdit(ui.notice(`**Gotowe!** Panele cenników: ${ui.code(n)}${nowe ? ` • nowe kanały: ${ui.code(nowe)}` : ''}.`, 'ok')));
  }
  return null;
}

// sprzątanie po restarcie: tryb, którego kanał ktoś skasował, wraca przy /setup albo „Wyślij Panele” – tu tylko czyścimy martwe ID
async function onReady(client) {
  for (const gid of state.guildIds()) {
    const guild = client.guilds.cache.get(gid);
    if (!guild) continue;
    for (const t of await lista(gid)) {
      if (!t.channelId) continue;
      const ch = await guild.channels.fetch(t.channelId).catch((err) => (err.code === 10003 || err.status === 404 ? 'brak' : null));
      if (ch === 'brak') await Tryb.updateOne({ _id: t._id }, { $set: { channelId: null } });
    }
  }
}

module.exports = { name: 'cennik', prefix: 'cn', handle, onReady, lista, jeden, zapewnij, wyslijPanele, odswiezWszystkie, widokTrybow, linieKursow, slug };
