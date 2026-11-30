// 🌙 Notharis Studio ︲ „Czy jesteśmy legit?” – reakcje ✅ / ❌ pod panelem
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)
//
// ✅ → licznik w nazwie kanału (np. „📌・zαznαczˑrεαkcjε→393”)
// ❌ → wpis w logach z przyciskami dla zespołu: „Przerwa X dni” / „Ma dowód” (albo przerwa od razu – czyLegit.autoPrzerwa)
// inne emotki pod panelem bot od razu zdejmuje

const CL = () => config.czyLegit || {};
const dniPrzerwy = () => Number(CL().przerwaDni) || 7;

function buildCzyLegit() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Czy jesteśmy legit`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.check}${S}**Jesteś zadowolony** z naszej __roboty__? Zostaw reakcję ✅ __pod__ **tą wiadomością!**\n` +
        `> ${OE.x}${S}Coś poszło __nie tak__? Zareaguj ❌ __pod__ **tą wiadomością** – i od razu napisz na **tickecie**!`,
    ),
  );
  c.addTextDisplayComponents(text(`> ${OE.arrow}${S}**Reakcja** ❌ __bez dowodu__ kończy się **przerwą na ${dniPrzerwy()} dni**!`));
  const files = addBanner(c, 'czylegit');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Zaznacz Reakcje'));
  return { components: [c], files, flags: V2 };
}

// licznik w nazwie kanału ustawiony na konkretną wartość (Discord pozwala zmienić nazwę 2× / 10 min)
function ustawLicznik(channel, key, value) {
  sys.counters[key] = value;
  saveSys();
  const st = (renameState[channel.id] ||= { last: 0 });
  if (st.timer) return;
  st.timer = setTimeout(async () => {
    st.timer = null;
    st.last = Date.now();
    const ch = await client.channels.fetch(channel.id).catch(() => null);
    if (!ch || !/\d+$/.test(ch.name)) return;
    const name = ch.name.replace(/\d+$/, String(sys.counters[key]));
    if (name !== ch.name) await ch.setName(name).catch((e) => console.error('Licznik kanału:', e.message));
  }, Math.max(0, st.last + 5 * 60000 - Date.now()));
}

// prawdziwa liczba ✅ (z API – działa też dla starych wiadomości spoza pamięci bota)
async function liczReakcje(channelId, messageId) {
  const m = await client.rest.get(Routes.channelMessage(channelId, messageId)).catch(() => null);
  const r = m?.reactions?.find((x) => x.emoji?.name === '✅');
  return r ? Math.max(0, r.count - (r.me ? 1 : 0)) : 0;
}

const czekaLicznik = {};
async function reakcjaCzyLegit(reaction, user, dodana) {
  if (user.bot) return;
  const p = sys.panels.czylegit;
  if (!p || reaction.message.id !== p.messageId) return;
  const emoji = reaction.emoji?.name;
  // pod panelem tylko ✅ i ❌
  if (dodana && emoji !== '✅' && emoji !== '❌') return reaction.users.remove(user.id).catch(() => {});
  if (emoji === '✅') {
    clearTimeout(czekaLicznik[p.messageId]);
    czekaLicznik[p.messageId] = setTimeout(async () => {
      const ch = await client.channels.fetch(p.channelId).catch(() => null);
      if (ch) ustawLicznik(ch, 'czylegit', await liczReakcje(p.channelId, p.messageId));
    }, 2000);
    return;
  }
  if (emoji === '❌' && dodana) {
    const ch = await client.channels.fetch(p.channelId).catch(() => null);
    if (ch) await zglosMinus(ch.guild, user);
  }
}

// ❌ pod panelem → logi dla zespołu (+ opcjonalnie przerwa od razu) i PV do osoby
async function zglosMinus(guild, user) {
  const dni = dniPrzerwy();
  let przerwa = false;
  if (CL().autoPrzerwa) przerwa = await dajPrzerwe(guild, user.id, `❌ pod „Czy jesteśmy legit?” bez dowodu`);
  user
    .send(
      msPanel(
        `${LOGO}${S}${SHOP}™ × Czy jesteśmy legit`,
        [
          `> ${OE.x}${S}Zostawiłeś ❌ pod **Czy jesteśmy legit?** na **${SHOP}**.`,
          przerwa
            ? `> ${OE.zegar}${S}Dostałeś **przerwę na ${dni} dni**. Masz dowód? Napisz do __administracji__ po jej końcu.`
            : `> ${OE.arrow}${S}Masz **dowód**? Otwórz ticket __Pomoc__ albo __Reklamacja__ – inaczej grozi **przerwa na ${dni} dni**.`,
        ],
        'Zaznacz Reakcje',
      ),
    )
    .catch(() => {});
  const log = await privateChannel(guild, TK().logChannelId, nazwaKanalu('📁', 'logi-ticketów')).catch(() => null);
  if (!log) return;
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Reakcja ❌`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.x}${S}<@${user.id}> (\`${clean(user.username)}\`) **zareagował** ❌ pod __Czy jesteśmy legit__.\n` +
        `> ${OE.zegar}${S}<t:${now()}:R>\n` +
        `> ${OE.arrow}${S}${przerwa ? `**Przerwa na ${dni} dni** nadana automatycznie.` : '**Sprawdź**, czy ma __dowód__ – jak nie, daj przerwę.'}`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      przerwa
        ? new ButtonBuilder().setCustomId(`mscl_un:${user.id}`).setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.klodka_otwarta)).setLabel(`${S}Cofnij przerwę`)
        : new ButtonBuilder().setCustomId(`mscl_tm:${user.id}`).setStyle(ButtonStyle.Danger).setEmoji(ce(OE.zegar)).setLabel(`${S}Przerwa ${dni} dni`),
      new ButtonBuilder().setCustomId(`mscl_ok:${user.id}`).setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.check)).setLabel(`${S}Ma dowód – zostaw`),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Logi'));
  await log.send({ components: [c], flags: V2, allowedMentions: { parse: [] } }).catch((e) => console.error('Log ❌:', e.message));
}

async function dajPrzerwe(guild, userId, powod) {
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!member?.moderatable) return false;
  return member
    .timeout(dniPrzerwy() * 86400000, powod)
    .then(() => true)
    .catch(() => false);
}

// po wysłaniu panelu: bot dodaje reakcje ✅ ❌ i zapamiętuje wiadomość
async function przygotujCzyLegit(msg) {
  sys.panels.czylegit = { channelId: msg.channelId, messageId: msg.id };
  saveSys();
  await msg.react('✅').catch(() => {});
  await msg.react('❌').catch(() => {});
}

Object.assign(global, { buildCzyLegit, ustawLicznik, liczReakcje, reakcjaCzyLegit, zglosMinus, dajPrzerwe, przygotujCzyLegit });
