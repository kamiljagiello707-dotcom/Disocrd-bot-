// Atrapy Discorda do testów. Każda wysłana wiadomość przechodzi przez checkPayload (układ + flagi).
const assert = require('node:assert/strict');
const { Collection, MessageFlags, PermissionFlagsBits, ComponentType } = require('discord.js');

const sent = []; // wszystkie wiadomości wysłane przez bota w teście

// Sprawdza zasady twarde dla każdej wiadomości bota.
function checkPayload(payload, { allowNonV2 = false } = {}) {
  if (allowNonV2) return payload;
  assert.ok(!('embeds' in payload), 'wiadomość nie może mieć embedów');
  assert.ok(!('content' in payload), 'wiadomość nie może mieć pola content');
  assert.ok(payload.flags & MessageFlags.IsComponentsV2, 'brak flagi IsComponentsV2');
  assert.ok(payload.allowedMentions && Array.isArray(payload.allowedMentions.parse), 'brak jawnego allowedMentions');
  assert.equal(payload.allowedMentions.parse.length, 0, 'allowedMentions nie może parsować @everyone/@here');
  const json = payload.components.map((c) => (c.toJSON ? c.toJSON() : c));
  const container = json[json.length - 1];
  assert.equal(container.type, ComponentType.Container, 'ostatni komponent musi być kontenerem');
  json.slice(0, -1).forEach((c) => assert.equal(c.type, ComponentType.TextDisplay, 'nad kontenerem mogą być tylko pingi'));
  const items = container.components;
  assert.notEqual(items[0].type, ComponentType.Separator, 'separator nie może być pierwszy');
  assert.notEqual(items.at(-1).type, ComponentType.Separator, 'separator nie może być ostatni');
  items.forEach((c, i) => {
    if (c.type === ComponentType.Separator) {
      assert.notEqual(items[i + 1]?.type, ComponentType.Separator, 'dwa separatory pod rząd');
      assert.equal(c.spacing, 1); assert.equal(c.divider, true);
    }
  });
  assert.ok(items[0].content.startsWith('# ```'), 'pierwszy element to nagłówek');
  assert.ok(items.at(-1).content.startsWith('-# '), 'ostatni element to stopka');
  sent.push(payload);
  return payload;
}

const textOf = (payload) => {
  const out = [];
  const walk = (c) => {
    const j = c.toJSON ? c.toJSON() : c;
    if (j.type === ComponentType.TextDisplay) out.push(j.content);
    (j.components ?? []).forEach(walk);
  };
  payload.components.forEach(walk);
  return out.join('\n');
};

let seq = 1000;
const id = () => String(++seq);

function permSet(names = []) {
  const set = new Set(names.map((n) => PermissionFlagsBits[n]));
  return { has: (flag) => set.has(PermissionFlagsBits.Administrator) || set.has(flag) };
}

function makeRole(guild, name, position) {
  const role = { id: id(), name, position, managed: false, color: 0, comparePositionTo: (r) => position - r.position };
  guild.roles.cache.set(role.id, role);
  return role;
}

function makeUser(name, { bot = false, createdAt = Date.now() - 365 * 86400000 } = {}) {
  return {
    id: id(), username: name, bot, createdAt: new Date(createdAt), tag: name,
    displayAvatarURL: () => `https://cdn.example/${name}.png`,
    dms: [],
    async send(p) { checkPayload(p); this.dms.push(p); return {}; },
  };
}

function makeMember(guild, user, { perms = [], roles = [] } = {}) {
  const cache = new Collection(roles.map((r) => [r.id, r]));
  const member = {
    id: user.id, user, guild, displayName: user.username,
    get client() { return guild.client; },
    permissions: permSet(perms),
    roles: {
      cache,
      get highest() { return [...cache.values()].sort((a, b) => b.position - a.position)[0] ?? guild.roles.everyone; },
      async add(r) { const role = guild.roles.cache.get(r.id ?? r); cache.set(role.id, role); },
      async remove(r) { cache.delete(r.id ?? r); },
    },
  };
  guild.members.cache.set(user.id, member);
  return member;
}

function makeChannel(guild, name, { botPerms } = {}) {
  const channel = {
    id: id(), name, guild, client: guild.client, messages: { list: [], async fetch(arg) {
      if (typeof arg === 'string') return channel.messages.list.find((m) => m.id === arg) ?? null;
      return new Collection();
    } },
    sent: [], overwrites: new Map(), deleted: false,
    isTextBased: () => true,
    permissionsFor: () => permSet(botPerms ?? guild.botPerms),
    async send(p) {
      checkPayload(p);
      const msg = makeMessage(channel, p);
      channel.sent.push(p); channel.messages.list.push(msg);
      return msg;
    },
    permissionOverwrites: {
      async edit(uid, perms) { channel.overwrites.set(uid, perms); },
      async delete(uid) { channel.overwrites.delete(uid); },
    },
    async delete() { channel.deleted = true; guild.channels.cache.delete(channel.id); },
    async setName(n) { channel.name = n; },
  };
  guild.channels.cache.set(channel.id, channel);
  return channel;
}

