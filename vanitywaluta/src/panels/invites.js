// 💎 VanityWaluta ˈ LICZNIK ZAPROSZEŃ - kto kogo zaprosił, fałszywe konta i wyjścia się nie liczą, nagrody za progi (role + waluta), topka, własny link
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.invites;
const infoMsg = (linie, o = {}) => ui.info(linie, { footer: 'Zaproszenia', ...o }); // krótka wiadomość ze stopką sekcji
const I = () => db.load('invites');
const zapisz = () => db.save('invites');
const cache = new Map(); // guildId → Map(kod → { uses, inviterId })

// ───────────── statystyki ─────────────
const stat = (uid) => I().users[uid] || { regular: 0, left: 0, fake: 0, bonus: 0, rewards: [] };
const razem = (s) => Math.max(0, s.regular - s.left - s.fake + s.bonus);
function konto(uid) {
  const u = I().users;
  if (!u[uid]) u[uid] = { regular: 0, left: 0, fake: 0, bonus: 0, rewards: [] };
  return u[uid];
}
const ileZaproszen = (n) => ui.code(ui.odm(n, 'zaproszenie', 'zaproszenia', 'zaproszeń'));
const nagrody = () => [...config.invites.rewards].sort((a, b) => a.count - b.count);
const rolaNagrody = (r) => ids.roleId(`invite${r.count}`);

// ───────────── śledzenie zaproszeń ─────────────
async function init(client) {
  for (const guild of client.guilds.cache.values()) await zaladuj(guild);
}
async function zaladuj(guild) {
  const lista = await guild.invites.fetch().catch(() => null);
  if (!lista) return console.error('⚠️ Zaproszenia: bot potrzebuje uprawnienia „Zarządzanie serwerem”, żeby widzieć zaproszenia.');
  cache.set(guild.id, new Map([...lista.values()].map((i) => [i.code, { uses: i.uses || 0, maxUses: i.maxUses || 0, inviterId: i.inviter?.id || null }])));
}
function onInviteCreate(invite) {
  if (!invite.guild) return;
  if (!cache.has(invite.guild.id)) cache.set(invite.guild.id, new Map());
  cache.get(invite.guild.id).set(invite.code, { uses: invite.uses || 0, maxUses: invite.maxUses || 0, inviterId: invite.inviter?.id || null });
}
function onInviteDelete(invite) {
  cache.get(invite.guild?.id)?.delete(invite.code);
}
// po wejściu: które zaproszenie ma +1 użycie?
async function znajdzZaproszenie(member) {
  const stare = cache.get(member.guild.id) || new Map();
  const nowe = await member.guild.invites.fetch().catch(() => null);
  if (!nowe) return null;
  let uzyte = null;
  for (const i of nowe.values()) {
    const przed = stare.get(i.code)?.uses ?? 0;
    if ((i.uses || 0) > przed) uzyte = i;
  }
  // zaproszenie jednorazowe znika po użyciu - szukamy tego, którego brakuje
  if (!uzyte) for (const [kod, v] of stare) if (!nowe.has(kod) && v.maxUses && v.uses + 1 >= v.maxUses) uzyte = { code: kod, inviter: { id: v.inviterId } };
  cache.set(member.guild.id, new Map([...nowe.values()].map((i) => [i.code, { uses: i.uses || 0, maxUses: i.maxUses || 0, inviterId: i.inviter?.id || null }])));
  if (!uzyte) return null;
  // link wygenerowany przez bota „Mój link” → właściciel linku
  const wlasciciel = I().links[uzyte.code];
  return { code: uzyte.code, inviterId: wlasciciel || uzyte.inviter?.id || null };
}

