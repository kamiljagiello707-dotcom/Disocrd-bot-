// Atrapa Discorda: tyle API, ile używa bot. Każdy wysłany payload jest zapisywany do sprawdzenia (limity, tekst, podgląd).
const { EventEmitter } = require('events');
const { Collection, PermissionsBitField, PermissionFlagsBits, ChannelType, MessageFlags } = require('discord.js');

let seq = 100000000000000000n;
const sf = () => String(++seq);
const zapis = []; // { gdzie, rodzaj, payload(JSON), files }

const doJson = (x) => (x && typeof x.toJSON === 'function' ? x.toJSON() : x);

function serializuj(payload = {}) {
  const komponenty = (payload.components || []).map(doJson);
  const files = (payload.files || []).map((f) => f.name || f.attachment?.name || 'plik');
  return { components: komponenty, flags: Number(payload.flags || 0), files, allowedMentions: payload.allowedMentions, content: payload.content, embeds: payload.embeds };
}

function zarejestruj(gdzie, rodzaj, payload, extra = {}) {
  const p = serializuj(payload);
  zapis.push({ gdzie, rodzaj, payload: p, ...extra });
  return p;
}

class FakeUser {
  constructor({ username, bot = false, id } = {}) {
    this.id = id || sf();
    this.username = username;
    this.globalName = username;
    this.bot = bot;
    this.createdAt = new Date(Date.now() - 400 * 864e5);
    this.dms = [];
    this.tag = username;
  }
  displayAvatarURL() {
    return `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(this.id) % 5n)}.png`;
  }
  toString() {
    return `<@${this.id}>`;
  }
  async send(payload) {
    if (this.bot) throw new Error('Cannot send messages to this user');
    const kanal = this._dm || (this._dm = new FakeChannel({ name: `dm-${this.username}`, type: ChannelType.DM, guild: null, client: this.client }));
    const msg = await kanal.send(payload, { rodzaj: 'pv', gdzie: `PV ${this.username}` });
    this.dms.push(msg);
    return msg;
  }
}

class FakeRole {
  constructor(guild, { name, color = 0, id, mentionable = false }) {
    this.guild = guild;
    this.id = id || sf();
    this.name = name;
    this.color = color;
    this.mentionable = mentionable;
  }
  get members() {
    return this.guild.members.cache.filter((m) => m.roles.cache.has(this.id));
  }
  toString() {
    return `<@&${this.id}>`;
  }
}

class FakeMember {
  constructor(guild, user, { admin = false } = {}) {
    this.guild = guild;
    this.user = user;
    this.id = user.id;
    this.joinedAt = new Date();
    this.permissions = new PermissionsBitField(admin ? PermissionFlagsBits.Administrator : 0n);
    const cache = new Collection();
    this.roles = {
      cache,
      add: async (r) => {
        const rola = typeof r === 'string' ? guild.roles.cache.get(r) : r;
        if (!rola) throw new Error('Unknown Role');
        cache.set(rola.id, rola);
      },
      remove: async (r) => {
        cache.delete(typeof r === 'string' ? r : r.id);
      },
    };
  }
  get displayName() {
    return this.user.globalName || this.user.username;
  }
  get displayHexColor() {
    return '#000000';
  }
  displayAvatarURL(o) {
    return this.user.displayAvatarURL(o);
  }
  toString() {
    return `<@${this.id}>`;
  }
}