function makeMessage(channel, payload) {
  const msg = {
    id: id(), channel, payload, attachments: new Collection(), edits: [],
    async edit(p) { checkPayload(p); msg.edits.push(p); msg.payload = p; return msg; },
    async delete() { msg.deleted = true; },
  };
  return msg;
}

function makeGuild({ name = 'Moja Społeczność', botPerms = ['ManageChannels', 'ManageRoles', 'ViewChannel', 'SendMessages'], botPosition = 50 } = {}) {
  const guild = { id: id(), name, botPerms, memberCount: 1234, roles: { cache: new Collection() }, members: { cache: new Collection() }, channels: { cache: new Collection() }, invites: { list: new Collection(), async fetch() { return guild.invites.list; } }, iconURL: () => null };
  const everyone = { id: guild.id, name: '@everyone', position: 0, managed: false, comparePositionTo: (r) => -r.position };
  guild.roles.cache.set(everyone.id, everyone);
  guild.roles.everyone = everyone;

  const client = {
    user: { id: 'bot' },
    users: { cache: new Collection(), async fetch(uid) { return client.users.cache.get(uid); } },
    guilds: { cache: new Collection([[guild.id, guild]]) },
    channels: { async fetch(cid) { return guild.channels.cache.get(cid) ?? null; } },
    async fetchInvite() { return { guild: { name: 'Serwer partnera' }, memberCount: 321 }; },
  };
  guild.client = client;

  const botRole = makeRole(guild, 'Bot', botPosition);
  const botUser = makeUser('Bot', { bot: true });
  botUser.id = 'bot';
  const me = makeMember(guild, botUser, { roles: [botRole] });
  Object.defineProperty(me, 'permissions', { get: () => permSet(guild.botPerms) });
  guild.members.me = me;

  guild.channels.create = async (opts) => {
    const ch = makeChannel(guild, opts.name);
    ch.options = opts;
    return ch;
  };
  guild.channels.fetch = async (cid) => guild.channels.cache.get(cid) ?? null;
  return guild;
}

function fieldsOf({ text = {}, users = {}, selects = {} } = {}) {
  return {
    getTextInputValue: (k) => text[k] ?? '',
    getSelectedUsers: (k) => (users[k] ? new Collection([[users[k].id, users[k]]]) : null),
    getStringSelectValues: (k) => selects[k] ?? [],
  };
}

// Interakcja: przycisk / menu / formularz.
function makeInteraction({ guild, member, customId, values, fields, channel, message, kind = 'component' }) {
  const i = {
    customId, values, guild, member, user: member.user, client: guild.client,
    channel, channelId: channel?.id, message,
    fields: fields ? fieldsOf(fields) : undefined,
    replied: false, deferred: false, responses: [], modal: null, updates: [],
    inGuild: () => true,
    isChatInputCommand: () => false,
    isMessageComponent: () => kind === 'component',
    isModalSubmit: () => kind === 'modal',
    async reply(p) { assert.ok(!i.replied && !i.deferred, 'podwójna odpowiedź na interakcję'); checkPayload(p); i.replied = true; i.responses.push({ type: 'reply', p }); },
    async deferReply(o) { assert.ok(!i.replied && !i.deferred, 'podwójna odpowiedź'); i.deferred = true; i.responses.push({ type: 'defer', o }); },
    async editReply(p) { checkPayload(p); i.responses.push({ type: 'editReply', p }); },
    async followUp(p) { checkPayload(p); i.responses.push({ type: 'followUp', p }); },
    async update(p) { assert.ok(!i.replied && !i.deferred, 'podwójna odpowiedź'); checkPayload(p); i.replied = true; i.updates.push(p); },
    async showModal(m) { assert.ok(!i.replied && !i.deferred, 'modal po odpowiedzi'); i.replied = true; i.modal = m.toJSON(); },
  };
  return i;
}

// Wiadomość użytkownika (dla zdarzenia messageCreate).
function makeUserMessage({ guild, member, channel, content }) {
  return {
    id: id(), guild, member, author: member.user, channel, channelId: channel.id, content, client: guild.client,
    reactions: [], deleted: false,
    async react(e) { this.reactions.push(e); },
    async delete() { this.deleted = true; },
  };
}

// Ostatnia wiadomość wysłana jako odpowiedź (reply / editReply / followUp).
const lastResponse = (i) => [...i.responses].reverse().find((r) => r.p)?.p;
const isEphemeral = (p) => Boolean(p.flags & MessageFlags.Ephemeral);

module.exports = { makeUserMessage, checkPayload, textOf, makeGuild, makeRole, makeUser, makeMember, makeChannel, makeMessage, makeInteraction, lastResponse, isEphemeral, sent };
