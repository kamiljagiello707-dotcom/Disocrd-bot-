// Atrapa Discorda do testów bota (bez sieci)
const { Collection, ChannelType, PermissionFlagsBits } = require('discord.js');

let seq = 100000000000000000n;
const sid = () => String(++seq);
const json = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));

class ApiError extends Error {
  constructor(code, msg) {
    super(msg);
    this.code = code;
  }
}

const log = { dms: [], sent: [], errors: [], violations: [] };

/** Sprawdza limity Discord API dla wiadomości (to, co prawdziwy Discord odrzuciłby błędem 400). */
function validatePayload(p, where) {
  if (!p || typeof p !== 'object') return;
  const j = json(p);
  const v = (m) => log.violations.push(`${where}: ${m}`);
  if (j.content && j.content.length > 2000) v('content > 2000');
  const embeds = j.embeds || [];
  if (embeds.length > 10) v('embeds > 10');
  for (const e of embeds) {
    let total = 0;
    if (e.title) (total += e.title.length) > 0 && e.title.length > 256 && v(`title > 256: ${e.title.slice(0, 40)}`);
    if (e.description) (total += e.description.length) && e.description.length > 4096 && v('description > 4096');
    if ((e.fields || []).length > 25) v('fields > 25');
    for (const f of e.fields || []) {
      total += (f.name || '').length + (f.value || '').length;
      if (!f.name || f.name.length > 256) v(`field name invalid: ${String(f.name).slice(0, 40)}`);
      if (!f.value || f.value.length > 1024) v(`field value invalid (${(f.value || '').length}): ${String(f.name).slice(0, 40)}`);
    }
    if (e.footer?.text) (total += e.footer.text.length) && e.footer.text.length > 2048 && v('footer > 2048');
    if (total > 6000) v(`embed total > 6000 (${total})`);
    if (!e.title && !e.description && !(e.fields || []).length && !e.image) v('empty embed');
  }
  const rows = j.components || [];
  if (rows.length > 5) v(`rows > 5 (${rows.length})`);
  for (const r of rows) {
    const cs = r.components || [];
    if (!cs.length) v('empty action row');
    if (cs.length > 5) v('row > 5 components');
    const hasSelect = cs.some((c) => c.type >= 3 && c.type <= 8);
    if (hasSelect && cs.length > 1) v('select must be alone in row');
    for (const c of cs) {
      if (c.custom_id && c.custom_id.length > 100) v(`custom_id > 100: ${c.custom_id}`);
      if (c.label && c.label.length > 80) v(`label > 80: ${c.label}`);
      if (c.type === 2 && !c.custom_id && !c.url) v('button without id/url');
      if (c.type === 3) {
        if (!c.options?.length || c.options.length > 25) v(`select options ${c.options?.length}`);
        const vals = new Set();
        for (const o of c.options || []) {
          if (vals.has(o.value)) v(`duplicate select value ${o.value}`);
          vals.add(o.value);
          if (o.label.length > 100 || (o.description || '').length > 100) v('select option too long');
        }
        if ((c.max_values || 1) > c.options.length) v('max_values > options');
      }
    }
  }
  const ids = rows.flatMap((r) => (r.components || []).map((c) => c.custom_id).filter(Boolean));
  if (new Set(ids).size !== ids.length) v(`duplicate custom_id: ${ids.join(',')}`);
}
function validateModal(m) {
  const j = json(m);
  const v = (x) => log.violations.push(`modal ${j.custom_id}: ${x}`);
  if (j.custom_id.length > 100) v('custom_id > 100');
  if (!j.title || j.title.length > 45) v('title');
  const comps = j.components || [];
  if (!comps.length || comps.length > 5) v(`components ${comps.length}`);
  for (const c of comps) {
    if (c.label && c.label.length > 45) v(`label > 45: ${c.label}`);
    if (c.description && c.description.length > 100) v('description > 100');
    const inner = c.component || {};
    if (inner.placeholder && inner.placeholder.length > 100) v('placeholder > 100');
    if (inner.value && inner.max_length && inner.value.length > inner.max_length) v(`value > max_length (${inner.custom_id})`);
    if (inner.options && (inner.options.length < 1 || inner.options.length > 25)) v('options count');
  }
}

