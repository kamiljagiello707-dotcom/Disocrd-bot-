// 🧱 /setup – bot sam stawia serwer: role, kategorie, kanały z licznikami, uprawnienia i panele.
// Istniejących rzeczy nie rusza (szuka po zapisanym ID albo nazwie) – można odpalić jeszcze raz.
// /panel typ – wysyła jeden panel na bieżący kanał.
const { ChannelType, OverwriteType, PermissionFlagsBits: P } = require('../core/lib');
const config = require('../core/config');
const client = require('../core/client');
const { panel, ok, err, L, k, EPH } = require('../ui/panel');
const m = require('../core/miejsca');
const u = require('../core/util');

const ROLE = [
  { key: 'support', name: '🛠️ Support', color: config.color, hoist: true, perms: [P.ManageMessages] },
  { key: 'klient', name: '💜 Klient', color: 0x22c55e, hoist: true },
  { key: 'restock', name: '🔔 Restock', color: 0xf5b700 },
];

// czytaj = widzi i czyta • pisze = widzi i pisze (legit) • reaguje = czyta + reakcje • zespol = tylko support
const PLAN = [
  {
    cat: `${'💜'} ${config.shopName.toUpperCase()}`,
    ch: [
      ['cennik', '🛒・cennik', 'czytaj'],
      ['platnosci', '💳・płatności', 'czytaj'],
      ['restock', '📦・restock', 'czytaj'],
      ['statystyki', '📊・statystyki', 'czytaj'],
      ['konkursy', '🎉・konkursy', 'czytaj'],
    ],
  },
  { cat: '🎫 POMOC', ch: [['tickety', '🎫・tickety', 'czytaj'], ['panelKlienta', '👤・panel-klienta', 'czytaj']] },
  {
    cat: '⭐ OPINIE',
    ch: [
      ['opinie', '⭐・opinie→0', 'czytaj'],
      ['legit', '✅・legit-check→0', 'pisze'],
      ['legitReakcje', '❓・zaznacz-reakcje→0', 'reaguje'],
    ],
  },
  { cat: '🔒 ZESPÓŁ', ch: [['logi', '📁・logi', 'zespol']] },
];

const BOT = [P.ViewChannel, P.SendMessages, P.EmbedLinks, P.AttachFiles, P.ReadMessageHistory, P.ManageMessages, P.ManageChannels, P.AddReactions, P.MentionEveryone];
function uprawnienia(guild, typ) {
  const lista = [{ id: client.user.id, type: OverwriteType.Member, allow: BOT }];
  const ev = guild.roles.everyone.id;
  if (typ === 'czytaj') lista.push({ id: ev, type: OverwriteType.Role, allow: [P.ViewChannel, P.ReadMessageHistory], deny: [P.SendMessages, P.AddReactions, P.CreatePublicThreads] });
  if (typ === 'pisze') lista.push({ id: ev, type: OverwriteType.Role, allow: [P.ViewChannel, P.ReadMessageHistory, P.SendMessages], deny: [P.CreatePublicThreads, P.AttachFiles] });
  if (typ === 'reaguje') lista.push({ id: ev, type: OverwriteType.Role, allow: [P.ViewChannel, P.ReadMessageHistory, P.AddReactions], deny: [P.SendMessages, P.CreatePublicThreads] });
  if (typ === 'zespol') lista.push({ id: ev, type: OverwriteType.Role, deny: [P.ViewChannel] });
  const sup = m.rolaId('support');
  if (sup) lista.push({ id: sup, type: OverwriteType.Role, allow: [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.ManageMessages] });
  return lista;
}

function PANELE() {
  return {
    cennik: { name: '🛒 Cennik', kanal: 'cennik', build: () => require('./cennik').panelCennika() },
    platnosci: { name: '💳 Metody płatności', kanal: 'platnosci', build: () => require('./cennik').panelPlatnosci() },
    tickety: { name: '🎫 Tickety', kanal: 'tickety', build: () => require('./tickety').panelTicketow() },
    panelKlienta: { name: '👤 Panel klienta', kanal: 'panelKlienta', build: () => require('./klient').panelKlienta() },
    opinie: { name: '⭐ Opinie', kanal: 'opinie', sticky: true, build: () => require('./opinie').panelOpinii() },
    legit: { name: '✅ Legit check', kanal: 'legit', sticky: true, build: () => require('./legit').panelLegit() },
    legitReakcje: { name: '❓ Czy jesteśmy legit (reakcje)', kanal: 'legitReakcje', reakcje: true, build: () => require('./legit').panelReakcji() },
  };
}

async function wyslijPanel(key, ch) {
  const p = PANELE()[key];
  const msg = await ch.send(p.build().msg());
  m.savePanel(key, ch.id, msg.id);
  if (p.sticky) {
    m.setup.data.sticky[ch.id] = msg.id;
    m.setup.save();
  }
  if (p.reakcje) {
    await msg.react('✅').catch(() => {});
    await msg.react('❌').catch(() => {});
  }
  return msg;
}

