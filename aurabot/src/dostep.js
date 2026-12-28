// 🔮 Aurabot︲kto co może: panel bota = Zarządzanie serwerem, obsługa ticketów = role ekipy z tego serwera
const { PermissionFlagsBits: P } = require('./lib.js');
const { POZIOMY } = require('./kanaly.js');
const zarzadza = (m) => Boolean(m?.permissions?.has?.(P.ManageGuild) || m?.permissions?.has?.(P.Administrator));
const wlasciciel = (m) => m?.guild?.ownerId === m?.id;
// ekipa(member, g, 'mod') = mod albo wyżej
const ekipa = (m, g, od = 'pomoc') => zarzadza(m) || Object.entries(g.ekipa || {}).some(([id, p]) => POZIOMY.indexOf(p) <= POZIOMY.indexOf(od) && m?.roles?.cache?.has(id));
// link, którym każdy doda bota na swój serwer (same potrzebne uprawnienia, bez administratora)
const POTRZEBNE = ['ViewChannel', 'ManageChannels', 'ManageRoles', 'ManageGuild', 'CreateInstantInvite', 'ManageNicknames', 'KickMembers', 'BanMembers', 'ModerateMembers', 'ViewAuditLog', 'SendMessages', 'SendMessagesInThreads', 'CreatePublicThreads', 'CreatePrivateThreads', 'EmbedLinks', 'AttachFiles', 'AddReactions', 'UseExternalEmojis', 'MentionEveryone', 'ManageMessages', 'PinMessages', 'ReadMessageHistory', 'Connect', 'Speak', 'MuteMembers', 'MoveMembers'];
const zaproszenie = (id) => `https://discord.com/oauth2/authorize?client_id=${id}&scope=bot+applications.commands&permissions=${POTRZEBNE.reduce((a, k) => a | P[k], 0n)}`;

module.exports = { zaproszenie, zarzadza, wlasciciel, ekipa };