class FakeMessage {
  constructor(kanal, autor, payload, { content = '' } = {}) {
    this.id = sf();
    this.channel = kanal;
    this.channelId = kanal.id;
    this.guild = kanal.guild;
    this.author = autor;
    this.member = kanal.guild?.members.cache.get(autor.id) || null;
    this.client = kanal.client;
    this.createdTimestamp = Date.now();
    this.createdAt = new Date(this.createdTimestamp);
    this.embeds = [];
    this.pinned = false;
    this.deleted = false;
    this.attachments = new Collection();
    this.content = content;
    this.components = [];
    this.zmien(payload, true);
    const members = new Collection();
    for (const [, id] of String(content).matchAll(/<@!?(\d+)>/g)) {
      const m = kanal.guild?.members.cache.get(id);
      if (m) members.set(id, m);
    }
    this.mentions = { members, users: members.mapValues((m) => m.user) };
  }
  zmien(payload, nowa = false) {
    if (!payload) return;
    const p = serializuj(payload);
    if (payload.components) this.components = p.components;
    if (nowa || payload.attachments) {
      this.attachments = new Collection();
      for (const f of payload.files || []) {
        const name = f.name || 'plik';
        const id = sf();
        this.attachments.set(id, { id, name, url: `https://cdn.discordapp.com/attachments/${this.channelId}/${id}/${name}`, contentType: name.endsWith('.png') ? 'image/png' : 'text/html', data: f.attachment });
      }
    } else if (payload.files?.length) {
      for (const f of payload.files) this.attachments.set(sf(), { name: f.name, url: `https://cdn/${f.name}`, data: f.attachment });
    }
    this.payload = p;
    this.flags = p.flags;
  }
  async edit(payload) {
    if (this.deleted) throw new Error('Unknown Message');
    walidujWiadomosc(payload, `edit w ${this.channel.name}`);
    this.zmien(payload);
    zarejestruj(this.channel.name, `${this.rodzaj || 'msg'}:edit`, payload, { kanalId: this.channelId, msgId: this.id });
    return this;
  }
  async delete() {
    this.deleted = true;
    this.channel.messages.cache.delete(this.id);
    if (this.channel.lastMessageId === this.id) this.channel.lastMessageId = this.channel.messages.cache.lastKey() || null;
    return this;
  }
  async pin() {
    this.pinned = true;
    return this;
  }
}

class FakeChannel {
  constructor({ name, type = ChannelType.GuildText, guild, parentId = null, topic = null, client, permissionOverwrites = [] }) {
    this.id = sf();
    this.name = name;
    this.type = type;
    this.guild = guild;
    this.guildId = guild?.id || null;
    this.parentId = parentId;
    this.topic = topic;
    this.client = client || guild?.client;
    this.lastMessageId = null;
    this.renames = [];
    const cache = new Collection();
    const kanal = this;
    this.messages = {
      cache,
      fetch: async (arg) => {
        if (typeof arg === 'string') {
          const m = cache.get(arg);
          if (!m) throw new Error('Unknown Message');
          return m;
        }
        const { limit = 50, before } = arg || {};
        let lista = [...cache.values()].sort((a, b) => (BigInt(b.id) > BigInt(a.id) ? 1 : -1));
        if (before) lista = lista.filter((m) => BigInt(m.id) < BigInt(before));
        return new Collection(lista.slice(0, limit).map((m) => [m.id, m]));
      },
    };
    const po = new Collection();
    for (const o of permissionOverwrites) po.set(o.id, o);
    this.permissionOverwrites = {
      cache: po,
      set: async (arr) => {
        po.clear();
        for (const o of arr) po.set(o.id, o);
        return kanal;
      },
      edit: async (id, opts) => {
        po.set(id, { id, ...opts });
        return kanal;
      },
      delete: async (id) => {
        po.delete(id);
        return kanal;
      },
    };
  }
  toString() {
    return `<#${this.id}>`;
  }
  async send(payload, meta = {}) {
    walidujWiadomosc(payload, `send w ${this.name}`);
    const autor = this.client.user;
    const msg = new FakeMessage(this, autor, payload);
    msg.rodzaj = meta.rodzaj || this._rodzaj || 'kanal';
    this.messages.cache.set(msg.id, msg);
    this.lastMessageId = msg.id;
    zarejestruj(meta.gdzie || `#${this.name}`, msg.rodzaj, payload, { kanalId: this.id, msgId: msg.id });
    return msg;
  }
  /** Wiadomość od użytkownika (test). */
  async napisz(member, content) {
    const msg = new FakeMessage(this, member.user, null, { content });
    msg.member = member;
    this.messages.cache.set(msg.id, msg);
    this.lastMessageId = msg.id;
    this.client.emit('messageCreate', msg);
    await this.client.poczekaj();
    return msg;
  }
  async setName(n) {
    this.renames.push(n);
    this.name = n;
    return this;
  }
  async setParent(id) {
    this.parentId = id;
    return this;
  }
  async delete() {
    this.guild.channels.cache.delete(this.id);
    this.usuniety = true;
    this.client.emit('channelDelete', this);
    return this;
  }
}

