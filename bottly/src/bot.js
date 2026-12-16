// Serce bota: ładowanie modułów i komend, router interakcji, zdarzenia, tick co minutę, status.
const fs = require('fs');
const path = require('path');
const { ActivityType, Events } = require('discord.js');
const config = require('./config');
const ui = require('./style/ui');
const state = require('./state');
const emojis = require('./emojis');
const registry = require('./panels/registry');
const sticky = require('./services/sticky');
const liczniki = require('./services/liczniki');
const { Ticket, LegitCheck } = require('./db/models');

const moduly = [];
const komendy = new Map();
const timery = [];

function zaladujModuly() {
  if (moduly.length) return { moduly, komendy };
  const dir = path.join(__dirname, 'modules');
  for (const plik of fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort()) moduly.push(require(path.join(dir, plik)));
  const cdir = path.join(__dirname, 'commands');
  for (const plik of fs.readdirSync(cdir).filter((f) => f.endsWith('.js'))) {
    const k = require(path.join(cdir, plik));
    komendy.set(k.data.name, k);
  }
  return { moduly, komendy };
}

async function bladInterakcji(i, err) {
  console.error(`[router] ${i.customId || i.commandName}:`, err);
  const p = ui.notice(config.teksty.odp.blad, 'err');
  try {
    if (i.deferred || i.replied) await i.followUp(p);
    else await i.reply(p);
  } catch {
    /* interakcja wygasła */
  }
}

/** Router: customId = 'prefix:akcja:arg' → moduł z tym prefiksem. */
async function obsluzInterakcje(i) {
  try {
    if (i.isChatInputCommand?.()) {
      const k = komendy.get(i.commandName);
      if (k && i.inGuild()) await k.execute(i);
      return;
    }
    if (!i.customId) return;
    const prefix = i.customId.split(':')[0];
    if (!i.guild && prefix !== 'oc') return; // z PV obsługujemy tylko oceny
    const mod = moduly.find((m) => m.prefix === prefix && m.handle);
    if (mod) await mod.handle(i);
  } catch (err) {
    await bladInterakcji(i, err);
  }
}

function podlaczZdarzenia(client) {
  client.on(Events.InteractionCreate, obsluzInterakcje);
  const zdarzenia = new Map();
  for (const m of moduly) for (const [nazwa, fn] of Object.entries(m.events || {})) zdarzenia.set(nazwa, [...(zdarzenia.get(nazwa) || []), [m.name, fn]]);
  for (const [nazwa, lista] of zdarzenia) {
    client.on(nazwa, async (...args) => {
      for (const [mod, fn] of lista) {
        try {
          await fn(...args);
        } catch (err) {
          console.error(`[${mod}] ${nazwa}:`, err);
        }
      }
    });
  }
  client.on(Events.GuildCreate, async (guild) => {
    await state.zaladuj(guild.id);
    await zarejestrujKomendy(client, guild).catch((err) => console.warn(`[komendy] ${guild.id}: ${err.message}`));
  });
}

async function zarejestrujKomendy(client, tylko) {
  const dane = [...komendy.values()].map((k) => k.data.toJSON());
  const gid = process.env.GUILD_ID;
  const gildie = tylko ? [tylko] : gid ? [client.guilds.cache.get(gid)].filter(Boolean) : [...client.guilds.cache.values()];
  for (const g of gildie) {
    if (gid && g.id !== gid) continue;
    await g.commands.set(dane);
  }
  console.log(`[komendy] zarejestrowane na ${gildie.length} serwerach`);
}

let tickTrwa = false;
async function tick(client) {
  if (tickTrwa) return;
  tickTrwa = true;
  try {
    for (const guild of client.guilds.cache.values()) {
      for (const m of moduly) {
        if (!m.tick) continue;
        try {
          await m.tick(guild);
        } catch (err) {
          console.error(`[${m.name}] tick:`, err);
        }
      }
    }
  } finally {
    tickTrwa = false;
  }
}

let statusNr = 0;
async function ustawStatus(client) {
  try {
    const gildie = [...client.guilds.cache.keys()];
    const otwarte = await Ticket.countDocuments({ guildId: { $in: gildie }, status: 'otwarty' });
    const lc = await LegitCheck.countDocuments({ guildId: { $in: gildie } });
    const wzory = config.marka.status;
    const tekst = wzory[statusNr++ % wzory.length].replace('{otwarte}', otwarte).replace('{lc}', lc);
    client.user.setPresence({ activities: [{ name: tekst, state: tekst, type: ActivityType.Custom }], status: 'online' });
  } catch (err) {
    console.warn(`[status] ${err.message}`);
  }
}

async function poStarcie(client) {
  console.log(`[bot] zalogowano jako ${client.user.tag}`);
  await emojis.sync(client);
  for (const guild of client.guilds.cache.values()) await state.zaladuj(guild.id);
  await zarejestrujKomendy(client).catch((err) => console.warn(`[komendy] ${err.message}`));
  for (const m of moduly) {
    if (!m.onReady) continue;
    try {
      await m.onReady(client);
    } catch (err) {
      console.error(`[${m.name}] onReady:`, err);
    }
  }
  // po restarcie panele dostają świeże teksty i emotki (edycja, bez dublowania)
  for (const guild of client.guilds.cache.values()) if (state.get(guild.id).setupAt) await registry.refreshAll(guild);
  await ustawStatus(client);
  timery.push(setInterval(() => tick(client), 60e3));
  timery.push(setInterval(() => ustawStatus(client), 45e3));
  setTimeout(() => tick(client), 5000);
}

function stop() {
  for (const t of timery) clearInterval(t);
  registry.stop();
  sticky.stop();
  liczniki.stop();
}

module.exports = { zaladujModuly, obsluzInterakcje, podlaczZdarzenia, poStarcie, tick, stop, moduly, komendy };
