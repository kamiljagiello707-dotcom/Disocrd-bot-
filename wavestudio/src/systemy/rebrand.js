// 🌊 WaveStudio ︲ pierwszy start po update: nowe kanały + panele, przemalowanie starych paneli, nazwa i avatar bota
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

const WERSJA_WYGLADU = 'wave-2'; // zmień, żeby bot jeszcze raz przemalował wszystkie panele
const NOWE_KANALY = ['czylegit', 'portfolio', 'cennik', 'statystyki', 'dzienne', 'propozycje', 'faq', 'owner', 'rozliczenia', 'tworcy', 'zlecenia', 'dropy', 'boosterzy', 'emotki', 'rekrutacjaadm', 'podaniaadm']; // dzienne = sam kanał (raporty o 00:00)
const P = PermissionFlagsBits;
const swiezePanele = new Set(); // wysłane przy tym starcie – nie trzeba ich przemalowywać

// kanał z config.js albo założony przez bota (w kategorii z config.newChannels, uprawnienia jak kategoria – ale bez pisania)
async function zalozKanal(guild, key) {
  const id = kanalId(key);
  const jest = id && (await guild.channels.fetch(id).catch(() => null));
  if (jest) return jest;
  const nc = config.newChannels?.[key];
  if (!nc || isId(config.channels[key])) return null;
  const all = await guild.channels.fetch();
  const bezLicznika = (n) => String(n).replace(/→\d+$/, '');
  let ch = all.find((c) => c?.type === ChannelType.GuildText && bezLicznika(c.name) === bezLicznika(nc.name));
  if (!ch) {
    const parent = isId(nc.parent) ? all.get(nc.parent) : null;
    const ow = parent ? parent.permissionOverwrites.cache.map((o) => ({ id: o.id, type: o.type, allow: o.allow.bitfield, deny: o.deny.bitfield })) : [];
    const ustaw = (rid, type, allow, deny) => {
      let o = ow.find((x) => x.id === rid);
      if (!o) ow.push((o = { id: rid, type, allow: 0n, deny: 0n }));
      o.allow = (o.allow | allow) & ~deny;
      o.deny = (o.deny | deny) & ~allow;
    };
    const zakazPisania = P.SendMessages | P.CreatePublicThreads | P.CreatePrivateThreads;
    for (const rid of [guild.roles.everyone.id, config.roles.verified].filter(isId)) ustaw(rid, OverwriteType.Role, key === 'czylegit' && rid !== guild.roles.everyone.id ? P.AddReactions : 0n, zakazPisania);
    ustaw(client.user.id, OverwriteType.Member, P.ViewChannel | P.SendMessages | P.ReadMessageHistory | P.AddReactions | P.ManageMessages | P.ManageChannels | P.EmbedLinks | P.AttachFiles, 0n);
    ch = await guild.channels.create({ name: nc.name, type: ChannelType.GuildText, ...(parent ? { parent: parent.id } : {}), permissionOverwrites: ow }).catch((e) => {
      console.error(`⚠️ Nie udało się założyć kanału ${nc.name}:`, e.message);
      return null;
    });
    if (ch) console.log(`📁 Założono kanał #${ch.name}`);
  }
  if (ch) {
    sys.channels[key] = ch.id;
    saveSys();
  }
  return ch;
}

// wysłany wcześniej panel: zapisany ID albo szukany po tytule w nagłówku (ostatnie 50 wiadomości bota)
async function znajdzPanel(ch, key) {
  const zapis = sys.panels[key];
  const sticky = key === 'opinie' ? opdb.sticky[ch.id] : ['legit', 'portfolio', 'propozycje', 'boosterzy'].includes(key) ? sys.sticky[ch.id] : null;
  for (const id of [zapis?.channelId === ch.id && zapis.messageId, sticky].filter(Boolean)) {
    const m = await ch.messages.fetch(id).catch(() => null);
    if (m) return m;
  }
  const znacznik = fancy(PANELS[key].title);
  const ostatnie = await ch.messages.fetch({ limit: 50 }).catch(() => null);
  for (const m of ostatnie?.values() || []) {
    if (m.author?.id !== client.user.id) continue;
    const naglowek = /# ```[^`]*```/.exec(JSON.stringify(m.components?.map((c) => c.toJSON?.()) || []))?.[0] || '';
    if (naglowek.includes(znacznik)) return m;
  }
  return null;
}

