// 🎮 TanieGierki︲CZY JESTEŚMY LEGIT: panel z reakcjami ✅ / ❌ (licznik ✅ w nazwie kanału i na panelu).
// ❌ bez dowodu = kara: bot sam zakłada ticket „Dowód” z terminem (np. 24 h). Brak dowodu albo odrzucony dowód
// → przerwa (timeout) na X dni + reakcja znika. Termin liczy się od daty w bazie – działa po restarcie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const registry = require('../panels/registry.js');
const liczniki = require('../services/liczniki.js');
const tickets = require('./tickets.js');
const { Guild, Ticket } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const LG = config.legit;
const DZIEN = 24 * 60 * 60 * 1000;

// ───────────── PANEL ─────────────
async function panelLegit(guild) {
  const tx = config.texts.legit;
  const g = await Guild.findOne({ guildId: guild.id }, { legitCount: 1 }).lean();
  return ui.panel({
    title: tx.title,
    blocks: [
      [
        ui.quote(ui.fill(tx.yes, { yes: LG.yes }), e('like')),
        ui.quote(ui.fill(tx.no, { no: LG.no }), e('dislike')),
        '',
        ui.row('Zaufało Nam', ui.code(ui.odm(g?.legitCount || 0, 'osoba', 'osoby', 'osób'))),
        '',
        ui.cta(ui.fill(tx.warn, { no: LG.no, dni: LG.timeoutDays })),
      ].join('\n'),
    ],
    banner: 'legit',
    footer: 'Czy Jesteśmy Legit',
  });
}
registry.register('legit', panelLegit);

// reakcje pod panelem (po /setup i po starcie)
async function reakcje(guild) {
  const zapis = state.get(guild.id).panels.legit;
  if (!zapis) return;
  const ch = await guild.channels.fetch(zapis.channelId).catch(() => null);
  const msg = ch && (await ch.messages.fetch(zapis.messageId).catch(() => null));
  if (!msg) return;
  for (const em of [LG.yes, LG.no]) if (!msg.reactions.cache.get(em)?.me) await msg.react(em).catch(() => {});
  const yes = msg.reactions.cache.get(LG.yes);
  if (yes) await przelicz(guild, yes);
}

async function przelicz(guild, reakcja) {
  const n = Math.max(0, (reakcja?.count || 0) - (reakcja?.me ? 1 : 0));
  await Guild.updateOne({ guildId: guild.id }, { legitCount: n }, { upsert: true });
  await liczniki.odswiez(guild, 'legit');
  registry.refreshSoon(guild, 'legit');
}

// ───────────── TICKET „DOWÓD” ─────────────
tickets.rejestrujTyp('dowod', {
  label: 'Dowód',
  title: 'Dowód Na Nie Legit',
  emoji: 'dislike',
  chEmoji: '❌',
  category: 'tkDowod',
  powitanie: `**Wrzuć tutaj dowód** (screeny, nagranie, link) - __bez dowodu__ dostaniesz **przerwę na ${LG.timeoutDays} dni**!`,
  bloki: async (t) => [
    [ui.sekcja(e('warn'), 'Termin Na Dowód:'), ui.li(`**Do:** ${ui.ts(t.dueAt, 'f')} ${ui.code('pozostało')} ${ui.ts(t.dueAt)}`), ui.li(`**Kara:** ${ui.code(`Przerwa na ${LG.timeoutDays} dni`)}`)].join('\n'),
  ],
  przyciski: async () => [ui.button('lg:ok', 'Dowód Przyjęty', e('ok')), ui.button('lg:zly', 'Dowód Odrzucony', e('ban'))],
  // termin minął → kara
  tick: async (t, guild) => {
    if (t.dueAt && t.dueAt.getTime() <= Date.now()) await kara(guild, t, null, `Brak dowodu w ${LG.proofHours} h`);
  },
});

async function usunReakcje(guild, userId) {
  const zapis = state.get(guild.id).panels.legit;
  const ch = zapis && (await guild.channels.fetch(zapis.channelId).catch(() => null));
  const msg = ch && (await ch.messages.fetch(zapis.messageId).catch(() => null));
  await msg?.reactions.cache.get(LG.no)?.users.remove(userId).catch(() => {});
}

