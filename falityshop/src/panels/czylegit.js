// 💎 FalityShop︲CZY LEGIT? – panel z reakcjami (tak / nie) i licznikami na żywo.
// Reakcja „nie” = bot sam otwiera ticket „Dowody” + PV: masz X godzin na dowody. Nic nie wrzucisz → PRZERWA 7 DNI sama,
// coś wrzucisz → decyduje administracja przyciskami (Przerwa 7 Dni / Dowody OK). Termin zapisany – przetrwa restart.
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.czyLegit;
const C = () => db.load('czylegit');
const zapisz = () => db.save('czylegit');
const TAK = () => ui.e('legit');
const NIE = () => ui.e('no');
const ZAPAS = { tak: '✅', nie: '❌' };

// ───────────── panel ─────────────
function buildPanel() {
  const c = C();
  return ui.panel({
    title: T().title,
    blocks: [
      `${ui.quote(null, [ui.fill(T().p1, { tak: TAK() }), ui.fill(T().p2, { nie: NIE() })].join('\n'))}\n${ui.psst(T().psst)}`,
      [ui.row(TAK(), 'Na Tak', ui.code(c.tak || 0)), ui.row(NIE(), 'Na Nie', ui.code(c.nie || 0))].join('\n'),
    ],
    banner: 'czylegit',
  });
}
registry.register('czylegit', () => buildPanel());

// reakcje pod panelem (po /setup i po starcie)
async function reaguj(msg, em, zapas) {
  if (em.startsWith('<') && (await msg.react(em).then(() => true).catch(() => false))) return;
  await msg.react(zapas).catch(() => {});
}
async function dodajReakcje(msg) {
  if (!msg) return;
  await reaguj(msg, TAK(), ZAPAS.tak);
  await reaguj(msg, NIE(), ZAPAS.nie);
}
async function napraw(client) {
  const p = db.load('panels').czylegit;
  if (!p) return;
  const ch = await client.channels.fetch(p.channelId).catch(() => null);
  const msg = ch && (await ch.messages.fetch(p.messageId).catch(() => null));
  if (msg && msg.reactions.cache.size < 2) await dodajReakcje(msg);
}

// która reakcja: 'tak' / 'nie' / null
function rodzaj(emoji) {
  for (const [k, em] of [['tak', TAK()], ['nie', NIE()]]) {
    const c = ui.parseEmoji(em);
    if ((c?.id && emoji.id === c.id) || (!emoji.id && (emoji.name === c?.name || emoji.name === ZAPAS[k]))) return k;
  }
  return null;
}
// liczniki z reakcji pod wiadomością (bez reakcji bota)
function przelicz(message) {
  const c = C();
  const ile = { tak: 0, nie: 0 };
  for (const r of message.reactions.cache.values()) {
    const k = rodzaj(r.emoji);
    if (k) ile[k] += Math.max(0, (r.count || 0) - (r.me ? 1 : 0));
  }
  c.tak = ile.tak;
  c.nie = ile.nie;
  zapisz();
}

// ───────────── reakcje ─────────────
async function onReaction(reaction, user, dodano) {
  if (user.bot) return;
  if (reaction.partial) await reaction.fetch().catch(() => null);
  const p = db.load('panels').czylegit;
  if (!p || reaction.message.id !== p.messageId) return;
  const k = rodzaj(reaction.emoji);
  if (!k) return;
  przelicz(reaction.message);
  registry.refreshSoon(reaction.client, 'czylegit', 3000);
  if (k !== 'nie') return;
  const guild = reaction.message.guild;
  const member = await guild?.members.fetch(user.id).catch(() => null);
  if (!member || ids.isStaff(member)) return;
  const c = C();
  const kara = c.kary?.[user.id];
  if (dodano) {
    if (kara && !kara.decyzja) return; // już czeka na dowody
    return zglos(guild, member);
  }
  // cofnięta reakcja „nie” = bez kary
  if (kara && !kara.decyzja) {
    kara.decyzja = 'cofnieta';
    zapisz();
    const ch = kara.channelId && (await guild.channels.fetch(kara.channelId).catch(() => null));
    if (ch) await ch.send(ui.info(ui.linia(ui.e('ok'), `<@${user.id}> **cofnął** reakcję ${NIE()} - __bez kary__.`), { footer: T().title })).catch(() => {});
  }
}