async function zbuduj(guild) {
  const raport = { role: [], kanaly: [], panele: [], bledy: [] };
  const me = guild.members.me || (await guild.members.fetchMe());
  if (![P.ManageRoles, P.ManageChannels].every((x) => me.permissions.has(x))) throw new Error('Bot potrzebuje uprawnień **Zarządzanie rolami** i **Zarządzanie kanałami** (najprościej: __Administrator__).');
  m.setup.data.guildId = guild.id;
  const roles = await guild.roles.fetch();
  for (const r of ROLE) {
    let role = (m.rolaId(r.key) && roles.get(m.rolaId(r.key))) || roles.find((x) => x.name === r.name);
    if (!role) {
      role = await guild.roles.create({ name: r.name, color: r.color, hoist: Boolean(r.hoist), permissions: r.perms || [], reason: '/setup' }).catch((e) => {
        raport.bledy.push(`Rola ${r.name}: ${e.message}`);
        return null;
      });
      if (role) raport.role.push(role.name);
    }
    if (role && !u.isId(config.roles?.[r.key])) m.setup.data.roles[r.key] = role.id;
  }
  m.setup.save();
  const all = await guild.channels.fetch();
  for (const s of PLAN) {
    let cat = all.find((c) => c?.type === ChannelType.GuildCategory && c.name === s.cat);
    if (!cat) {
      cat = await guild.channels.create({ name: s.cat, type: ChannelType.GuildCategory, permissionOverwrites: s.cat.includes('ZESPÓŁ') ? uprawnienia(guild, 'zespol') : undefined });
      raport.kanaly.push(s.cat);
    }
    for (const [key, name, typ] of s.ch) {
      const id = m.kanalId(key);
      let ch = (id && all.get(id)) || all.find((c) => c?.type === ChannelType.GuildText && c.name.replace(/→\d+$/, '') === name.replace(/→\d+$/, ''));
      if (!ch) {
        ch = await guild.channels.create({ name, type: ChannelType.GuildText, parent: cat.id, permissionOverwrites: uprawnienia(guild, typ) }).catch((e) => {
          raport.bledy.push(`#${name}: ${e.message}`);
          return null;
        });
        if (ch) raport.kanaly.push(`#${name}`);
      }
      if (ch && !u.isId(config.channels?.[key])) m.setup.data.channels[key] = ch.id;
    }
  }
  m.setup.save();
  await require('./tickety')
    .kategoriaTicketow(guild)
    .catch((e) => raport.bledy.push(`Kategoria ticketów: ${e.message}`));
  for (const [key, p] of Object.entries(PANELE())) {
    const ch = await m.kanal(guild, p.kanal);
    if (!ch) continue;
    const zap = m.getPanel(key);
    if (zap && zap.channelId === ch.id && (await ch.messages.fetch(zap.messageId).catch(() => null))) continue;
    await wyslijPanel(key, ch)
      .then(() => raport.panele.push(p.name))
      .catch((e) => raport.bledy.push(`Panel ${p.name}: ${e.message}`));
  }
  return raport;
}

module.exports = {
  id: 'su',
  PANELE,
  commands: {
    setup: async (i) => {
      if (!m.isAdmin(i.member)) return i.reply(err('Hola hola 😅 – to **tylko dla __administracji__**.'));
      await i.deferReply({ flags: EPH });
      try {
        const r = await zbuduj(i.guild);
        const lista = (a) => (a.length ? a.map(k).join(' ') : k('nic nowego'));
        return i.editReply(
          panel(r.bledy.length ? 0xf5b700 : 0x22c55e)
            .header('Setup')
            .sep()
            .q(L('check', '**Serwer** postawiony – **lecimy**! 🔥'), L('users', `**Nowe role:** ${lista(r.role)}`), L('pin', `**Nowe kanały:** ${lista(r.kanaly)}`), L('box', `**Wysłane panele:** ${lista(r.panele)}`))
            .q(r.bledy.length ? [L('bell', '**Problemy:**'), ...r.bledy.map((x) => `• ${x}`)] : null)
            .q(
              L('arrow', '**Co dalej:**'),
              '1. Przeciągnij rolę bota **nad** role sklepu (Ustawienia serwera → Role)',
              `2. Daj ekipie rolę <@&${m.rolaId('support')}>`,
              '3. Wrzuć kody do magazynu: **/magazyn dodaj** 📦',
            )
            .foot('Setup')
            .eph(),
        );
      } catch (e) {
        console.error('Setup:', e);
        return i.editReply(err(`Ups, **coś się wysypało** 😬 ${e.message}`, 'Setup'));
      }
    },
    panel: async (i) => {
      if (!m.isAdmin(i.member)) return i.reply(err('Hola hola 😅 – to **tylko dla __administracji__**.'));
      const key = i.options.getString('typ');
      await i.deferReply({ flags: EPH });
      const msg = await wyslijPanel(key, i.channel).catch((e) => e);
      if (msg instanceof Error) return i.editReply(err(`Ups, **coś się wysypało** 😬 ${k(msg.message)}`));
      return i.editReply(ok(`Panel **${PANELE()[key].name}** wysłany – od teraz bot __odświeża go tutaj__ 🔥`, 'Panel'));
    },
  },
};
