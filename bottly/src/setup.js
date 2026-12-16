// /setup: role, kategorie, kanały, uprawnienia i panele – bez dublowania (można odpalać wiele razy).
const { ChannelType, PermissionFlagsBits: P } = require('discord.js');
const config = require('./config');
const state = require('./state');
const symbols = require('./style/symbols');
const registry = require('./panels/registry');
const { LegitCheck } = require('./db/models');

const BOT_ALLOW = [P.ViewChannel, P.SendMessages, P.EmbedLinks, P.AttachFiles, P.ReadMessageHistory, P.ManageMessages, P.ManageChannels, P.UseExternalEmojis];

async function upewnijRole(guild, klucz, { nazwa, emoji, kolor }) {
  const s = state.get(guild.id);
  let rola = s.role[klucz] && guild.roles.cache.get(s.role[klucz]);
  const pelna = symbols.rola(nazwa, emoji);
  if (!rola) rola = guild.roles.cache.find((r) => r.name === pelna) || null;
  let nowa = false;
  if (!rola) {
    rola = await guild.roles.create({ name: pelna, color: kolor, mentionable: klucz === 'obsluga', reason: 'Bottly™ /setup' });
    nowa = true;
  }
  if (s.role[klucz] !== rola.id) await state.set(guild.id, 'role', klucz, rola.id);
  return { rola, nowa };
}

function uprawnienia(guild, dostep) {
  const s = state.get(guild.id);
  const E = guild.roles.everyone.id;
  const S = s.role.obsluga;
  const V = config.weryfikacja.wlaczona ? s.role.zweryfikowany : null;
  const bot = { id: guild.members.me.id, allow: BOT_ALLOW };
  const obsluga = S ? [{ id: S, allow: [P.ViewChannel, P.SendMessages, P.ReadMessageHistory] }] : [];
  switch (dostep) {
    case 'weryfikacja':
      return [{ id: E, allow: [P.ViewChannel, P.ReadMessageHistory], deny: [P.SendMessages, P.AddReactions] }, ...(V ? [{ id: V, deny: [P.ViewChannel] }] : []), ...obsluga, bot];
    case 'lc':
      return V
        ? [{ id: E, deny: [P.ViewChannel, P.SendMessages] }, { id: V, allow: [P.ViewChannel, P.SendMessages, P.ReadMessageHistory], deny: [P.AddReactions, P.CreatePublicThreads] }, ...obsluga, bot]
        : [{ id: E, allow: [P.ViewChannel, P.SendMessages], deny: [P.AddReactions, P.CreatePublicThreads] }, ...obsluga, bot];
    case 'admin':
      return [{ id: E, deny: [P.ViewChannel] }, ...obsluga, bot];
    case 'logi':
      return [{ id: E, deny: [P.ViewChannel] }, ...(S ? [{ id: S, allow: [P.ViewChannel, P.ReadMessageHistory], deny: [P.SendMessages] }] : []), bot];
    case 'tickety':
      return [{ id: E, deny: [P.ViewChannel] }, ...obsluga, bot];
    case 'info':
    default:
      return V
        ? [{ id: E, deny: [P.ViewChannel, P.SendMessages] }, { id: V, allow: [P.ViewChannel, P.ReadMessageHistory], deny: [P.SendMessages, P.AddReactions] }, ...obsluga, bot]
        : [{ id: E, allow: [P.ViewChannel], deny: [P.SendMessages, P.AddReactions] }, ...obsluga, bot];
  }
}

async function upewnijKategorie(guild, klucz, def) {
  const s = state.get(guild.id);
  const nazwa = symbols.kategoria(def.nazwa, def.emoji);
  let kat = s.kategorie[klucz] && guild.channels.cache.get(s.kategorie[klucz]);
  if (!kat) kat = guild.channels.cache.find((c) => c.type === ChannelType.GuildCategory && c.name === nazwa) || null;
  const dostep = klucz === 'tickety' ? 'tickety' : klucz === 'admin' ? 'admin' : 'info';
  const nadpisania = uprawnienia(guild, dostep);
  let nowa = false;
  if (!kat) {
    kat = await guild.channels.create({ name: nazwa, type: ChannelType.GuildCategory, permissionOverwrites: nadpisania, reason: 'Bottly™ /setup' });
    nowa = true;
  } else await kat.permissionOverwrites.set(nadpisania).catch(() => {});
  if (s.kategorie[klucz] !== kat.id) await state.set(guild.id, 'kategorie', klucz, kat.id);
  return { kat, nowa };
}