// reakcja „nie” → ticket „Dowody” + PV z terminem
async function zglos(guild, member) {
  const tickets = require('./tickets.js');
  const termin = ui.now() + (config.czyLegit.naDowodyGodz || 24) * 3600;
  const pseudo = {
    guild,
    guildId: guild.id,
    user: member.user,
    member,
    client: guild.client,
    deferReply: async () => {},
    editReply: async () => {},
    reply: async () => {},
  };
  const t = await tickets.createTicket(pseudo, 'dowody', { opis: `Reakcja ${ZAPAS.nie} pod „czy legit” - czekamy na dowody.` }).catch((e) => console.error('⚠️ Ticket dowodów:', e.message));
  const c = C();
  c.kary = { ...(c.kary || {}), [member.id]: { at: ui.now(), termin, channelId: t?.channelId || null, decyzja: null } };
  zapisz();
  if (t?.channelId) {
    const ch = await guild.channels.fetch(t.channelId).catch(() => null);
    if (ch) await ch.send(buildDowody(member.id, termin)).catch(() => {});
  }
  const tekst = t?.channelId ? T().naNie : T().naNieBezTicketu;
  await member
    .send(ui.panel({ title: T().title, blocks: [ui.quote(null, ui.fill(tekst, { nie: NIE(), kanal: `<#${t?.channelId}>`, czas: ui.ts(termin, 'R') })), ui.psst(T().psst)], footer: T().title }))
    .catch(() => {});
  await log(guild, 'Czy Legit - Reakcja Na Nie', [ui.row(ui.e('user'), 'Osoba', `<@${member.id}> ${ui.code(member.user.username)}`), ui.row(ui.e('time'), 'Termin Na Dowody', ui.ts(termin, 'R')), t?.channelId ? ui.row(ui.e('ticket'), 'Ticket', `<#${t.channelId}>`) : null].filter(Boolean));
}

// wiadomość w tickecie: termin + przyciski dla administracji
function buildDowody(uid, termin, decyzja = null) {
  return ui.panel({
    title: 'Dowody',
    blocks: [
      ui.quote(null, ui.fill(T().wTickecie, { czas: ui.ts(termin, 'R') })),
      decyzja ? ui.linia(ui.e(decyzja === 'kara' ? 'hammer' : 'ok'), decyzja === 'kara' ? ui.fill(T().kara, { user: `<@${uid}>`, nie: NIE() }) : ui.fill(T().ok, { user: `<@${uid}>` })) : `-# <@${uid}>`,
    ],
    rows: decyzja ? [] : [ui.buttons(ui.button(`cl:kara:${uid}`, 'Przerwa 7 Dni', ui.e('hammer'), 'red'), ui.button(`cl:ok:${uid}`, 'Dowody OK', ui.e('ok'), 'green'))],
    footer: T().title,
    mentions: { users: decyzja ? [] : [uid] },
  });
}

// przerwa (timeout) na 7 dni
async function ukarz(guild, uid, kto, powod) {
  const c = C();
  const kara = c.kary?.[uid];
  if (kara) kara.decyzja = 'kara';
  zapisz();
  const dni = config.czyLegit.przerwaDni || 7;
  const member = await guild.members.fetch(uid).catch(() => null);
  const ok = member ? await member.timeout(dni * 86400000, powod).then(() => true).catch((e) => console.error('⚠️ Przerwa:', e.message) || false) : false;
  if (member)
    await member
      .send(ui.panel({ title: T().title, blocks: [ui.linia(ui.e('hammer'), `**Dostałeś przerwę na ${dni} dni** - reakcja ${NIE()} pod __czy legit__ bez dowodów.`)], footer: T().title }))
      .catch(() => {});
  await log(guild, 'Czy Legit - Przerwa', [ui.row(ui.e('user'), 'Osoba', `<@${uid}>`), ui.row(ui.e('hammer'), 'Przerwa', ui.code(ok ? `${dni} dni` : 'nie udało się - sprawdź uprawnienia bota')), ui.row(ui.e('scroll'), 'Powód', ui.code(powod)), ui.row(ui.e('claim'), 'Kto', kto ? `<@${kto}>` : ui.code('bot'))]);
  return ok;
}