function toComponents(comps) {
  return (json(comps) || []).map((r) => ({
    type: r.type,
    components: (r.components || []).map((c) => ({ ...c, customId: c.custom_id, options: c.options })),
  }));
}

class FakeUser {
  constructor(client, { id = sid(), username, bot = false, ageDays = 365 } = {}) {
    Object.assign(this, { client, id, username, bot, globalName: username, tag: `${username}#0001` });
    this.createdTimestamp = Date.now() - ageDays * 86400000;
    this.dms = [];
  }
  displayAvatarURL() {
    return `https://cdn.example/${this.id}.png`;
  }
  async send(payload) {
    if (this.closedDMs) throw new ApiError(50007, 'Cannot send messages to this user');
    const ch = this.client.dmChannel(this);
    const m = await ch.send(payload);
    this.dms.push(m);
    log.dms.push({ to: this.id, m });
    return m;
  }
  toString() {
    return `<@${this.id}>`;
  }
}

class FakeMessage {
  constructor(channel, payload, author) {
    this.id = sid();
    this.channel = channel;
    this.channelId = channel.id;
    this.guild = channel.guild || null;
    this.guildId = channel.guild?.id || null;
    this.author = author;
    this.member = this.guild?.members.cache.get(author.id) || null;
    this.createdTimestamp = Date.now();
    this.createdAt = new Date();
    this.reactions = { cache: new Collection() };
    this.attachments = new Collection();
    this.deleted = false;
    this.partial = false;
    this._apply(typeof payload === 'string' ? { content: payload } : payload);
  }
  _apply(p) {
    validatePayload(p, `msg#${this.channel?.name}`);
    if ('content' in p) this.content = p.content;
    if ('embeds' in p) this.embeds = json(p.embeds) || [];
    if ('components' in p) this.components = toComponents(p.components);
    if (p.files) this.files = p.files;
    this.embeds ||= [];
    this.components ||= [];
    this.content ||= '';
  }
  get url() {
    return `https://discord.com/channels/${this.guildId || '@me'}/${this.channelId}/${this.id}`;
  }
  inGuild() {
    return !!this.guild;
  }
  async edit(p) {
    if (this.deleted) throw new ApiError(10008, 'Unknown Message');
    this._apply(p);
    return this;
  }
  async delete() {
    if (this.deleted) throw new ApiError(10008, 'Unknown Message');
    this.deleted = true;
    this.channel.messages.cache.delete(this.id);
    return this;
  }
  async fetch() {
    if (this.deleted) throw new ApiError(10008, 'Unknown Message');
    return this;
  }
  async react(emoji) {
    const key = /^<a?:\w+:(\d+)>$/.exec(emoji)?.[1] || emoji;
    const r = this.reactions.cache.get(key) || { emoji: { id: /^\d+$/.test(key) ? key : null, name: key }, count: 0, me: false, message: this };
    r.count++;
    r.me = true;
    this.reactions.cache.set(key, r);
  }
}

