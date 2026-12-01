// 🌙 Notharis Studio ︲ Boosty: podziękowanie od bota + kod rabatowy + rola za kolejne boosty + panel boosterów
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)
//
// Discord wysyła wiadomość o boostcie na kanał systemowy serwera (config.channels.system) – bot ją łapie
// (działa bez dodatkowych uprawnień bota: wystarczy kanał systemowy z włączonymi wiadomościami o boostach)

sys.boosty ||= {}; // 'guildId:userId' → { ile, pierwszy, ostatni }
const BOOST = () => ({ dniWaznosci: 30, nagrody: [], ...config.boosty });
const TYPY_BOOSTOW = new Set([8, 9, 10, 11]); // MessageType.GuildBoost + GuildBoostTier1/2/3
const odmBoost = (n) => (n === 1 ? 'boost' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'boosty' : 'boostów');

function buildPanelBoosterow(guildId) {
  const guild = client.guilds.cache.get(guildId);
  const top = Object.entries(sys.boosty)
    .filter(([k]) => k.startsWith(`${guildId}:`))
    .sort((a, b) => b[1].ile - a[1].ile)
    .slice(0, 5);
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Boosterzy`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${OE.serce}${S}**Wbij boosta** i zgarnij nagrody – każdy boost to dla nas __ogromne__ wsparcie!`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      BOOST()
        .nagrody.map((n) => `> • ${strzalka()}${S}**${n.boosty} ${odmBoost(n.boosty)}** — ${isId(n.rolaId) ? `rola <@&${n.rolaId}> + ` : ''}kod \`−${n.rabat}%\` na PV`)
        .join('\n') || `> ${OE.prezent}${S}Za każdy boost **podziękowanie** od nas!`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> • ${strzalka()}${S}**Boosty serwera:** \`${guild?.premiumSubscriptionCount || 0}\` • **Poziom:** \`${guild?.premiumTier || 0}\`\n` +
        `> • ${strzalka()}${S}**Najwięksi boosterzy:** ${top.length ? top.map(([k, v]) => `<@${k.split(':')[1]}> \`${v.ile}×\``).join(' • ') : '`bądź pierwszy!`'}`,
    ),
  );
  const files = addBanner(c, 'boosterzy');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Boosterzy'));
  return { components: [c], files, flags: V2, allowedMentions: { parse: [] } };
}

async function obsluzBoost(msg) {
  const guild = msg.guild;
  const user = msg.author;
  const ile = Math.max(1, Number.parseInt(msg.content, 10) || 1); // przy kilku boostach naraz Discord wpisuje ich liczbę
  const k = kluczGU(guild.id, user.id);
  const rec = (sys.boosty[k] ||= { ile: 0, pierwszy: now() });
  const przed = rec.ile;
  rec.ile += ile;
  rec.ostatni = now();
  saveSys();
  // nagrody: każda rola z progu, który właśnie przekroczono + kod z najwyższego progu
  const nowe = BOOST().nagrody.filter((n) => n.boosty > przed && n.boosty <= rec.ile);
  const member = await guild.members.fetch(user.id).catch(() => null);
  for (const n of nowe) if (isId(n.rolaId) && member) await member.roles.add(n.rolaId).catch(() => {});
  const najlepsza = [...BOOST().nagrody].filter((n) => n.boosty <= rec.ile).sort((a, b) => b.boosty - a.boosty)[0];
  const kod = najlepsza?.rabat ? nowyKodJednorazowy('BOOST', najlepsza.rabat, BOOST().dniWaznosci, `boost ${user.username}`) : null;
  const rola = nowe.filter((n) => isId(n.rolaId)).at(-1);
  // PV z podziękowaniem i kodem
  await user
    .send(
      msPanel(
        `${LOGO}${S}${SHOP}™ × Dzięki Za Boosta`,
        [
          [`> ${OE.serce}${S}**Dzięki wielkie za boosta!** 💜 Serio, to dla nas __ogromne__ wsparcie.`],
          [
            ...(rola ? [`> • ${strzalka()}${S}**Nowa rola:** <@&${rola.rolaId}>`] : []),
            ...(kod ? [`> • ${strzalka()}${S}**Twój kod:** \`${kod}\` (**−${najlepsza.rabat}%**, ważny \`${BOOST().dniWaznosci} dni\`) – wpisz go w formularzu zakupu`] : []),
            `> • ${strzalka()}${S}**Twoje boosty:** \`${rec.ile}\``,
          ],
        ],
        'Dzięki Za Boosta',
      ),
    )
    .catch(() => {});
  // publiczne podziękowanie + panel na dół
  const ch = await guild.channels.fetch(kanalId('boosterzy') || '0').catch(() => null);
  if (ch) {
    await ch
      .send({
        ...msPanel(
          `${LOGO}${S}${SHOP}™ × Nowy Booster`,
          [
            `> ${OE.serce}${S}**Dzięki za boosta!** 💜 <@${user.id}> właśnie wbił${ile > 1 ? ` \`${ile}\` boosty` : ' boosta'} – serwer ma teraz \`${guild.premiumSubscriptionCount || rec.ile}\` ${odmBoost(guild.premiumSubscriptionCount || rec.ile)}!`,
            ...(rola || kod ? [`> ${OE.prezent}${S}**Nagroda:** ${[rola ? `rola <@&${rola.rolaId}>` : null, kod ? `kod \`−${najlepsza.rabat}%\` na PV` : null].filter(Boolean).join(' + ')}`] : []),
          ],
          'Nowy Booster',
        ),
        allowedMentions: { users: [user.id] },
      })
      .catch(() => {});
    await panelBoosterowNaDol(ch);
  }
  console.log(`💎 Boost od ${user.username} (łącznie ${rec.ile})`);
}

// panel boosterów zawsze pod ostatnim podziękowaniem
async function panelBoosterowNaDol(ch) {
  const stary = sys.sticky[ch.id];
  if (stary) await ch.messages.delete(stary).catch(() => {});
  const msg = await ch.send(buildPanelBoosterow(ch.guild.id)).catch(() => null);
  if (msg) {
    sys.sticky[ch.id] = msg.id;
    sys.panels.boosterzy = { channelId: ch.id, messageId: msg.id };
    saveSys();
  }
}

client.on('messageCreate', (msg) => {
  if (!msg.guild || !TYPY_BOOSTOW.has(msg.type) || !dozwolonySerwer(msg.guild)) return;
  obsluzBoost(msg).catch((e) => console.error('Boost:', e.message));
});

Object.assign(global, { BOOST, buildPanelBoosterow, obsluzBoost, panelBoosterowNaDol });