// co minutę: termin minął i osoba nic nie napisała w tickecie → przerwa sama i ticket się zamyka
async function tick(client) {
  const c = C();
  const teraz = ui.now();
  for (const [uid, kara] of Object.entries(c.kary || {})) {
    if (kara.decyzja || teraz < kara.termin) continue;
    const t = kara.channelId && db.load('tickets').open[kara.channelId];
    const guild = (t && client.guilds.cache.get(t.guildId)) || client.guilds.cache.get(config.guildId) || client.guilds.cache.first();
    if (!guild) continue;
    const napisal = t && (t.lastClient || 0) > (t.createdAt || 0);
    if (napisal) {
      // są jakieś dowody – decyduje administracja (przypomnienie raz)
      if (!kara.przypomniane) {
        kara.przypomniane = teraz;
        zapisz();
        const ch = await guild.channels.fetch(kara.channelId).catch(() => null);
        const admin = ids.roleId('admin');
        if (ch) await ch.send(ui.info(ui.linia(ui.e('bell'), `**Termin minął** - <@${uid}> wrzucił coś na tickecie. ${admin ? `<@&${admin}>` : 'Administracjo'}, **zdecydujcie** __przyciskami__ wyżej!`), { footer: T().title, mentions: { roles: admin ? [admin] : [] } })).catch(() => {});
      }
      continue;
    }
    await ukarz(guild, uid, null, 'Czy legit: reakcja na nie bez dowodów');
    if (t) {
      const ch = await guild.channels.fetch(kara.channelId).catch(() => null);
      if (ch) {
        await ch.send(buildDowody(uid, kara.termin, 'kara')).catch(() => {});
        await require('./tickets.js').closeTicket(guild, ch, t, null, 'Brak dowodów - przerwa 7 dni');
      }
    }
  }
}

// ───────────── przyciski cl:* (administracja) ─────────────
async function handle(interaction) {
  const [, akcja, uid] = interaction.customId.split(':');
  if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
  const kara = C().kary?.[uid];
  if (!kara || kara.decyzja) return interaction.reply(ui.notice('Ta sprawa jest **już zamknięta**.', 'info'));
  if (akcja === 'kara') {
    await interaction.deferUpdate();
    const ok = await ukarz(interaction.guild, uid, interaction.user.id, 'Czy legit: brak dowodów (decyzja administracji)');
    await interaction.message.edit(ui.forEdit(buildDowody(uid, kara.termin, 'kara'))).catch(() => {});
    if (!ok) await interaction.followUp(ui.notice('Nie dałem rady dać **przerwy** - bot potrzebuje uprawnienia __Moderuj członków__ i roli wyżej niż ta osoba.', 'err')).catch(() => {});
    return null;
  }
  if (akcja === 'ok') {
    kara.decyzja = 'ok';
    zapisz();
    await interaction.update(ui.forEdit(buildDowody(uid, kara.termin, 'ok')));
    return log(interaction.guild, 'Czy Legit - Dowody OK', [ui.row(ui.e('user'), 'Osoba', `<@${uid}>`), ui.row(ui.e('claim'), 'Kto', `<@${interaction.user.id}>`)]);
  }
  return null;
}

module.exports = { buildPanel, buildDowody, dodajReakcje, napraw, onReaction, rodzaj, przelicz, zglos, ukarz, tick, handle };