class FakeChannel {
  constructor(guild, { id = sid(), name, type = ChannelType.GuildText, parent = null, topic = '', permissionOverwrites = [] }) {
    Object.assign(this, { guild, id, name, type, parentId: parent, topic });
    this.client = guild?.client;
    this.overwrites = new Map((permissionOverwrites || []).map((o) => [o.id, o]));
    const self = this;
    this.permissionOverwrites = {
      async edit(id, perms) {
        self.overwrites.set(typeof id === 'string' ? id : id.id, { id, perms });
      },
      async delete(id) {
        self.overwrites.delete(typeof id === 'string' ? id : id.id);
      },
      cache: self.overwrites,
    };
    this.messages = {
      cache: new Collection(),
      async fetch(arg) {
        if (typeof arg === 'string') {
          const m = self.messages.cache.get(arg);
          if (!m) throw new ApiError(10008, 'Unknown Message');
          return m;
        }
        const all = [...self.messages.cache.values()].sort((a, b) => (BigInt(b.id) > BigInt(a.id) ? 1 : -1));
        const before = arg?.before ? all.filter((m) => BigInt(m.id) < BigInt(arg.before)) : all;
        return new Collection(before.slice(0, arg?.limit || 50).map((m) => [m.id, m]));
      },
    };
    this.deleted = false;
  }
  isTextBased() {
    return this.type !== ChannelType.GuildCategory;
  }
  isDMBased() {
    return this.type === ChannelType.DM;
  }
  get url() {
    return `https://discord.com/channels/${this.guild?.id || '@me'}/${this.id}`;
  }
  async send(payload) {
    if (this.deleted) throw new ApiError(10003, 'Unknown Channel');
    if (this.type === ChannelType.GuildCategory) throw new Error('cannot send to category');
    const m = new FakeMessage(this, payload, this.client.user);
    this.messages.cache.set(m.id, m);
    log.sent.push(m);
    return m;
  }
  async delete() {
    this.deleted = true;
    this.guild?.channels.cache.delete(this.id);
  }
  async setName(n) {
    this.name = n;
    return this;
  }
  async setParent(p) {
    this.parentId = p;
    return this;
  }
  async edit(o) {
    Object.assign(this, o);
    return this;
  }
  toString() {
    return `<#${this.id}>`;
  }
}

class FakeMember {
  constructor(guild, user, { roles = [], admin = false } = {}) {
    Object.assign(this, { guild, user, id: user.id, displayName: user.username, displayHexColor: '#38bdf8' });
    this.roles = {
      cache: new Collection(roles.map((r) => [r, guild.roles.cache.get(r) || { id: r }])),
      add: async (r) => {
        for (const x of [].concat(r)) {
          const id = typeof x === 'string' ? x : x.id;
          this.roles.cache.set(id, guild.roles.cache.get(id) || { id });
        }
      },
      remove: async (r) => {
        for (const x of [].concat(r)) this.roles.cache.delete(typeof x === 'string' ? x : x.id);
      },
    };
    this.permissions = { has: (flag) => admin || (flag !== PermissionFlagsBits.Administrator && this._perms?.includes(flag)) };
    this.moderatable = !admin;
    this.timeouts = [];
  }
  async timeout(ms, reason) {
    this.timeouts.push({ ms, reason });
  }
  async send(p) {
    return this.user.send(p);
  }
  toString() {
    return `<@${this.id}>`;
  }
}

class FakeRole {
  constructor(guild, { id = sid(), name, color = 0 }) {
    Object.assign(this, { guild, id, name, color, managed: false });
  }
  get members() {
    return this.guild.members.cache.filter((m) => m.roles.cache.has(this.id));
  }
}