async function onJoin(member, znalezione) {
  if (!config.invites.enabled) return null;
  const d = I();
  const fake = Date.now() - member.user.createdTimestamp < config.invites.fakeDays * 86400000;
  const inviterId = znalezione?.inviterId && znalezione.inviterId !== member.id ? znalezione.inviterId : null;
  const poprzednie = d.joins[member.id];
  if (inviterId) {
    const s = konto(inviterId);
    if (poprzednie?.left && poprzednie.inviterId === inviterId) {
      s.left = Math.max(0, s.left - 1); // wrócił - znowu się liczy
      if (poprzednie.fake) s.fake = Math.max(0, s.fake - 1);
    } else if (!poprzednie || poprzednie.inviterId !== inviterId) s.regular += 1;
    if (fake) s.fake += 1;
  }
  d.joins[member.id] = { inviterId, code: znalezione?.code || null, at: ui.now(), fake, left: false };
  zapisz();
  if (inviterId) await sprawdzNagrody(member.guild, inviterId);
  if (config.invites.announce) {
    const ch = ids.channelId('invites') && (await member.guild.channels.fetch(ids.channelId('invites')).catch(() => null));
    const tekst = inviterId
      ? ui.fill(T().announce, { member: `<@${member.id}>`, inviter: `<@${inviterId}>`, liczba: ileZaproszen(razem(stat(inviterId))) })
      : ui.fill(T().announceUnknown, { member: `<@${member.id}>` });
    if (ch) await ch.send(infoMsg(ui.quote(ui.e('invite'), tekst + (fake ? ` ${ui.code('konto młodsze niż ' + config.invites.fakeDays + ' dni - nie liczy się')}` : '')))).catch(() => {});
  }
  return inviterId;
}

async function onLeave(member) {
  const d = I();
  const j = d.joins[member.id];
  let inviterId = null;
  if (j && !j.left) {
    j.left = true;
    inviterId = j.inviterId;
    if (inviterId) konto(inviterId).left += 1;
    zapisz();
  }
  if (config.invites.leaveLog)
    await log(member.guild, 'Wyjście', [
      ui.quote(ui.e('leave'), ui.fill(T().leave, { user: `<@${member.id}> ${ui.code(member.user?.username || member.id)}` })),
      inviterId ? ui.row(ui.e('invite'), 'Zaprosił Go', `<@${inviterId}> ${ileZaproszen(razem(stat(inviterId)))}`) : null,
    ].filter(Boolean));
  return inviterId;
}

// ───────────── nagrody ─────────────
async function sprawdzNagrody(guild, uid) {
  const s = konto(uid);
  const ile = razem(s);
  for (const r of nagrody()) {
    if (ile < r.count || s.rewards.includes(r.count)) continue;
    s.rewards.push(r.count);
    zapisz();
    const rola = rolaNagrody(r);
    if (rola) await guild.members.fetch(uid).then((m) => m.roles.add(rola)).catch(() => {});
    const tekst = ui.fill(T().levelUp, { user: `<@${uid}>`, liczba: ileZaproszen(ile), nagroda: r.text }) + (r.claim ? `\n> -# ${ui.e('arrow')} ${ui.sep()} ${ui.fill(T().claimHint, { tickety: ids.channelMention('tickets') })}` : '');
    const ch = ids.channelId('invites') && (await guild.channels.fetch(ids.channelId('invites')).catch(() => null));
    if (ch) await ch.send(infoMsg(ui.quote(ui.e('party'), tekst), { mentions: { users: [uid] } })).catch(() => {});
    await log(guild, 'Nagroda Za Zaproszenia', [ui.row(ui.e('user'), 'Osoba', `<@${uid}>`), ui.row(ui.e('invite'), 'Zaproszenia', ui.code(ile)), ui.row(ui.e('gift'), 'Nagroda', r.text), r.claim ? ui.row(ui.e('warn'), 'Do Wydania', ui.code('administracja wydaje w grze')) : null].filter(Boolean));
  }
}

// ───────────── panel i widoki ─────────────
function linieNagrod() {
  return nagrody()
    .map((r) => ui.row(ui.e('gift'), ui.odm(r.count, 'Zaproszenie', 'Zaproszenia', 'Zaproszeń'), r.text))
    .join('\n');
}
function buildInvitesPanel() {
  return ui.panel({
    title: T().title,
    blocks: [ui.quote(ui.e('invite'), T().p1), linieNagrod(), ui.cta(T().cta)],
    rows: [
      ui.select('iv:menu', T().placeholder, [
        { label: 'Moje Zaproszenia', value: 'moje', emoji: ui.e('user') },
        { label: 'Topka Zapraszających', value: 'top', emoji: ui.e('crown') },
        { label: 'Mój Link', value: 'link', emoji: ui.e('link') },
      ]),
    ],
    banner: 'zaproszenia',
    footer: T().footer,
  });
}
registry.register('invites', () => buildInvitesPanel());

