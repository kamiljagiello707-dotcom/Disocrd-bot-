// 🧨 Anatrade™︲CENNIKI: kanał + panel na każdy tryb, wygląd 1:1 jak na wzorze:
//   [Anatrade × CENNIK]  →  ❤️ ヽ Anarchia Lifesteal  →  „10 500$ - 1 PLN ➜ jeżeli mniej niż 100 PLN”  →  minimalna kwota  →  baner  →  stopka
// Ceny siedzą w bazie i zmienia je właściciel w Panelu Ownera (modules/owner.js) – panel przemalowuje się sam, a tickety liczą po nowym kursie.
const { ChannelType, ContainerBuilder, MediaGalleryBuilder, MediaGalleryItemBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const registry = require('../panels/registry.js');
const kasa = require('../services/kasa.js');
const { SYM, channelName, brandText, bezOgonkow } = require('../style/symbols.js');
const { Price, Guild } = require('../db/models');

const { e } = ui;
const TX = config.texts.cennik;
const kluczPanelu = (key) => `cennik:${key}`;

// ───────────── odczyt ─────────────
const lista = (guildId, filtr = {}) => Price.find({ guildId, ...filtr }).sort({ order: 1, createdAt: 1 }).lean();
const jeden = (guildId, key) => Price.findOne({ guildId, key: String(key || '') }).lean();
// co da się teraz kupić: kaska po kursie albo listy pozycji
const dostepne = async (guildId, kind) => (await lista(guildId, { kind, soldOut: false })).filter((p) => (kind === 'kurs' ? p.tiers.length : p.items.length));

// ───────────── wygląd cennika ─────────────
// „**10 500$** - 1 PLN ➜ __jeżeli mniej niż__ **100 PLN**.”
function linieKursow(p) {
  const [zwykly, wiekszy] = kasa.progi(p);
  const kurs = (x) => `> **${kasa.pelna(x.kurs)}** - ${kasa.pln(100)}`;
  if (!wiekszy) return [`${kurs(zwykly)}.`];
  const od = `**${kasa.pln(wiekszy.odGr)}**`;
  return [`${kurs(zwykly)} ${e('strzalka')} ${TX.below} ${od}.`, `${kurs(wiekszy)} ${e('strzalka')} ${TX.above} ${od}.`];
}
const liniePozycji = (p) => p.items.map((x) => `> **${x.name}** ${e('strzalka')} **${kasa.pln(x.priceGr)}**`);

function tresc(p) {
  const kurs = p.kind === 'kurs';
  const linie = kurs ? linieKursow(p) : liniePozycji(p);
  const dol = kurs ? (p.minGr ? ui.fill(TX.min, { min: kasa.pln(p.minGr) }) : null) : p.items.length ? TX.list : null;
  return [...linie, ...(p.soldOut ? ['', ui.quote(kurs ? TX.soldOut : TX.soldOutList, e('nie'))] : []), ...(dol ? ['', ui.cta(dol, e('metki'))] : [])].join('\n');
}

async function panelCennika(guild, key) {
  const p = await jeden(guild.id, key);
  const c = new ContainerBuilder().setAccentColor(config.color);
  c.addTextDisplayComponents(ui.text(`\`\`\`${ui.S('💸')}${config.brandHeader} ${SYM.times} ${TX.title}\`\`\``));
  c.addSeparatorComponents(ui.divider());
  c.addTextDisplayComponents(ui.text(p ? `## ${e(p.icon)} ヽ ${p.name}\n${tresc(p)}` : ui.quote('Tego cennika **już nie ma**.', e('nie'))));
  const b = p && (ui.bannerOf(`cennik-${p.key}`) || ui.bannerOf('cennik'));
  if (b) {
    c.addSeparatorComponents(ui.divider());
    c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(b.url)));
  }
  c.addSeparatorComponents(ui.divider());
  c.addTextDisplayComponents(ui.text(`-# ${e('logo')} • ${brandText()}${SYM.tm} ${SYM.copy} ${ui.rok()}`));
  return { components: [c], files: b?.file ? [b.file] : [], flags: ui.V2, allowedMentions: { parse: [] } };
}
registry.registerPrefix('cennik', panelCennika);

// ───────────── kanały cenników ─────────────
async function kanalCennika(guild, p) {
  const parent = ids.categoryId(guild.id, 'catCennik') || null;
  const nazwa = channelName(p.emoji, p.name);
  let ch = p.channelId && (await guild.channels.fetch(p.channelId).catch(() => null));
  if (!ch) {
    // kanał o tej nazwie bierzemy tylko, gdy nie należy do innego cennika („Anarchia BoxPvP” i „Anarchia-BoxPvP” dają tę samą nazwę)
    const zajete = new Set((await lista(guild.id, { key: { $ne: p.key } })).map((x) => x.channelId));
    ch = guild.channels.cache.find((c) => c.type === ChannelType.GuildText && c.name === nazwa && c.parentId === parent && !zajete.has(c.id));
  }
  const perms = require('../setup.js').uprawnienia(guild, 'public', state.get(guild.id).roles, guild.client.user.id);
  const nowy = !ch;
  if (nowy) ch = await guild.channels.create({ name: nazwa, type: ChannelType.GuildText, parent: parent || undefined, permissionOverwrites: perms, reason: `${config.name} – cennik` });
  else {
    if (parent && ch.parentId !== parent) await ch.setParent(parent, { lockPermissions: false }).catch(() => {});
    await ch.permissionOverwrites.set(perms, `${config.name} – cennik`).catch((err) => console.error(`⚠️ Uprawnienia cennika ${p.key}:`, err.message));
  }
  if (p.channelId !== ch.id) await Price.updateOne({ _id: p._id }, { channelId: ch.id });
  return { ch, nowy };
}