class FakeGuild {
  constructor(client, { id = sid(), name = 'Test Shop' } = {}) {
    Object.assign(this, { client, id, name, ownerId: null, vanityURLCode: null, premiumTier: 0, premiumSubscriptionCount: 0, createdAt: new Date('2024-01-01') });
    const self = this;
    this.roles = { cache: new Collection() };
    this.roles.everyone = new FakeRole(this, { id, name: '@everyone' });
    this.roles.cache.set(id, this.roles.everyone);
    this.roles.create = async (o) => {
      const r = new FakeRole(self, o);
      self.roles.cache.set(r.id, r);
      return r;
    };
    this.channels = {
      cache: new Collection(),
      create: async (o) => {
        if (self.failChannelCreate) throw new ApiError(50013, 'Missing Permissions');
        const c = new FakeChannel(self, o);
        self.channels.cache.set(c.id, c);
        return c;
      },
      fetch: async (id) => self.channels.cache.get(id) || null,
    };
    this.members = {
      cache: new Collection(),
      fetch: async (id) => {
        if (id === undefined) return self.members.cache;
        const m = self.members.cache.get(typeof id === 'string' ? id : id.user);
        if (!m) throw new ApiError(10007, 'Unknown Member');
        return m;
      },
    };
    this.emojis = {
      cache: new Collection(),
      fetch: async () => self.emojis.cache,
      create: async ({ name }) => {
        const e = { id: sid(), name };
        self.emojis.cache.set(e.id, e);
        return e;
      },
    };
    this.inviteList = new Collection();
    this.invites = { fetch: async () => new Collection([...self.inviteList].map(([k, v]) => [k, { ...v }])) };
  }
  get memberCount() {
    return this.members.cache.size;
  }
  iconURL() {
    return null;
  }
  addMember(user, opts) {
    const m = new FakeMember(this, user, opts);
    this.members.cache.set(user.id, m);
    this.client.users.cache.set(user.id, user);
    return m;
  }
}

class FakeClient {
  constructor() {
    this.users = { cache: new Collection(), fetch: async (id) => this.users.cache.get(id) || Promise.reject(new ApiError(10013, 'Unknown User')) };
    this.user = new FakeUser(this, { username: 'ExchangeBot', bot: true });
    this.user.setActivity = (t, o) => (this.activity = { t, o });
    this.users.cache.set(this.user.id, this.user);
    this.guilds = { cache: new Collection() };
    this.channels = { cache: new Collection(), fetch: async (id) => this.channels.cache.get(id) || null };
    this.dms = new Map();
    this.application = { description: '', fetch: async () => this.application, edit: async ({ description }) => (this.application.description = description) };
  }
  dmChannel(user) {
    if (!this.dms.has(user.id)) {
      const c = new FakeChannel(null, { name: `dm-${user.username}`, type: ChannelType.DM });
      c.client = this;
      this.dms.set(user.id, c);
      this.channels.cache.set(c.id, c);
    }
    return this.dms.get(user.id);
  }
}

// ───────── interakcje ─────────
class Options {
  constructor({ sub = null, group = null, values = {}, focused = null, resolved = {} } = {}) {
    Object.assign(this, { sub, group, values, focused, resolved });
  }
  _get(name, required) {
    const v = this.values[name];
    if (v === undefined || v === null) {
      if (required) throw new Error(`missing required option ${name}`);
      return null;
    }
    return v;
  }
  getSubcommand(required = true) {
    if (!this.sub && required) throw new Error('no subcommand');
    return this.sub;
  }
  getSubcommandGroup(required = false) {
    return this.group;
  }
  getString(n, r) {
    return this._get(n, r);
  }
  getInteger(n, r) {
    return this._get(n, r);
  }
  getNumber(n, r) {
    return this._get(n, r);
  }
  getBoolean(n, r) {
    return this._get(n, r);
  }
  getUser(n, r) {
    return this._get(n, r);
  }
  getMember(n) {
    const u = this._get(n);
    return u ? this.resolved.guild?.members.cache.get(u.id) : null;
  }
  getRole(n, r) {
    return this._get(n, r);
  }
  getChannel(n, r) {
    return this._get(n, r);
  }
  getFocused(full) {
    return full ? this.focused : this.focused?.value;
  }
}

class Fields {
  constructor(values = {}) {
    this.values = values;
  }
  getField(id) {
    const v = this.values[id];
    if (v === undefined) throw new Error(`no field ${id}`);
    if (Array.isArray(v)) return { values: v };
    if (v && typeof v === 'object' && v.users) return { users: v.users };
    return { value: v };
  }
  getTextInputValue(id) {
    return this.getField(id).value;
  }
  getSelectedUsers(id) {
    const v = this.values[id];
    return v?.users ? new Collection(v.users.map((u) => [u.id, u])) : null;
  }
}