function buildMoje(uid, avatar, cudze = false) {
  const s = stat(uid);
  const ile = razem(s);
  const nast = nagrody().find((r) => r.count > ile);
  const poprz = [...nagrody()].reverse().find((r) => r.count <= ile)?.count || 0;
  return ui.panel({
    title: cudze ? 'Zaproszenia' : 'Moje Zaproszenia',
    blocks: [
      {
        text: [
          cudze ? ui.row(ui.e('user'), 'Gracz', `<@${uid}>`) : null,
          ui.row(ui.e('invite'), 'Zaproszenia', ui.code(ile)),
          ui.row(ui.e('ok'), 'Prawdziwe', ui.code(s.regular)),
          ui.row(ui.e('leave'), 'Wyszli', ui.code(s.left)),
          ui.row(ui.e('warn'), 'Fałszywe', ui.code(s.fake)),
          ui.row(ui.e('plus'), 'Bonus', ui.code(s.bonus)),
        ]
          .filter(Boolean)
          .join('\n'),
        thumbnail: avatar,
      },
      nast
        ? `${ui.row(ui.e('chart'), 'Do Nagrody', ui.code(`${ui.pasek((ile - poprz) / (nast.count - poprz))} ${ile}/${nast.count}`))}\n${ui.row(ui.e('gift'), 'Nagroda', nast.text)}`
        : ui.row(ui.e('crown'), 'Nagrody', ui.code('wszystkie zdobyte')),
    ],
    footer: T().footer,
    ephemeral: true,
  });
}
function buildTop(uid) {
  const lista = Object.entries(I().users)
    .map(([id, s]) => [id, razem(s)])
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);
  const medal = (i) => config.medals[i] || ui.e('medal');
  const moje = lista.findIndex(([id]) => id === uid);
  return ui.panel({
    title: 'Topka Zaproszeń',
    blocks: [
      lista.length ? lista.slice(0, 10).map(([id, n], i) => ui.quote(medal(i), `<@${id}> . ${ileZaproszen(n)}`)).join('\n') : ui.quote(ui.e('info'), '**Jeszcze** nikt nikogo nie zaprosił - __bądź pierwszy__!'),
      ui.row(ui.e('user'), 'Twoje Miejsce', moje >= 0 ? `${ui.code(`#${moje + 1}`)} . ${ileZaproszen(razem(stat(uid)))}` : ui.code('poza topką')),
    ],
    footer: T().footer,
    ephemeral: true,
  });
}

// stały link zaproszenia danej osoby (tworzony przez bota, przypisany do osoby)
async function mojLink(interaction) {
  const d = I();
  const kod = Object.entries(d.links).find(([, uid]) => uid === interaction.user.id)?.[0];
  if (kod) {
    const ist = await interaction.guild.invites.fetch(kod).catch(() => null);
    if (ist) return `https://discord.gg/${kod}`;
    delete d.links[kod];
  }
  const kanal = (await interaction.guild.channels.fetch(ids.channelId('verify') || ids.channelId('invites')).catch(() => null)) || interaction.channel;
  const inv = await kanal.createInvite({ maxAge: 0, maxUses: 0, unique: true, reason: `Link zaproszenia: ${interaction.user.username}` }).catch(() => null);
  if (!inv) return null;
  d.links[inv.code] = interaction.user.id;
  zapisz();
  onInviteCreate(inv);
  return inv.url;
}

async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (akcja !== 'menu') return null;
  const v = interaction.values[0];
  if (v === 'moje') await interaction.reply(buildMoje(interaction.user.id, interaction.user.displayAvatarURL({ extension: 'png', size: 256 })));
  else if (v === 'top') await interaction.reply(buildTop(interaction.user.id));
  else if (v === 'link') {
    const url = await mojLink(interaction);
    await interaction.reply(url ? ui.notice(`**Twój link:** ${url} - każdy, kto z niego wejdzie, __liczy się dla Ciebie__ 🔥`, 'ok') : ui.notice(config.texts.errors.generic, 'err'));
  }
  return registry.reset(interaction, 'invites');
}

// /zaproszenia bonus i reset
async function bonus(guild, uid, ile) {
  konto(uid).bonus += ile;
  zapisz();
  await sprawdzNagrody(guild, uid);
  return razem(stat(uid));
}
function reset(uid) {
  I().users[uid] = { regular: 0, left: 0, fake: 0, bonus: 0, rewards: [] };
  zapisz();
}

module.exports = { ileZaproszen, init, zaladuj, onInviteCreate, onInviteDelete, znajdzZaproszenie, onJoin, onLeave, stat, razem, buildInvitesPanel, buildMoje, buildTop, handle, bonus, reset, sprawdzNagrody, nagrody };