async function upewnijKanal(guild, klucz, def) {
  const s = state.get(guild.id);
  const licznik = def.licznik ? await LegitCheck.countDocuments({ guildId: guild.id }) : null;
  const nazwa = symbols.kanal(def.nazwa, def.emoji, licznik);
  const baza = symbols.kanal(def.nazwa, def.emoji);
  const parent = s.kategorie[def.kategoria];
  let kanal = s.kanaly[klucz] && guild.channels.cache.get(s.kanaly[klucz]);
  if (!kanal) kanal = guild.channels.cache.find((c) => c.type === ChannelType.GuildText && (c.name === nazwa || c.name === baza || c.name.startsWith(`${baza}・`))) || null;
  const nadpisania = uprawnienia(guild, def.dostep);
  let nowy = false;
  if (!kanal) {
    kanal = await guild.channels.create({ name: nazwa, type: ChannelType.GuildText, parent, permissionOverwrites: nadpisania, reason: 'Bottly™ /setup' });
    nowy = true;
  } else {
    if (parent && kanal.parentId !== parent) await kanal.setParent(parent, { lockPermissions: false }).catch(() => {});
    await kanal.permissionOverwrites.set(nadpisania).catch(() => {});
  }
  if (s.kanaly[klucz] !== kanal.id) await state.set(guild.id, 'kanaly', klucz, kanal.id);
  return { kanal, nowy };
}

/** Pełny setup. Zwraca podsumowanie. */
async function setup(guild, { wykonawca } = {}) {
  await guild.roles.fetch().catch(() => {});
  await guild.channels.fetch().catch(() => {});
  await state.zaladuj(guild.id);
  const wynik = { role: 0, kategorie: 0, kanaly: 0, nowe: 0, panele: 0 };

  for (const [klucz, def] of Object.entries(config.role)) {
    if (klucz === 'zweryfikowany' && !config.weryfikacja.wlaczona) continue;
    const { nowa } = await upewnijRole(guild, klucz, def);
    wynik.role++;
    if (nowa) wynik.nowe++;
  }
  for (const r of config.rangi) {
    const { nowa } = await upewnijRole(guild, `ranga_${r.klucz}`, r);
    wynik.role++;
    if (nowa) wynik.nowe++;
  }
  for (const [klucz, def] of Object.entries(config.kategorie)) {
    const { nowa } = await upewnijKategorie(guild, klucz, def);
    wynik.kategorie++;
    if (nowa) wynik.nowe++;
  }
  for (const [klucz, def] of Object.entries(config.kanaly)) {
    if (def.dostep === 'weryfikacja' && !config.weryfikacja.wlaczona) continue;
    const { nowy } = await upewnijKanal(guild, klucz, def);
    wynik.kanaly++;
    if (nowy) wynik.nowe++;
  }

  // Ten, kto odpala /setup, dostaje Obsługę (żeby pingi i panele działały od razu)
  const obsluga = state.get(guild.id).role.obsluga;
  if (wykonawca && obsluga && !wykonawca.roles.cache.has(obsluga)) await wykonawca.roles.add(obsluga).catch(() => {});
  const zweryf = state.get(guild.id).role.zweryfikowany;
  if (wykonawca && zweryf && !wykonawca.roles.cache.has(zweryf)) await wykonawca.roles.add(zweryf).catch(() => {});

  wynik.panele = await registry.refreshAll(guild, { wyslij: true });
  await state.oznaczSetup(guild.id);
  return wynik;
}

module.exports = { setup, uprawnienia };