class FakeGuild {
  constructor(client, { name = 'Bottly Test' } = {}) {
    this.client = client;
    this.id = sf();
    this.name = name;
    const roles = new Collection();
    const everyone = new FakeRole(this, { name: '@everyone', id: this.id });
    roles.set(everyone.id, everyone);
    this.roles = {
      cache: roles,
      everyone,
      fetch: async () => roles,
      create: async (o) => {
        const r = new FakeRole(this, o);
        roles.set(r.id, r);
        return r;
      },
    };
    const channels = new Collection();
    this.channels = {
      cache: channels,
      fetch: async () => channels,
      create: async (o) => {
        if (o.parent) {
          const ileWKat = channels.filter((c) => c.parentId === o.parent).size;
          if (ileWKat >= 50) throw new Error('Maximum number of channels in category reached (50)');
        }
        const c = new FakeChannel({ ...o, guild: this, parentId: o.parent || null, client });
        channels.set(c.id, c);
        return c;
      },
    };
    const members = new Collection();
    this.members = {
      cache: members,
      me: null,
      fetch: async (id) => {
        if (id == null || typeof id === 'object') return members;
        const m = members.get(id);
        if (!m) throw new Error('Unknown Member');
        return m;
      },
    };
  }
  get memberCount() {
    return this.members.cache.size;
  }
  dodaj(user, opcje) {
    user.client = this.client;
    this.client.users.cache.set(user.id, user);
    const m = new FakeMember(this, user, opcje);
    this.members.cache.set(user.id, m);
    return m;
  }
}

class FakeClient extends EventEmitter {
  constructor() {
    super();
    this.user = new FakeUser({ username: 'Bottly', bot: true });
    this.user.client = this;
    this.users = {
      cache: new Collection([[this.user.id, this.user]]),
      fetch: async (id) => {
        const u = this.users.cache.get(id);
        if (!u) throw new Error('Unknown User');
        return u;
      },
    };
    this.guilds = { cache: new Collection() };
    const emotki = new Collection();
    this.application = {
      emojis: {
        fetch: async () => emotki,
        create: async ({ name }) => {
          const em = { id: sf(), name };
          emotki.set(em.id, em);
          return em;
        },
      },
    };
    this.oczekujace = [];
  }
  emit(nazwa, ...args) {
    // zbieramy obietnice handlerów, żeby test mógł na nie poczekać
    for (const fn of this.listeners(nazwa)) this.oczekujace.push(Promise.resolve(fn(...args)));
    return true;
  }
  async poczekaj() {
    while (this.oczekujace.length) await Promise.all(this.oczekujace.splice(0));
  }
}