async function kara(guild, t, byId, powod) {
  const member = await guild.members.fetch(t.userId).catch(() => null);
  let ok = false;
  if (member?.moderatable) ok = await member.timeout(LG.timeoutDays * DZIEN, `Czy legit: ${powod}`).then(() => true).catch(() => false);
  await Ticket.updateOne({ _id: t._id }, { dueAt: null });
  await usunReakcje(guild, t.userId);
  await log(guild, 'kary', 'Kara Za Reakcję ❌', [ui.row('Osoba', kto(member?.user || { id: t.userId, tag: t.userTag })), ui.row('Powód', ui.code(powod)), ui.row('Kara', ui.code(ok ? `Przerwa ${LG.timeoutDays} dni` : 'Nie udało się (brak uprawnień)')), ui.row('Decyzja', byId ? `<@${byId}>` : ui.code('Automat'))], { user: member?.user });
  if (member) await member.send(ui.panel({ title: 'Czy Jesteśmy Legit', small: true, blocks: [ui.quote(`Dostałeś **przerwę na ${LG.timeoutDays} dni** za reakcję ${LG.no} __bez dowodu__.`, e('ban')), ui.cta(`**Powód:** ${ui.code(powod)}`)], footer: 'Kary' })).catch(() => {});
  return tickets.zaplanujZamkniecie(guild, t, { by: byId, reason: powod });
}

// ───────────── PRZYCISKI ─────────────
async function handle(i) {
  const akcja = i.customId.split(':')[1];
  const t = await Ticket.findOne({ channelId: i.channelId, status: 'open', type: 'dowod' });
  if (!t) return i.reply(ui.notice('Ten ticket jest **już zamknięty**.', 'err'));
  if (!ids.isStaff(i.member)) return i.reply(ui.notice(config.texts.errors.noStaff, 'err'));
  await i.deferUpdate();
  if (akcja === 'ok') {
    await Ticket.updateOne({ _id: t._id }, { dueAt: null });
    await log(i.guild, 'kary', 'Dowód Przyjęty', [ui.row('Osoba', `<@${t.userId}>`), ui.row('Decyzja', `<@${i.user.id}>`)]);
    return tickets.zaplanujZamkniecie(i.guild, t, { by: i.user.id, reason: 'Dowód przyjęty - reakcja zostaje' });
  }
  if (akcja === 'zly') return kara(i.guild, t, i.user.id, 'Dowód odrzucony');
  return null;
}

// ───────────── REAKCJE ─────────────
const naPanelu = (reaction) => {
  const zapis = reaction.message.guild && state.get(reaction.message.guild.id).panels.legit;
  return zapis && zapis.messageId === reaction.message.id;
};
async function messageReactionAdd(reaction, user) {
  if (user.bot || !naPanelu(reaction)) return;
  if (reaction.partial) await reaction.fetch().catch(() => null);
  const guild = reaction.message.guild;
  const nazwa = reaction.emoji.name;
  if (nazwa === LG.yes) return przelicz(guild, reaction);
  if (nazwa !== LG.no) return reaction.users.remove(user.id).catch(() => {}); // inne reakcje znikają
  const member = await guild.members.fetch(user.id).catch(() => null);
  if (ids.isStaff(member)) return reaction.users.remove(user.id).catch(() => {});
  if (await Ticket.exists({ guildId: guild.id, userId: user.id, type: 'dowod', status: 'open' })) return null;
  const dueAt = new Date(Date.now() + LG.proofHours * 60 * 60 * 1000);
  const { channel } = await tickets.utworz(guild, user, 'dowod', { answers: [{ label: 'Powód Ticketa', value: `Reakcja ${LG.no} pod „Czy jesteśmy legit”` }], dueAt });
  await user.send(ui.panel({ title: 'Czy Jesteśmy Legit', small: true, blocks: [ui.quote(`Zostawiłeś ${LG.no} pod __„Czy jesteśmy legit”__. **Wrzuć dowód** w <#${channel.id}> ${ui.ts(dueAt)} - inaczej **przerwa na ${LG.timeoutDays} dni**.`, e('warn'))], footer: 'Czy Jesteśmy Legit' })).catch(() => {});
  return log(guild, 'kary', 'Reakcja ❌', [ui.row('Osoba', kto(user)), ui.row('Ticket', `<#${channel.id}>`), ui.row('Termin', ui.ts(dueAt))], { user });
}
async function messageReactionRemove(reaction, user) {
  if (user.bot || !naPanelu(reaction)) return;
  if (reaction.partial) await reaction.fetch().catch(() => null);
  const guild = reaction.message.guild;
  if (reaction.emoji.name === LG.yes) return przelicz(guild, reaction);
  if (reaction.emoji.name !== LG.no) return null;
  const t = await Ticket.findOne({ guildId: guild.id, userId: user.id, type: 'dowod', status: 'open', dueAt: { $ne: null } });
  if (t) await tickets.zaplanujZamkniecie(guild, t, { reason: `Reakcja ${LG.no} usunięta` });
  return null;
}

async function onReady(client) {
  for (const gid of state.guildIds()) {
    const g = client.guilds.cache.get(gid);
    if (g) await reakcje(g).catch(() => {});
  }
}

module.exports = { name: 'legit', prefix: 'lg', handle, onReady, reakcje, events: { messageReactionAdd, messageReactionRemove } };
