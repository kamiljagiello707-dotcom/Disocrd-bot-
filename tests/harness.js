// Wspólny start testów: baza w pamięci, atrapa serwera, pomocniki interakcji
const path = require('path');
const ROOT = path.join(__dirname, '..');
process.chdir(ROOT);
process.env.TIMEZONE = 'Europe/Warsaw';
process.env.AUTO_DEPLOY_COMMANDS = 'false';
process.env.DATA_ENCRYPTION_KEY = 'test-key-123456789-abcdefghijklmnop';

const { MongoMemoryReplSet } = require('mongodb-memory-server');
const M = require('./mock');
const { PermissionFlagsBits } = require('discord.js');

const R = (p) => require(path.join(ROOT, 'src', p));

const results = { pass: 0, fail: 0, failures: [] };
const errors = [];
const origError = console.error;
console.error = (...a) => {
  errors.push(a.map((x) => (x instanceof Error ? x.stack : String(x))).join(' '));
  if (process.env.VERBOSE) origError(...a);
};
const origWarn = console.warn;
console.warn = (...a) => {
  if (process.env.VERBOSE) origWarn(...a);
};
const origLog = console.log;
console.log = (...a) => {
  if (process.env.VERBOSE) origLog(...a);
};
const out = (...a) => origLog(...a);

function expect(cond, label, extra = '') {
  if (cond) results.pass++;
  else {
    results.fail++;
    results.failures.push(label + (extra ? ` :: ${String(extra).slice(0, 600)}` : ''));
    out(`  ✗ ${label}${extra ? ` :: ${String(extra).slice(0, 600)}` : ''}`);
  }
  return cond;
}

const UNEXPECTED = 'nieoczekiwany błąd';

async function start() {
  const { MongoMemoryServer } = require('mongodb-memory-server');
  const repl = process.env.STANDALONE ? await MongoMemoryServer.create() : await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
  process.env.MONGODB_URI = repl.getUri('exchange');
  await R('database/connect').connectDatabase(process.env.MONGODB_URI, { attempts: 1 });

  const client = new M.FakeClient();
  const guild = new M.FakeGuild(client, { name: 'Winter Exchange' });
  client.guilds.cache.set(guild.id, guild);
  process.env.GUILD_ID = guild.id;
  const botMember = guild.addMember(client.user, { admin: true });
  guild.members.me = botMember;

  const mk = (username, opts = {}) => {
    const u = new M.FakeUser(client, { username, ageDays: opts.ageDays ?? 365 });
    guild.addMember(u, opts);
    return u;
  };
  const users = {
    owner: mk('owner', { admin: true }),
    staff: mk('staff'),
    mm: mk('middle'),
    support: mk('support'),
    c1: mk('client1'),
    c2: mk('client2'),
    c3: mk('client3'),
  };
  guild.ownerId = users.owner.id;

  client.commands = R('handlers/commandHandler').loadCommands();
  client.components = R('handlers/componentHandler').loadComponents();
  const { route } = R('interactions/router');

  const general = await guild.channels.create({ name: 'general' });

  async function run(i) {
    const before = errors.length;
    await route(i, client);
    const newErrors = errors.slice(before).filter((e) => !/Opis bota|Indeksy/.test(e));
    i.errors = newErrors;
    i.unexpected = i.text().includes(UNEXPECTED) || newErrors.some((e) => /Błąd interakcji/.test(e));
    return i;
  }

  const H = {
    client,
    guild,
    users,
    general,
    async cmd(user, commandName, { sub = null, group = null, channel = general, ...values } = {}) {
      const i = new M.FakeInteraction(client, { kind: 'command', user, guild, channel, commandName, options: new M.Options({ sub, group, values, resolved: { guild } }) });
      return run(i);
    },
    async auto(user, commandName, { sub = null, group = null, focused, ...values } = {}) {
      const i = new M.FakeInteraction(client, { kind: 'autocomplete', user, guild, channel: general, commandName, options: new M.Options({ sub, group, values, focused }) });
      return run(i);
    },
    async button(user, customId, message, { channel, dm = false } = {}) {
      const ch = channel || message?.channel || general;
      const i = new M.FakeInteraction(client, { kind: 'button', user, guild: dm ? null : guild, channel: ch, customId, message, fromMessage: true });
      return run(i);
    },
    async select(user, customId, values, message, { channel } = {}) {
      const i = new M.FakeInteraction(client, { kind: 'select', user, guild, channel: channel || message?.channel || general, customId, values, message, fromMessage: true });
      return run(i);
    },
    async modal(user, customId, fields, { message = null, channel, dm = false } = {}) {
      const i = new M.FakeInteraction(client, { kind: 'modal', user, guild: dm ? null : guild, channel: channel || message?.channel || general, customId, fields, message, fromMessage: !!message });
      return run(i);
    },
    /** customId przycisku / menu w wiadomości, zaczynające się od prefiksu */
    findId(message, prefix) {
      for (const r of message?.components || []) for (const c of r.components || []) if (c.custom_id?.startsWith(prefix)) return c.custom_id;
      return null;
    },
    ids(message) {
      return (message?.components || []).flatMap((r) => r.components.map((c) => c.custom_id || c.url));
    },
    cfg: (fresh = true) => R('database/guildConfig').getConfig(guild.id, { fresh }),
    channel: async (key) => guild.channels.cache.get((await H.cfg()).channels[key]),
    lastMsg(ch) {
      return [...ch.messages.cache.values()].pop();
    },
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  };

  return { H, R, M, repl, expect, results, errors, out, PermissionFlagsBits };
}

module.exports = { start };