// ─── Interakcje ─────────────────────────────────────────────
class FakeInteraction {
  constructor({ client, guild, member, user, channel, customId, values, pola = {}, message, typ = 'button', commandName, opcje = {} }) {
    this.client = client;
    this.guild = guild || null;
    this.guildId = guild?.id || null;
    this.member = member || null;
    this.user = user || member?.user;
    this.channel = channel || null;
    this.channelId = channel?.id || null;
    this.customId = customId;
    this.values = values;
    this.message = message || null;
    this.typ = typ;
    this.commandName = commandName;
    this.memberPermissions = member?.permissions || null;
    this.deferred = false;
    this.replied = false;
    this.odpowiedzi = [];
    this.modal = null;
    const self = this;
    this.fields = {
      getTextInputValue: (id) => {
        if (!(id in pola)) throw new Error(`Brak pola ${id}`);
        return String(pola[id]);
      },
      getStringSelectValues: (id) => [].concat(pola[id] ?? []),
      getSelectedUsers: (id) => new Collection([].concat(pola[id] ?? []).map((u) => [u.id, u])),
    };
    this.options = {
      getSubcommand: () => opcje._sub,
      getString: (n) => opcje[n] ?? null,
      getUser: (n) => opcje[n] ?? null,
      getNumber: (n) => opcje[n] ?? null,
    };
    void self;
  }
  isChatInputCommand() {
    return this.typ === 'command';
  }
  isButton() {
    return this.typ === 'button';
  }
  isStringSelectMenu() {
    return this.typ === 'select';
  }
  isModalSubmit() {
    return this.typ === 'modal';
  }
  isFromMessage() {
    return !!this.message;
  }
  inGuild() {
    return !!this.guild;
  }
  _zapisz(rodzaj, payload) {
    if (payload) walidujWiadomosc(payload, `${rodzaj} na ${this.customId || this.commandName}`);
    const ephem = payload ? Boolean(Number(payload.flags || 0) & MessageFlags.Ephemeral) : false;
    const p = payload ? zarejestruj(`interakcja ${this.customId || this.commandName}`, rodzaj === 'update' ? 'update' : ephem ? 'prywatna' : rodzaj, payload) : null;
    this.odpowiedzi.push({ rodzaj, payload: p });
    return p;
  }
  async reply(payload) {
    if (this.replied || this.deferred) throw new Error('InteractionAlreadyReplied');
    this.replied = true;
    this._zapisz('reply', payload);
  }
  async deferReply() {
    if (this.replied || this.deferred) throw new Error('InteractionAlreadyReplied');
    this.deferred = true;
  }
  async deferUpdate() {
    if (this.replied || this.deferred) throw new Error('InteractionAlreadyReplied');
    this.deferred = true;
  }
  async editReply(payload) {
    if (!this.replied && !this.deferred) throw new Error('InteractionNotReplied');
    this.replied = true;
    // editReply po deferReply(Ephemeral) zostaje prywatne
    this._zapisz('editReply', { ...payload, flags: Number(payload.flags || 0) | MessageFlags.Ephemeral });
  }
  async followUp(payload) {
    this._zapisz('followUp', payload);
  }
  async update(payload) {
    if (this.replied || this.deferred) throw new Error('InteractionAlreadyReplied');
    this.replied = true;
    if (this.message && payload.components) this.message.zmien(payload);
    this._zapisz('update', payload);
  }
  async showModal(modal) {
    if (this.replied || this.deferred) throw new Error('InteractionAlreadyReplied');
    if (this.typ === 'modal') throw new Error('Modal z modala niedozwolony');
    this.replied = true;
    this.modal = doJson(modal);
    walidujModal(this.modal);
    zapis.push({ gdzie: `modal ${this.modal.custom_id}`, rodzaj: 'modal', payload: this.modal });
  }
}

