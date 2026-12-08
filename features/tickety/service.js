// Logika ticketów: baza, walidacja formularza, kanały, transkrypt.
const { ChannelType, PermissionFlagsBits } = require('discord.js');
const db = require('../../database');
const config = require('../../config');

const cfg = () => config.tickets;
const KEY = (channelId) => `tickety:ticket:${channelId}`;

const category = (id) => cfg().categories.find((c) => c.id === id) ?? null;
const priority = (id) => cfg().priorities.find((p) => p.id === id) ?? cfg().priorities.find((p) => p.default);

const getTicket = (channelId) => db.get(KEY(channelId)) ?? null;
const saveTicket = (ticket) => db.set(KEY(ticket.channelId), ticket);
const updateTicket = (channelId, fn) => db.update(KEY(channelId), fn);

function openTicketsOf(userId) {
  return db.all('tickety:ticket:').map(([, t]) => t).filter((t) => t.userId === userId && t.status !== 'closed');
}

function nextNumber() {
  return db.update('tickety:counter', (n) => (n ?? 0) + 1);
}

// Sprawdza wartości formularza. Zwraca komunikat błędu albo null.
function validateForm(cat, values, { reportedId, reporterId, reportedIsBot } = {}) {
  for (const f of cat.fields) {
    const v = String(values[f.id] ?? '').trim();
    if (f.required !== false && !v) return `Pole **${f.label}** jest wymagane. Wypełnij formularz jeszcze raz.`;
    if (v && f.min && v.length < f.min) return `Pole **${f.label}** musi mieć co najmniej ${f.min} znaków.`;
    if (f.validate === 'invite' && v && !/^(https?:\/\/)?(www\.)?(discord\.gg|discord(app)?\.com\/invite)\/[\w-]{2,32}\/?$/i.test(v)) {
      return `Pole **${f.label}** musi zawierać zaproszenie, np. \`discord.gg/abc123\`. Popraw je i wyślij formularz ponownie.`;
    }
    if (f.validate === 'quantity' && v && !(/^\d{1,7}$/.test(v) && Number(v) > 0)) {
      return `Pole **${f.label}** musi być liczbą większą od zera, np. \`1\`.`;
    }
  }
  if (cat.reportUser) {
    if (!reportedId) return 'Wybierz osobę, którą zgłaszasz.';
    if (reportedId === reporterId) return 'Nie możesz zgłosić samego siebie. Wybierz inną osobę.';
    if (reportedIsBot) return 'Nie możesz zgłosić bota.';
  }
  return null;
}

// Kwota wpisana przez obsługę: „19,99” / „19.99 zł” → 19.99
function parseAmount(text) {
  const m = /^\s*(\d{1,6}(?:[.,]\d{1,2})?)\s*(zł|zl|pln)?\s*$/i.exec(String(text));
  return m ? Number(m[1].replace(',', '.')) : null;
}

// Nazwa kanału: pomoc-0001-nick
function channelName(cat, number, username) {
  const nick = String(username).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, '').slice(0, 16) || 'user';
  return `${cat.id}-${String(number).padStart(4, '0')}-${nick}`;
}

const MEMBER_ALLOW = [
  PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks,
];

async function createChannel(guild, { cat, number, user }) {
  const overwrites = [
    { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
    { id: user.id, allow: MEMBER_ALLOW },
    { id: guild.members.me.id, allow: [...MEMBER_ALLOW, PermissionFlagsBits.ManageChannels] },
    ...config.roles.staff.map((id) => ({ id, allow: [...MEMBER_ALLOW, PermissionFlagsBits.ManageMessages] })),
  ];
  return guild.channels.create({
    name: channelName(cat, number, user.username),
    type: ChannelType.GuildText,
    parent: cfg().categoryId || null,
    topic: `Zgłoszenie #${String(number).padStart(4, '0')} · ${cat.label} · ${user.id}`,
    permissionOverwrites: overwrites,
  });
}

const addMember = (channel, userId) => channel.permissionOverwrites.edit(userId, {
  ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true, EmbedLinks: true,
});
const removeMember = (channel, userId) => channel.permissionOverwrites.delete(userId);

// Pobiera całą historię kanału (najstarsze pierwsze), maks. `limit` wiadomości.
async function fetchHistory(channel, limit = 2000) {
  const out = [];
  let before;
  while (out.length < limit) {
    const batch = await channel.messages.fetch({ limit: 100, before });
    if (!batch.size) break;
    out.push(...batch.values());
    before = batch.last().id;
    if (batch.size < 100) break;
  }
  return out.reverse();
}

module.exports = {
  category, priority, getTicket, saveTicket, updateTicket, openTicketsOf, nextNumber,
  validateForm, parseAmount, channelName, createChannel, addMember, removeMember, fetchHistory,
};
