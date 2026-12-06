// ╭──────────────────────────────────────────────╮
// │        Konkursy (giveaway) i Promocje          │
// ╰──────────────────────────────────────────────╯
const fs = require('fs');
const path = require('path');
const { randomInt } = require('crypto');
const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ContainerBuilder,
  SlashCommandBuilder,
  PermissionFlagsBits,
  AttachmentBuilder,
  ChannelType,
  parseEmoji,
} = require('discord.js');

module.exports = function features({ client, config, shopContainer, notice, text, isStaff, S, V2, EPH }) {
  // ───────────── zapis ─────────────
  const DATA_DIR = path.join(__dirname, '..', 'data');
  const FILE = path.join(DATA_DIR, 'features.json');
  let db;
  try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { db = {}; }
  db.giveaways ||= {};
  db.promos ||= {};
  const save = () => {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(db, null, 2));
  };

  const now = () => Math.floor(Date.now() / 1000);
  const E = (k) => (config.emojis && config.emojis[k]) || '';
  const BE = (k) => parseEmoji(E(k)) || undefined; // emotka do przycisku
  const plural = (n, one, few, many) => {
    if (n === 1) return one;
    const d = n % 10, dd = n % 100;
    return d >= 2 && d <= 4 && (dd < 12 || dd > 14) ? few : many;
  };
  // „1d 2h 30m”, „45m”, „2h” → sekundy
  function parseTime(str) {
    if (!str) return 0;
    let total = 0;
    const re = /(\d+)\s*(d|h|m|s)/gi;
    let m;
    while ((m = re.exec(str))) total += Number(m[1]) * { d: 86400, h: 3600, m: 60, s: 1 }[m[2].toLowerCase()];
    return total;
  }

  // baner dla danej funkcji (np. assets/konkurs.png); jeśli brak – główny baner z configu
  function image(kind) {
    const file = config[`${kind}Banner`];
    const p = file && path.join(__dirname, '..', file);
    if (p && fs.existsSync(p)) return { src: `attachment://${kind}.png`, files: [new AttachmentBuilder(p, { name: `${kind}.png` })] };
    return { src: null, files: null }; // null = shopContainer użyje głównego banera
  }
  const mainBannerFiles = () => {
    const p = config.bannerFile && path.join(__dirname, '..', config.bannerFile);
    return !config.bannerUrl && p && fs.existsSync(p) ? [new AttachmentBuilder(p, { name: 'banner.png' })] : [];
  };
  const filesFor = (kind) => image(kind).files || mainBannerFiles();

  // ping roli osobną wiadomością (wiadomości V2 nie mają zwykłej treści)
  async function ping(channel, roleId, everyone = false) {
    if (everyone) return channel.send({ content: '@everyone', allowedMentions: { parse: ['everyone'] } }).catch(() => {});
    if (roleId) return channel.send({ content: `<@&${roleId}>`, allowedMentions: { roles: [roleId] } }).catch(() => {});
  }

  // ═════════════════════ KONKURSY ═════════════════════
  function giveawayRows(g, ended = false) {
    const n = g.entries.length;
    return [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('gw_join')
          .setLabel(ended ? 'Konkurs zakończony' : 'Kliknij, aby dołączyć do konkursu!')
          .setEmoji(BE(ended ? 'lock' : 'join'))
          .setStyle(ended ? ButtonStyle.Secondary : ButtonStyle.Success)
          .setDisabled(ended),
      ),
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('gw_count')
          .setLabel(`W konkursie ${n === 1 ? 'wzięła' : 'wzięło'} udział ${n} ${plural(n, 'osoba', 'osoby', 'osób')}!`)
          .setEmoji(BE('users'))
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(true),
      ),
    ];
  }

  function renderGiveaway(g) {
    const ended = !!g.ended;
    const info = [
      `> ${E('gift')} ${S} **Nagrodą w konkursie jest:** \`${g.prize}\``,
      `> ${E('users')} ${S} **Nagrodę może wygrać:** \`${g.winners} ${plural(g.winners, 'osoba', 'osoby', 'osób')}\``,
      ended ? `> ${E('clock')} ${S} **Zakończono:** <t:${g.endsAt}:F>` : `> ${E('clock')} ${S} **Koniec:** <t:${g.endsAt}:R> (<t:${g.endsAt}:F>)`,
      `> ${E('check')} ${S} **Wymagania:** ${g.roleId ? `<@&${g.roleId}>` : ''}${g.roleId && g.requirements ? ' + ' : ''}${g.requirements ? `\`${g.requirements}\`` : g.roleId ? '' : '`brak`'}`,
      `> ${E('crown')} ${S} **Organizator:** <@${g.hostId}>`,
    ];
    if (ended) {
      info.push(
        g.winnerIds.length
          ? `> ${E('trophy')} ${S} **${plural(g.winnerIds.length, 'Zwycięzca', 'Zwycięzcy', 'Zwycięzcy')}:** ${g.winnerIds.map((id) => `<@${id}>`).join(', ')}`
          : `> ${E('users')} ${S} **Brak zwycięzców** – nikt nie dołączył do konkursu.`,
      );
    }
    const blocks = [[info.join('\n')]];
    return shopContainer({
      title: ended ? 'Konkurs zakończony' : 'Konkurs',
      blocks,
      rows: giveawayRows(g, ended),
      color: ended ? 0x64748b : config.color,
      image: image('giveaway').src,
      bannerFirst: true,
    });
  }

  // odświeżanie licznika z opóźnieniem (żeby nie spamować edycjami przy wielu kliknięciach)
  const pending = new Map();
  function scheduleGiveawayRefresh(messageId) {
    if (pending.has(messageId)) return;
    pending.set(messageId, setTimeout(async () => {
      pending.delete(messageId);
      const g = db.giveaways[messageId];
      if (!g) return;
      const ch = client.channels.cache.get(g.channelId);
      const msg = await ch?.messages.fetch(messageId).catch(() => null);
      if (msg) await msg.edit({ components: [renderGiveaway(g)], flags: V2 }).catch((e) => console.error('Konkurs edit:', e.message));
    }, 2500));
  }

  async function pickWinners(guild, pool, count) {
    const valid = [];
    for (const id of pool) {
      const m = await guild.members.fetch(id).catch(() => null);
      if (m) valid.push(id);
    }
    const winners = [];
    while (winners.length < count && valid.length) winners.push(valid.splice(randomInt(valid.length), 1)[0]);
    return winners;
  }

  async function announceWinners(channel, g, winners, reroll = false) {
    const body = winners.length
      ? `> ${E('join')} ${S} **Gratulacje** ${winners.map((id) => `<@${id}>`).join(', ')}!\n` +
        `> ${E('gift')} ${S} ${winners.length > 1 ? 'Wygraliście' : 'Wygrałeś/aś'}: **${g.prize}**\n` +
        `> ${E('ticket')} ${S} Odbierz nagrodę, otwierając ticket **Odbiór nagrody**.`
      : `> ${E('users')} ${S} Nie udało się wylosować zwycięzcy w konkursie **${g.prize}**.`;
    await channel.send({
      components: [new ContainerBuilder().setAccentColor(config.colorSuccess).addTextDisplayComponents(text(`### ${E('trophy')} ${reroll ? 'Ponowne losowanie' : 'Wyniki konkursu'}\n${body}`))],
      flags: V2,
      allowedMentions: { users: winners },
    }).catch(() => {});
  }

  async function endGiveaway(messageId) {
    const g = db.giveaways[messageId];
    if (!g || g.ended) return null;
    g.ended = true;
    save();
    const channel = await client.channels.fetch(g.channelId).catch(() => null);
    if (!channel) return g;
    g.winnerIds = await pickWinners(channel.guild, g.entries, g.winners);
    g.endsAt = Math.min(g.endsAt, now());
    save();
    const msg = await channel.messages.fetch(messageId).catch(() => null);
    if (msg) await msg.edit({ components: [renderGiveaway(g)], flags: V2 }).catch(() => {});
    await announceWinners(channel, g, g.winnerIds);
    return g;
  }

  // ═════════════════════ PROMOCJE ═════════════════════
  function promoRows(p, ended = false) {
    return [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('promo_buy')
          .setLabel(ended ? 'Promocja zakończona' : 'Kup teraz!')
          .setEmoji(BE(ended ? 'lock' : 'cart'))
          .setStyle(ended ? ButtonStyle.Secondary : ButtonStyle.Success)
          .setDisabled(ended),
      ),
    ];
  }

  function renderPromo(p) {
    const ended = !!p.ended;
    const price = p.oldPrice ? `~~${p.oldPrice}~~ ➜ **${p.price}**` : `**${p.price}**`;
    const lines = [
      `> ${E('cart')} ${S} **Produkt:** \`${p.product}\``,
      `> ${E('money')} ${S} **Cena:** ${price}`,
    ];
    if (p.code) lines.push(`> ${E('tag')} ${S} **Kod rabatowy:** \`${p.code}\``);
    if (p.endsAt) lines.push(ended ? `> ${E('clock')} ${S} **Zakończono:** <t:${p.endsAt}:F>` : `> ${E('clock')} ${S} **Promocja kończy się:** <t:${p.endsAt}:R> (<t:${p.endsAt}:F>)`);
    else if (!ended) lines.push(`> ${E('clock')} ${S} **Czas trwania:** \`do odwołania\``);
    if (p.limit) lines.push(`> ${E('box')} ${S} **Liczba sztuk:** \`${Math.max(0, p.limit - p.buyers.length)}/${p.limit}\``);
    if (p.description) lines.push(...p.description.split('\n').map((l) => `> ${l}`));
    if (ended) lines.push(`> ${E('lock')} ${S} **Promocja zakończona.**`);
    const blocks = [[lines.join('\n')]];
    return shopContainer({
      title: ended ? 'Promocja zakończona' : 'Promocja',
      blocks,
      rows: promoRows(p, ended),
      color: ended ? 0x64748b : config.color,
      image: image('promo').src,
      bannerFirst: true,
    });
  }

  async function endPromo(messageId) {
    const p = db.promos[messageId];
    if (!p || p.ended) return null;
    p.ended = true;
    if (!p.endsAt || p.endsAt > now()) p.endsAt = now();
    save();
    const channel = await client.channels.fetch(p.channelId).catch(() => null);
    const msg = await channel?.messages.fetch(messageId).catch(() => null);
    if (msg) await msg.edit({ components: [renderPromo(p)], flags: V2 }).catch(() => {});
    return p;
  }

  // formularz zamówienia (kategoria ticketów z configu) z uzupełnionym produktem i kodem
  function orderModal(p) {
    const catId = config.promoTicketCategory || 'zamowienie';
    const cat = config.categories.find((c) => c.id === catId) || config.categories[0];
    const modal = new ModalBuilder().setCustomId(`ticket_modal_${cat.id}`).setTitle(`🛒 Promocja ${S} ${config.shopName}`.slice(0, 45));
    for (const q of cat.questions.slice(0, 5)) {
      const input = new TextInputBuilder()
        .setCustomId(q.id)
        .setLabel(q.label)
        .setPlaceholder(q.placeholder || '')
        .setStyle(q.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
        .setRequired(q.required !== false)
        .setMaxLength(q.style === 'paragraph' ? 1000 : 100);
      if (q.id === 'produkt') input.setValue(`${p.product} (promocja – ${p.price})`.slice(0, 100));
      if (q.id === 'ilosc') input.setValue('1');
      if (q.id === 'znizka' && p.code) input.setValue(p.code.slice(0, 100));
      modal.addComponents(new ActionRowBuilder().addComponents(input));
    }
    return modal;
  }

  // ═════════════════════ TIMER ═════════════════════
  async function tick() {
    const t = now();
    for (const [id, g] of Object.entries(db.giveaways)) if (!g.ended && g.endsAt <= t) await endGiveaway(id).catch(console.error);
    for (const [id, p] of Object.entries(db.promos)) if (!p.ended && p.endsAt && p.endsAt <= t) await endPromo(id).catch(console.error);
  }
  client.once('ready', () => {
    tick();
    setInterval(tick, 15_000);
  });

  // ═════════════════════ KOMENDY ═════════════════════
  const textChannel = (o) => o.setName('kanal').setDescription('Kanał (domyślnie ten)').addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement);
  const commands = [
    new SlashCommandBuilder()
      .setName('konkurs')
      .setDescription('🎉 Konkursy (giveaway)')
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
      .addSubcommand((s) =>
        s.setName('start').setDescription('🎉 Rozpocznij konkurs')
          .addStringOption((o) => o.setName('nagroda').setDescription('np. 300 PLN, Bot Exchange').setRequired(true).setMaxLength(100))
          .addStringOption((o) => o.setName('czas').setDescription('Ile ma trwać, np. 1d, 12h, 30m, 2d 6h').setRequired(true))
          .addIntegerOption((o) => o.setName('zwyciezcy').setDescription('Ile osób wygra (domyślnie 1)').setMinValue(1).setMaxValue(50))
          .addRoleOption((o) => o.setName('wymagana_rola').setDescription('Rola potrzebna do udziału (np. Zweryfikowany)'))
          .addStringOption((o) => o.setName('wymagania').setDescription('Dodatkowe wymagania (tekst), np. zaproś 1 osobę').setMaxLength(100))
          .addRoleOption((o) => o.setName('ping').setDescription('Rola do oznaczenia (np. @Konkursy)'))
          .addBooleanOption((o) => o.setName('everyone').setDescription('Oznaczyć @everyone?'))
          .addChannelOption(textChannel))
      .addSubcommand((s) => s.setName('zakoncz').setDescription('⏹️ Zakończ konkurs teraz i wylosuj zwycięzców')
        .addStringOption((o) => o.setName('id').setDescription('ID wiadomości konkursu').setRequired(true).setAutocomplete(true)))
      .addSubcommand((s) => s.setName('reroll').setDescription('🔁 Wylosuj ponownie')
        .addStringOption((o) => o.setName('id').setDescription('ID wiadomości konkursu').setRequired(true).setAutocomplete(true))
        .addIntegerOption((o) => o.setName('ilosc').setDescription('Ile osób wylosować (domyślnie 1)').setMinValue(1).setMaxValue(50)))
      .addSubcommand((s) => s.setName('usun').setDescription('🗑️ Usuń konkurs bez losowania')
        .addStringOption((o) => o.setName('id').setDescription('ID wiadomości konkursu').setRequired(true).setAutocomplete(true)))
      .addSubcommand((s) => s.setName('lista').setDescription('📋 Lista trwających konkursów')),
    new SlashCommandBuilder()
      .setName('promocja')
      .setDescription('💸 Promocje')
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
      .addSubcommand((s) =>
        s.setName('start').setDescription('💸 Ogłoś promocję')
          .addStringOption((o) => o.setName('produkt').setDescription('np. Bot Exchange').setRequired(true).setMaxLength(60))
          .addStringOption((o) => o.setName('cena').setDescription('Cena w promocji, np. 10 zł').setRequired(true).setMaxLength(30))
          .addStringOption((o) => o.setName('stara_cena').setDescription('Normalna cena (zostanie przekreślona), np. 30 zł').setMaxLength(30))
          .addStringOption((o) => o.setName('czas').setDescription('Ile ma trwać, np. 1d, 12h (puste = do odwołania)'))
          .addStringOption((o) => o.setName('opis').setDescription('Opis, nowa linia: \\n').setMaxLength(800))
          .addStringOption((o) => o.setName('kod').setDescription('Kod rabatowy (wpisze się w zamówieniu)').setMaxLength(40))
          .addIntegerOption((o) => o.setName('limit').setDescription('Ile sztuk w promocji').setMinValue(1).setMaxValue(10000))
          .addRoleOption((o) => o.setName('ping').setDescription('Rola do oznaczenia (np. @Promocje)'))
          .addBooleanOption((o) => o.setName('everyone').setDescription('Oznaczyć @everyone?'))
          .addChannelOption(textChannel))
      .addSubcommand((s) => s.setName('zakoncz').setDescription('⏹️ Zakończ promocję')
        .addStringOption((o) => o.setName('id').setDescription('ID wiadomości promocji').setRequired(true).setAutocomplete(true)))
      .addSubcommand((s) => s.setName('lista').setDescription('📋 Lista aktywnych promocji')),
  ].map((c) => c.toJSON());

  // ═════════════════════ INTERAKCJE ═════════════════════
  async function handle(interaction) {
    // podpowiedzi ID (autocomplete)
    if (interaction.isAutocomplete() && ['konkurs', 'promocja'].includes(interaction.commandName)) {
      const sub = interaction.options.getSubcommand();
      const typed = String(interaction.options.getFocused() || '').toLowerCase();
      const isGw = interaction.commandName === 'konkurs';
      const list = Object.entries(isGw ? db.giveaways : db.promos)
        .filter(([, x]) => x.guildId === interaction.guildId && (sub === 'reroll' ? x.ended : sub === 'usun' ? true : !x.ended))
        .map(([id, x]) => ({ name: `${isGw ? x.prize : x.product} ${x.ended ? '(zakończony)' : ''} • ${id}`.slice(0, 100), value: id }))
        .filter((o) => o.name.toLowerCase().includes(typed))
        .slice(-25);
      await interaction.respond(list).catch(() => {});
      return true;
    }

    // ── /konkurs ──
    if (interaction.isChatInputCommand() && interaction.commandName === 'konkurs') {
      const sub = interaction.options.getSubcommand();
      if (sub === 'start') {
        const secs = parseTime(interaction.options.getString('czas'));
        if (secs < 60) { await interaction.reply(notice('Podaj poprawny czas, min. 1 minuta (np. `1d`, `12h`, `30m`).')); return true; }
        const channel = interaction.options.getChannel('kanal') || interaction.channel;
        await interaction.deferReply({ flags: EPH });
        const g = {
          guildId: interaction.guildId,
          channelId: channel.id,
          hostId: interaction.user.id,
          prize: interaction.options.getString('nagroda'),
          winners: interaction.options.getInteger('zwyciezcy') || 1,
          roleId: interaction.options.getRole('wymagana_rola')?.id || null,
          requirements: interaction.options.getString('wymagania') || null,
          endsAt: now() + secs,
          entries: [],
          winnerIds: [],
          ended: false,
        };
        await ping(channel, interaction.options.getRole('ping')?.id || config.giveawayPingRoleId, interaction.options.getBoolean('everyone'));
        const msg = await channel.send({ components: [renderGiveaway(g)], files: filesFor('giveaway'), flags: V2 });
        db.giveaways[msg.id] = g;
        save();
        await interaction.editReply(notice(`Konkurs wystartował ➜ ${msg.url}\nID: \`${msg.id}\``, true));
        return true;
      }
      if (sub === 'lista') {
        const list = Object.entries(db.giveaways).filter(([, g]) => g.guildId === interaction.guildId && !g.ended);
        await interaction.reply(
          notice(list.length ? list.map(([id, g]) => `🎉 **${g.prize}** • koniec <t:${g.endsAt}:R> • ${g.entries.length} os. • \`${id}\``).join('\n') : 'Brak trwających konkursów.', true),
        );
        return true;
      }
      const id = interaction.options.getString('id');
      const g = db.giveaways[id];
      if (!g || g.guildId !== interaction.guildId) { await interaction.reply(notice('Nie znaleziono konkursu o takim ID.')); return true; }
      if (sub === 'zakoncz') {
        if (g.ended) { await interaction.reply(notice('Ten konkurs już się zakończył. Użyj `/konkurs reroll`.')); return true; }
        await interaction.deferReply({ flags: EPH });
        await endGiveaway(id);
        await interaction.editReply(notice('Konkurs zakończony, zwycięzcy wylosowani!', true));
        return true;
      }
      if (sub === 'reroll') {
        if (!g.ended) { await interaction.reply(notice('Konkurs jeszcze trwa. Najpierw go zakończ.')); return true; }
        await interaction.deferReply({ flags: EPH });
        const channel = await client.channels.fetch(g.channelId).catch(() => null);
        if (!channel) { await interaction.editReply(notice('Kanał konkursu nie istnieje.')); return true; }
        const pool = g.entries.filter((u) => !g.winnerIds.includes(u));
        const winners = await pickWinners(channel.guild, pool, interaction.options.getInteger('ilosc') || 1);
        g.winnerIds.push(...winners);
        save();
        const msg = await channel.messages.fetch(id).catch(() => null);
        if (msg) await msg.edit({ components: [renderGiveaway(g)], flags: V2 }).catch(() => {});
        await announceWinners(channel, g, winners, true);
        await interaction.editReply(notice(winners.length ? `Wylosowano: ${winners.map((u) => `<@${u}>`).join(', ')}` : 'Brak osób do wylosowania.', !!winners.length));
        return true;
      }
      if (sub === 'usun') {
        const channel = await client.channels.fetch(g.channelId).catch(() => null);
        const msg = await channel?.messages.fetch(id).catch(() => null);
        if (msg) await msg.delete().catch(() => {});
        delete db.giveaways[id];
        save();
        await interaction.reply(notice('Konkurs usunięty.', true));
        return true;
      }
    }

    // ── /promocja ──
    if (interaction.isChatInputCommand() && interaction.commandName === 'promocja') {
      const sub = interaction.options.getSubcommand();
      if (sub === 'start') {
        const timeStr = interaction.options.getString('czas');
        const secs = parseTime(timeStr);
        if (timeStr && secs < 60) { await interaction.reply(notice('Podaj poprawny czas, min. 1 minuta (np. `1d`, `12h`, `30m`).')); return true; }
        const channel = interaction.options.getChannel('kanal') || interaction.channel;
        await interaction.deferReply({ flags: EPH });
        const p = {
          guildId: interaction.guildId,
          channelId: channel.id,
          hostId: interaction.user.id,
          product: interaction.options.getString('produkt'),
          price: interaction.options.getString('cena'),
          oldPrice: interaction.options.getString('stara_cena') || null,
          description: (interaction.options.getString('opis') || '').replace(/\\n/g, '\n') || null,
          code: interaction.options.getString('kod') || null,
          limit: interaction.options.getInteger('limit') || null,
          endsAt: secs ? now() + secs : null,
          buyers: [],
          ended: false,
        };
        await ping(channel, interaction.options.getRole('ping')?.id || config.promoPingRoleId, interaction.options.getBoolean('everyone'));
        const msg = await channel.send({ components: [renderPromo(p)], files: filesFor('promo'), flags: V2 });
        db.promos[msg.id] = p;
        save();
        await interaction.editReply(notice(`Promocja ogłoszona ➜ ${msg.url}\nID: \`${msg.id}\``, true));
        return true;
      }
      if (sub === 'lista') {
        const list = Object.entries(db.promos).filter(([, p]) => p.guildId === interaction.guildId && !p.ended);
        await interaction.reply(
          notice(list.length ? list.map(([id, p]) => `💸 **${p.product}** za ${p.price} • ${p.endsAt ? `koniec <t:${p.endsAt}:R>` : 'do odwołania'} • ${p.buyers.length} zam. • \`${id}\``).join('\n') : 'Brak aktywnych promocji.', true),
        );
        return true;
      }
      if (sub === 'zakoncz') {
        const id = interaction.options.getString('id');
        const p = db.promos[id];
        if (!p || p.guildId !== interaction.guildId) { await interaction.reply(notice('Nie znaleziono promocji o takim ID.')); return true; }
        if (p.ended) { await interaction.reply(notice('Ta promocja już się zakończyła.')); return true; }
        await interaction.deferReply({ flags: EPH });
        await endPromo(id);
        await interaction.editReply(notice('Promocja zakończona.', true));
        return true;
      }
    }

    // ── przyciski ──
    if (interaction.isButton()) {
      const id = interaction.customId;

      if (id === 'gw_join') {
        const g = db.giveaways[interaction.message.id];
        if (!g || g.ended) { await interaction.reply(notice('Ten konkurs już się zakończył.')); return true; }
        if (g.entries.includes(interaction.user.id)) {
          const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`gw_leave_${interaction.message.id}`).setLabel('Opuść konkurs').setEmoji(BE('leave')).setStyle(ButtonStyle.Danger),
          );
          await interaction.reply({
            components: [new ContainerBuilder().setAccentColor(config.color).addTextDisplayComponents(text(`> ${E('check')} ${S} Już bierzesz udział w tym konkursie!`)).addActionRowComponents(row)],
            flags: EPH,
          });
          return true;
        }
        if (g.roleId && !interaction.member.roles.cache.has(g.roleId)) {
          await interaction.reply(notice(`Aby dołączyć, potrzebujesz roli <@&${g.roleId}>!`));
          return true;
        }
        g.entries.push(interaction.user.id);
        save();
        scheduleGiveawayRefresh(interaction.message.id);
        await interaction.reply(notice(`Dołączyłeś/aś do konkursu o **${g.prize}**! Powodzenia 🍀`, true));
        return true;
      }

      if (id.startsWith('gw_leave_')) {
        const msgId = id.slice('gw_leave_'.length);
        const g = db.giveaways[msgId];
        if (!g || g.ended) { await interaction.update(notice('Ten konkurs już się zakończył.')); return true; }
        g.entries = g.entries.filter((u) => u !== interaction.user.id);
        save();
        scheduleGiveawayRefresh(msgId);
        await interaction.update(notice('Opuściłeś/aś konkurs.', true));
        return true;
      }

      if (id === 'promo_buy') {
        const p = db.promos[interaction.message.id];
        if (!p || p.ended) { await interaction.reply(notice('Ta promocja już się zakończyła.')); return true; }
        if (p.limit && p.buyers.length >= p.limit && !p.buyers.includes(interaction.user.id)) {
          await interaction.reply(notice('Wszystkie sztuki z tej promocji zostały już wykupione!'));
          return true;
        }
        await interaction.showModal(orderModal(p));
        // zapamiętaj kupującego dopiero po wysłaniu formularza
        interaction.awaitModalSubmit({ time: 10 * 60_000, filter: (m) => m.user.id === interaction.user.id })
          .then(async () => {
            if (p.buyers.includes(interaction.user.id)) return;
            p.buyers.push(interaction.user.id);
            save();
            if (p.limit) {
              if (p.buyers.length >= p.limit) await endPromo(interaction.message.id);
              else await interaction.message.edit({ components: [renderPromo(p)], flags: V2 }).catch(() => {});
            }
          })
          .catch(() => {});
        return true;
      }
    }
    return false;
  }

  return { commands, handle };
};