class FakeInteraction {
  constructor(client, { kind, user, guild, channel, customId, commandName, options, values, fields, message = null, fromMessage = false }) {
    Object.assign(this, { client, kind, user, guild: guild || null, channel: channel || null, customId, commandName, values, message });
    this.guildId = guild?.id || null;
    this.channelId = channel?.id || null;
    this.member = guild ? guild.members.cache.get(user.id) : null;
    this.options = options || new Options();
    this.fields = fields ? new Fields(fields) : undefined;
    this.replied = false;
    this.deferred = false;
    this.calls = [];
    this.fromMessage = fromMessage;
    this.ephemeralMessage = null;
  }
  inGuild() {
    return !!this.guild;
  }
  isChatInputCommand() {
    return this.kind === 'command';
  }
  isAutocomplete() {
    return this.kind === 'autocomplete';
  }
  isButton() {
    return this.kind === 'button';
  }
  isAnySelectMenu() {
    return this.kind === 'select';
  }
  isStringSelectMenu() {
    return this.kind === 'select';
  }
  isModalSubmit() {
    return this.kind === 'modal';
  }
  isFromMessage() {
    return this.fromMessage;
  }
  isRepliable() {
    return true;
  }
  _check() {
    if (this.replied || this.deferred) throw new ApiError(40060, 'Interaction has already been acknowledged.');
  }
  _record(type, p) {
    if (type === 'showModal') validateModal(p);
    else if (p && typeof p === 'object' && type !== 'respond' && type !== 'deferReply') validatePayload(p, `${type} ${this.customId || this.commandName}`);
    const payload = json(p);
    this.calls.push({ type, payload, raw: p });
    return payload;
  }
  _msg(p) {
    // wiadomość (prywatna lub publiczna) jako cel dalszych interakcji
    const ch = this.channel || this.client.dmChannel(this.user);
    const m = new FakeMessage(ch, p, this.client.user);
    m.ephemeral = !!(p.flags & 64);
    if (!m.ephemeral) ch.messages.cache.set(m.id, m);
    this.lastMessage = m;
    return m;
  }
  async reply(p) {
    this._check();
    this.replied = true;
    this._record('reply', p);
    return this._msg(typeof p === 'string' ? { content: p } : p);
  }
  async deferReply(o = {}) {
    this._check();
    this.deferred = true;
    this._record('deferReply', o);
    this._deferFlags = o.flags;
  }
  async editReply(p) {
    if (!this.replied && !this.deferred) throw new ApiError(10015, 'Unknown Webhook');
    this._record('editReply', p);
    if (this.kind !== 'command' && this.message && this.deferUpdated) return this.message.edit(p);
    if (this.lastMessage) return this.lastMessage.edit(p);
    return this._msg({ ...p, flags: this._deferFlags });
  }
  async followUp(p) {
    this._record('followUp', p);
    return this._msg(p);
  }
  async update(p) {
    this._check();
    if (!this.message) throw new Error('update without message');
    this.replied = true;
    this._record('update', p);
    return this.message.edit(p);
  }
  async deferUpdate() {
    this._check();
    this.deferred = true;
    this.deferUpdated = true;
    this._record('deferUpdate');
  }
  async showModal(m) {
    this._check();
    this.replied = true;
    this.modal = json(m);
    this._record('showModal', m);
  }
  async respond(choices) {
    this.choices = choices;
    this._record('respond', choices);
  }
  /** Treść ostatniej odpowiedzi jako tekst (do asercji). */
  text() {
    return this.calls.map((c) => JSON.stringify(c.payload || '')).join('\n');
  }
}

module.exports = { validatePayload, FakeClient, FakeGuild, FakeUser, FakeMember, FakeChannel, FakeMessage, FakeInteraction, Options, ApiError, log, sid };
