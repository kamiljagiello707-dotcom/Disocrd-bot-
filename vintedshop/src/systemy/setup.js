// 🧱 /setup – bot sam buduje serwer: role, kategorie, kanały z uprawnieniami i wszystkie panele.
// Istniejących rzeczy nie rusza (szuka po zapisanym ID albo po nazwie), więc można odpalić go ponownie.
const { ChannelType, OverwriteType, PermissionFlagsBits: P } = require('../core/lib');
const config = require('../../config');
const client = require('../core/client');
const { panel, ok, err, C, EPH } = require('../core/ui');
const m = require('../core/miejsca');

const ROLE = [
  { key: 'obsluga', name: '🛠️ Obsługa', color: 0x09b1ba, hoist: true, perms: [P.ManageMessages, P.MuteMembers, P.MoveMembers] },
  { key: 'klient', name: '🛍️ Klient', color: 0x2ecc71, hoist: true },
  { key: 'zweryfikowany', name: '✅ Zweryfikowany', color: 0x99aab5 },
  { key: 'dropy', name: '🔔 Dropy', color: 0xf5b700, mentionable: false },
  { key: 'blacklista', name: '⛔ Blacklista', color: 0x5c1c1c },
];

// typ: all = widzi każdy (tylko czyta), ver = po weryfikacji (tylko czyta), staff = tylko zespół
const PLAN = [
  { cat: '📌 START', key: 'start', ch: [['regulamin', '📜・regulamin', 'all'], ['powitania', '👋・powitania', 'all']] },
  {
    cat: '🛍️ SKLEP',
    key: 'sklep',
    ch: [['katalog', '🛍️・katalog', 'ver'], ['produkty', '👕・produkty', 'ver'], ['klient', '👤・panel-klienta', 'ver'], ['opinie', '⭐・opinie', 'ver']],
  },
  { cat: '🎫 POMOC', key: 'pomoc', ch: [['tickety', '🎫・tickety', 'ver']] },
  { cat: '🛡️ BEZPIECZEŃSTWO', key: 'bezpieczenstwo', ch: [['oszusci', '🚨・oszuści', 'ver'], ['blacklista', '⛔・blacklista', 'ver']] },
  { cat: '🎉 KONKURSY', key: 'konkursy', ch: [['konkursy', '🎉・konkursy', 'ver']] },
  {
    cat: '🔒 ZESPÓŁ',
    key: 'zespol',
    ch: [['panelProduktow', '📦・panel-produktów', 'staff'], ['zgloszenia', '📥・zgłoszenia', 'staff'], ['logi', '📁・logi', 'staff']],
  },
];

const BOT = [P.ViewChannel, P.SendMessages, P.EmbedLinks, P.AttachFiles, P.ReadMessageHistory, P.ManageMessages, P.ManageChannels, P.AddReactions, P.MentionEveryone];
function uprawnienia(guild, typ) {
  const everyone = guild.roles.everyone.id;
  const ver = m.rolaId('zweryfikowany');
  const staff = m.staffRoleIds();
  const list = [{ id: client.user.id, type: OverwriteType.Member, allow: BOT }];
  const czytaj = [P.ViewChannel, P.ReadMessageHistory, P.AddReactions];
  if (typ === 'all') list.push({ id: everyone, type: OverwriteType.Role, allow: czytaj, deny: [P.SendMessages, P.CreatePublicThreads] });
  if (typ === 'ver') {
    if (ver) {
      list.push({ id: everyone, type: OverwriteType.Role, deny: [P.ViewChannel, P.SendMessages] });
      list.push({ id: ver, type: OverwriteType.Role, allow: czytaj, deny: [P.SendMessages, P.CreatePublicThreads] });
    } else list.push({ id: everyone, type: OverwriteType.Role, allow: czytaj, deny: [P.SendMessages, P.CreatePublicThreads] });
  }
  if (typ === 'staff') list.push({ id: everyone, type: OverwriteType.Role, deny: [P.ViewChannel] });
  for (const r of staff) list.push({ id: r, type: OverwriteType.Role, allow: [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.AttachFiles, P.EmbedLinks] });
  return list;
}

// panele wysyłane przez /setup i /panel
function PANELE() {
  const kt = require('./katalog');
  return {
    regulamin: { name: '📜 Regulamin + weryfikacja', kanal: 'regulamin', build: () => require('./regulamin').panelRegulaminu() },
    katalog: { name: '🛍️ Katalog', kanal: 'katalog', build: () => kt.katalog() },
    produktyPanel: { name: '📦 Panel produktów (zespół)', kanal: 'panelProduktow', build: () => kt.panelZespolu() },
    tickety: { name: '🎫 Tickety', kanal: 'tickety', build: () => require('./tickety').panelTicketow() },
    klient: { name: '👤 Panel klienta', kanal: 'klient', build: () => require('./klient').panelKlienta() },
    opinie: { name: '⭐ Opinie', kanal: 'opinie', sticky: true, build: () => require('./opinie').panelOpinii() },
    blacklista: { name: '⛔ Blacklista', kanal: 'blacklista', sticky: true, build: () => require('./blacklista').panelBlacklisty() },
    oszusci: { name: '🚨 Oszuści', kanal: 'oszusci', sticky: true, build: () => require('./oszusci').panelOszustow() },
  };
}

async function wyslijPanel(key, ch) {
  const p = PANELE()[key];
  const msg = await ch.send(p.build().msg());
  m.savePanel(key, ch.id, msg.id);
  if (p.sticky) {
    m.setup.data.sticky = m.setup.data.sticky || {};
    m.setup.data.sticky[ch.id] = msg.id;
    m.setup.save();
  }
  return msg;
}