// ─── Limity Discorda (twarde) ───────────────────────────────
const bledyLimitow = [];
function walidujWiadomosc(payload, gdzie) {
  const p = serializuj(payload);
  const v2 = Boolean(p.flags & MessageFlags.IsComponentsV2);
  if (!v2) return;
  if (p.content) bledyLimitow.push(`${gdzie}: content w wiadomości V2`);
  if (p.embeds?.length) bledyLimitow.push(`${gdzie}: embeds w wiadomości V2`);
  let ile = 0;
  let tekst = 0;
  const uzytePliki = new Set();
  const idDuplikaty = new Set();
  const chodz = (c, rodzic) => {
    ile++;
    switch (c.type) {
      case 1:
        if (!c.components?.length || c.components.length > 5) bledyLimitow.push(`${gdzie}: action row ma ${c.components?.length} elementów`);
        if (c.components.some((x) => x.type !== 2) && c.components.length > 1) bledyLimitow.push(`${gdzie}: select z czymś w jednym rzędzie`);
        break;
      case 2:
        if (c.label && c.label.length > 80) bledyLimitow.push(`${gdzie}: label przycisku > 80`);
        if (c.style !== 5 && (!c.custom_id || c.custom_id.length > 100)) bledyLimitow.push(`${gdzie}: custom_id przycisku`);
        if (c.style === 5 && !c.url) bledyLimitow.push(`${gdzie}: link bez url`);
        break;
      case 3:
        if (!c.options?.length || c.options.length > 25) bledyLimitow.push(`${gdzie}: select ma ${c.options?.length} opcji`);
        if (c.placeholder?.length > 150) bledyLimitow.push(`${gdzie}: placeholder > 150`);
        for (const o of c.options) {
          if (o.label.length > 100 || (o.description || '').length > 100) bledyLimitow.push(`${gdzie}: opcja za długa`);
        }
        if (new Set(c.options.map((o) => o.value)).size !== c.options.length) bledyLimitow.push(`${gdzie}: zdublowane value w select`);
        break;
      case 10:
        tekst += (c.content || '').length;
        if (!c.content) bledyLimitow.push(`${gdzie}: pusty TextDisplay`);
        break;
      case 9:
        if (!c.components?.length || c.components.length > 3) bledyLimitow.push(`${gdzie}: sekcja ma ${c.components?.length} tekstów`);
        if (!c.accessory) bledyLimitow.push(`${gdzie}: sekcja bez akcesorium`);
        break;
      case 12:
        for (const it of c.items || []) if (it.media?.url?.startsWith('attachment://')) uzytePliki.add(it.media.url.slice(13));
        break;
      case 13:
        if (c.file?.url?.startsWith('attachment://')) uzytePliki.add(c.file.url.slice(13));
        break;
      case 17:
        if (rodzic) bledyLimitow.push(`${gdzie}: kontener w kontenerze`);
        break;
      default:
    }
    if (c.custom_id) {
      if (idDuplikaty.has(c.custom_id)) bledyLimitow.push(`${gdzie}: zdublowany custom_id ${c.custom_id}`);
      idDuplikaty.add(c.custom_id);
    }
    for (const d of c.components || []) chodz(d, c);
    if (c.accessory) chodz(c.accessory, c);
  };
  for (const c of p.components) chodz(c, null);
  if (ile > 40) bledyLimitow.push(`${gdzie}: ${ile} komponentów (max 40)`);
  if (tekst > 4000) bledyLimitow.push(`${gdzie}: ${tekst} znaków tekstu (max 4000)`);
  for (const f of uzytePliki) if (payload.files && !p.files.includes(f) && !payload.attachments) bledyLimitow.push(`${gdzie}: brak pliku ${f}`);
}

function walidujModal(m) {
  const gdzie = `modal ${m.custom_id}`;
  if (!m.title || m.title.length > 45) bledyLimitow.push(`${gdzie}: tytuł ${m.title?.length}`);
  if (!m.components?.length || m.components.length > 5) bledyLimitow.push(`${gdzie}: ${m.components?.length} pól`);
  if (m.custom_id.length > 100) bledyLimitow.push(`${gdzie}: custom_id > 100`);
  for (const l of m.components) {
    if (l.type !== 18) bledyLimitow.push(`${gdzie}: pole nie jest Label`);
    if (!l.label || l.label.length > 45) bledyLimitow.push(`${gdzie}: label > 45 (${l.label})`);
    const c = l.component;
    if (c.type === 4 && c.label) bledyLimitow.push(`${gdzie}: TextInput z label w Label`);
    if (c.type === 4 && c.placeholder?.length > 100) bledyLimitow.push(`${gdzie}: placeholder > 100`);
    if (c.type === 3 && (!c.options?.length || c.options.length > 25)) bledyLimitow.push(`${gdzie}: select w modalu`);
  }
}

module.exports = { FakeClient, FakeGuild, FakeUser, FakeInteraction, FakeChannel, zapis, bledyLimitow, sf };