const pelnaEdycja = (p) => ({ components: p.components, files: p.files || [], attachments: [], flags: V2, allowedMentions: { parse: [] } });

async function przemalujPanele(guild) {
  let ile = 0;
  for (const [key, panel] of Object.entries(PANELS)) {
    if (key === 'kadra' || swiezePanele.has(key)) continue; // kadra niżej (ma swoją listę paneli), świeże pomijamy
    const id = kanalId(key);
    const ch = id && (await guild.channels.fetch(id).catch(() => null));
    if (!ch) continue;
    const msg = await znajdzPanel(ch, key);
    if (!msg) continue;
    const ok = await msg
      .edit(pelnaEdycja(panel.build(guild.id)))
      .then(() => true)
      .catch((e) => console.error(`⚠️ Panel ${panel.name}:`, e.message));
    if (!ok) continue;
    sys.panels[key] = { channelId: ch.id, messageId: msg.id };
    ile += 1;
  }
  for (const p of kadra.panels.filter((x) => x.guildId === guild.id)) {
    const ch = await guild.channels.fetch(p.channelId).catch(() => null);
    const msg = ch && (await ch.messages.fetch(p.messageId).catch(() => null));
    if (msg && (await msg.edit(pelnaEdycja(buildKadra(guild.id))).then(() => true).catch(() => false))) ile += 1;
  }
  saveSys();
  console.log(`🎨 Przemalowano paneli: ${ile}`);
}

// panele na nowych kanałach (jeśli jeszcze ich tam nie ma)
async function wyslijNowePanele(guild) {
  for (const key of NOWE_KANALY) {
    const ch = await zalozKanal(guild, key);
    if (!ch || !PANELS[key]) continue;
    const msg = await znajdzPanel(ch, key);
    if (msg) {
      sys.panels[key] = { channelId: ch.id, messageId: msg.id };
      saveSys();
      continue;
    }
    const nowy = await ch.send(PANELS[key].build(guild.id)).catch((e) => console.error(`⚠️ Panel ${PANELS[key].name}:`, e.message));
    if (nowy) {
      await poWyslaniuPanelu(key, nowy);
      swiezePanele.add(key);
      console.log(`✅ Wysłano panel ${PANELS[key].name} na #${ch.name}`);
    }
  }
}

// nazwa i avatar bota (raz, po update) – „Notharis Studio ヽ Bot” (albo stara „MewaStudio”) → „WaveStudio ヽ Bot”
async function profilBota() {
  if (config.zmienProfilBota === false || sys.profil === WERSJA_WYGLADU) return;
  const stara = client.user.username;
  const nowa = /(mewa|notharis)\s*studio/i.test(stara) ? stara.replace(/(mewa|notharis)\s*studio/i, SHOP).slice(0, 32) : null;
  if (nowa) await client.user.setUsername(nowa).then(() => console.log(`✅ Nowa nazwa bota: ${nowa}`)).catch((e) => console.error('⚠️ Nazwa bota:', e.message));
  const logo = path.join(ROOT, 'logo', 'logo-ikona.png');
  if (fs.existsSync(logo)) await client.user.setAvatar(logo).then(() => console.log('✅ Nowy avatar bota')).catch((e) => console.error('⚠️ Avatar bota:', e.message));
  sys.profil = WERSJA_WYGLADU;
  saveSys();
}

async function rebrand(guild) {
  await wyslijNowePanele(guild).catch((e) => console.error('⚠️ Nowe panele:', e.message));
  if (sys.wyglad !== WERSJA_WYGLADU) {
    await przemalujPanele(guild).catch((e) => console.error('⚠️ Przemalowanie paneli:', e.message));
    sys.wyglad = WERSJA_WYGLADU;
    saveSys();
  }
}

Object.assign(global, { WERSJA_WYGLADU, zalozKanal, znajdzPanel, przemalujPanele, wyslijNowePanele, profilBota, rebrand });