async function zbuduj(guild) {
  const raport = { role: [], kanaly: [], panele: [], bledy: [] };
  const me = guild.members.me || (await guild.members.fetchMe());
  const brak = [P.ManageRoles, P.ManageChannels].filter((x) => !me.permissions.has(x));
  if (brak.length) throw new Error('Bot potrzebuje uprawnień **Zarządzanie rolami** i **Zarządzanie kanałami** (najprościej: Administrator).');
  m.setup.data.guildId = guild.id;

  // 1) role
  const roles = await guild.roles.fetch();
  for (const r of ROLE) {
    const id = m.rolaId(r.key);
    let role = (id && roles.get(id)) || roles.find((x) => x.name === r.name);
    if (!role) {
      role = await guild.roles.create({ name: r.name, color: r.color, hoist: Boolean(r.hoist), mentionable: false, permissions: r.perms || [], reason: '/setup' }).catch((e) => {
        raport.bledy.push(`Rola ${r.name}: ${e.message}`);
        return null;
      });
      if (role) raport.role.push(role.name);
    }
    if (role && !require('../core/util').isId(config.roles[r.key])) m.setup.data.roles[r.key] = role.id;
  }
  m.setup.save();

  // 2) kanały
  const all = await guild.channels.fetch();
  for (const sekcja of PLAN) {
    let cat = all.find((c) => c?.type === ChannelType.GuildCategory && c.name === sekcja.cat);
    if (!cat) {
      cat = await guild.channels.create({ name: sekcja.cat, type: ChannelType.GuildCategory, permissionOverwrites: sekcja.key === 'zespol' ? uprawnienia(guild, 'staff') : undefined });
      raport.kanaly.push(sekcja.cat);
    }
    for (const [key, name, typ] of sekcja.ch) {
      const id = m.kanalId(key);
      let ch = (id && all.get(id)) || all.find((c) => c?.type === ChannelType.GuildText && c.name.replace(/-\d+$/, '') === name);
      if (!ch) {
        ch = await guild.channels.create({ name, type: ChannelType.GuildText, parent: cat.id, permissionOverwrites: uprawnienia(guild, typ) }).catch((e) => {
          raport.bledy.push(`#${name}: ${e.message}`);
          return null;
        });
        if (ch) raport.kanaly.push(`#${name}`);
      }
      if (ch && !require('../core/util').isId(config.channels[key])) m.setup.data.channels[key] = ch.id;
    }
  }
  m.setup.save();
  // kategoria na tickety
  await require('./tickety')
    .kategoriaTicketow(guild)
    .catch((e) => raport.bledy.push(`Kategoria ticketów: ${e.message}`));

  // 3) panele (tylko te, których jeszcze nie ma)
  for (const [key, p] of Object.entries(PANELE())) {
    const ch = await m.kanal(guild, p.kanal);
    if (!ch) continue;
    const zap = m.getPanel(key);
    const istnieje = zap && zap.channelId === ch.id && (await ch.messages.fetch(zap.messageId).catch(() => null));
    if (istnieje) continue;
    await wyslijPanel(key, ch)
      .then(() => raport.panele.push(p.name))
      .catch((e) => raport.bledy.push(`Panel ${p.name}: ${e.message}`));
  }
  return raport;
}

module.exports = {
  id: 'su',
  PANELE,
  wyslijPanel,
  commands: {
    setup: async (i) => {
      if (!m.isAdmin(i.member)) return i.reply(err('/setup może odpalić tylko administrator.'));
      await i.deferReply({ flags: EPH });
      try {
        const r = await zbuduj(i.guild);
        const lista = (arr) => (arr.length ? arr.map((x) => `\`${x}\``).join(', ') : '_nic nowego_');
        return i.editReply(
          panel(r.bledy.length ? C.warn : C.ok)
            .text(`## 🧱 Serwer gotowy!`, `${config.shopEmoji} **${config.shopName}** – wszystko ustawione.`)
            .sep()
            .text(`**🎭 Nowe role:** ${lista(r.role)}`, `**📁 Nowe kanały:** ${lista(r.kanaly)}`, `**🧩 Wysłane panele:** ${lista(r.panele)}`)
            .text(r.bledy.length ? `**⚠️ Problemy:**\n${r.bledy.map((x) => `• ${x}`).join('\n')}` : null)
            .sep()
            .text(
              '**Co dalej:**',
              `1. Przeciągnij rolę bota **nad** wszystkie role sklepu (Ustawienia serwera → Role).`,
              `2. Daj zespołowi rolę <@&${m.rolaId('obsluga')}>.`,
              `3. Dodaj pierwszy produkt w <#${m.kanalId('panelProduktow')}> ➕`,
            )
            .foot('/setup można odpalić jeszcze raz – nic się nie zdubluje')
            .eph(),
        );
      } catch (e) {
        console.error('Setup:', e);
        return i.editReply(err(e.message, 'Nie udało się zbudować serwera'));
      }
    },
    panel: async (i) => {
      if (!m.isAdmin(i.member)) return i.reply(err('Panele wysyła administrator.'));
      const key = i.options.getString('typ');
      const p = PANELE()[key];
      await i.deferReply({ flags: EPH });
      const msg = await wyslijPanel(key, i.channel).catch((e) => e);
      if (msg instanceof Error) return i.editReply(err(`Nie udało się wysłać panelu (\`${msg.message}\`).`));
      return i.editReply(ok(`Wysłano **${p.name}** – od teraz bot odświeża ten panel tutaj.`));
    },
  },
};