// /setup: cenniki z configu → baza (tylko za pierwszym razem), kanał na każdy cennik → ile nowych kanałów
async function zapewnij(guild) {
  const g = await Guild.findOne({ guildId: guild.id }, { cennikSeeded: 1 }).lean();
  if (!g?.cennikSeeded) {
    for (const [order, d] of config.cennik.list.entries()) {
      const cena = d.kind === 'lista' ? { items: d.items.map((x) => ({ name: x.name, priceGr: Math.round(x.price * 100) })) } : { tiers: progi(d.rate, d.big, (d.bigFrom || 0) * 100), minGr: Math.round((d.min || 0) * 100) };
      await Price.updateOne({ guildId: guild.id, key: d.key }, { $setOnInsert: { name: d.name, icon: d.icon, emoji: d.emoji, kind: d.kind, order, ...cena } }, { upsert: true, runValidators: true });
    }
    await Guild.updateOne({ guildId: guild.id }, { cennikSeeded: true }, { upsert: true });
  }
  let nowe = 0;
  for (const p of await lista(guild.id)) if ((await kanalCennika(guild, p)).nowy) nowe += 1;
  return nowe;
}
const progi = (kurs, duzy, odGr) => [{ odGr: 0, kurs }, ...(duzy ? [{ odGr, kurs: duzy }] : [])];

async function wyslijPanele(guild) {
  let n = 0;
  for (const p of await lista(guild.id)) {
    const ch = p.channelId && (await guild.channels.fetch(p.channelId).catch(() => null));
    if (ch && (await registry.sendPanel(ch, kluczPanelu(p.key)).catch((err) => console.error(`⚠️ Cennik ${p.key}:`, err.message)))) n += 1;
  }
  return n;
}

// ───────────── zmiany (woła je Panel Ownera) ─────────────
// cennik przemalowuje się od razu, a zaraz po nim Panel Ownera (nazwy w menu)
async function poZmianie(guild, key) {
  if (key) await registry.refresh(guild, kluczPanelu(key));
  await registry.refresh(guild, 'owner');
}
async function zmien(guild, p, dane, byId) {
  const nowy = await Price.findOneAndUpdate({ _id: p._id }, { $set: { ...dane, updatedBy: byId } }, { new: true, runValidators: true }).lean();
  if (nowy) await poZmianie(guild, p.key);
  return nowy;
}
const slug = (s) => bezOgonkow(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 20).replace(/^-+|-+$/g, '');
async function dodaj(guild, dane, byId) {
  const baza = slug(dane.name).length >= 2 ? slug(dane.name) : 'tryb';
  let key = baza;
  for (let n = 2; await Price.exists({ guildId: guild.id, key }); n += 1) key = `${baza}-${n}`;
  const ostatni = await Price.findOne({ guildId: guild.id }).sort({ order: -1 }).lean();
  const p = await Price.create({ guildId: guild.id, key, ...dane, order: (ostatni?.order ?? -1) + 1, updatedBy: byId });
  try {
    const { ch } = await kanalCennika(guild, p.toObject());
    await registry.sendPanel(ch, kluczPanelu(key));
    await poZmianie(guild);
    return { p, ch };
  } catch (err) {
    await Price.deleteOne({ _id: p._id }); // bez kanału cennik nie ma sensu – można spróbować jeszcze raz
    throw err;
  }
}
async function usun(guild, p) {
  await Price.deleteOne({ _id: p._id });
  await state.usun(guild.id, 'panels', kluczPanelu(p.key));
  const ch = p.channelId && (await guild.channels.fetch(p.channelId).catch(() => null));
  if (ch) await ch.delete(`${config.name} – cennik usunięty`).catch((err) => console.error(`⚠️ Kanał cennika ${p.key}:`, err.message));
  await poZmianie(guild);
}

// ───────────── sprzątanie: kanał cennika skasowany ręcznie → /setup zrobi nowy ─────────────
async function kanalZniknal(guildId, p) {
  await Price.updateOne({ _id: p._id }, { channelId: null });
  if (state.get(guildId).panels[kluczPanelu(p.key)]) await state.usun(guildId, 'panels', kluczPanelu(p.key));
}
async function channelDelete(ch) {
  const p = ch.guild && (await Price.findOne({ guildId: ch.guild.id, channelId: ch.id }).lean());
  if (p) await kanalZniknal(ch.guild.id, p);
}
async function onReady(client) {
  for (const gid of state.guildIds()) {
    const guild = client.guilds.cache.get(gid);
    if (!guild) continue;
    for (const p of await lista(gid, { channelId: { $ne: null } })) {
      const ch = await guild.channels.fetch(p.channelId).catch((err) => (err.code === 10003 || err.status === 404 ? 'brak' : null));
      if (ch === 'brak') await kanalZniknal(gid, p);
    }
  }
}

module.exports = { name: 'cennik', onReady, events: { channelDelete }, lista, jeden, dostepne, zapewnij, wyslijPanele, zmien, dodaj, usun, progi };
