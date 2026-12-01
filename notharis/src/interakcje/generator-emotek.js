// 🌙 Notharis Studio ︲ interakcje: generator emotek (panel + /emotki generuj | przemaluj | zestaw) – tylko administracja
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

const naUpdateGen = (p) => ({ ...p, flags: V2, attachments: [] }); // podmiana wiadomości: stare obrazki znikają, nowe wchodzą
const tylkoAdm = () => notice('Hola hola 😅 – generator emotek jest **tylko dla __administracji__**.');
const kolorZ = (interaction, st) => {
  let v = null;
  try {
    v = interaction.fields.getStringSelectValues('kolor')?.[0];
  } catch {
    /* pole bez wyboru */
  }
  return v || st.kolor;
};
const hexZ = (raw) => {
  const h = String(raw || '').trim();
  if (!h) return { hex: null };
  return poprawnyHex(h) ? { hex: `#${h.replace('#', '').toUpperCase()}` } : { blad: 'Ups, coś tu nie gra 😅 – kolor wpisz jako __hex__, np. `#3B82F6`.' };
};

async function wgrajEmotke(interaction, st, gdzie) {
  if (!st.png) return interaction.reply(notice('Najpierw **wybierz** ikonę albo obrazek.'));
  const guild = interaction.guild;
  const istniejace = gdzie === 'bot' ? await client.application.emojis.fetch() : await guild.emojis.fetch();
  if (istniejace.some((e) => e.name === st.nazwa)) return interaction.reply(notice(`Emotka \`${st.nazwa}\` już jest ${gdzie === 'bot' ? 'w bocie' : 'na serwerze'} – kliknij **Nazwa i hex** i zmień nazwę.`));
  const max = gdzie === 'bot' ? 2000 : [50, 100, 150, 250][guild.premiumTier] || 50;
  const zajete = gdzie === 'bot' ? istniejace.size : istniejace.filter((e) => !e.animated).size;
  if (zajete >= max) return interaction.reply(notice(`Brak miejsca – ${gdzie === 'bot' ? 'bot' : 'serwer'} ma już \`${zajete}/${max}\` emotek.`));
  const e = await (gdzie === 'bot' ? client.application.emojis : guild.emojis).create({ attachment: st.png, name: st.nazwa }).catch((err) => err);
  if (e instanceof Error) return interaction.reply(notice(`Discord nie przyjął emotki 😬 (${clean(e.message)})`));
  const znacznik = `<:${e.name}:${e.id}>`;
  st.wgrane = [...(st.wgrane || []), { gdzie, znacznik }];
  console.log(`🎨 Emotka ${e.name} → ${gdzie === 'bot' ? 'bot' : 'serwer'} (${interaction.user.username})`);
  odswiezPaneleZarzadu().catch(() => {});
  return interaction.update(
    naUpdateGen(await buildPodgladEmotki(st, `> ${OE.check}${S}**Gotowe!** ${znacznik} jest ${gdzie === 'bot' ? '**w bocie** – kod do configu:' : '**na serwerze** – w czacie wpisz'} \`${gdzie === 'bot' ? znacznik : `:${e.name}:`}\``)),
  );
}

async function pokazWyniki(interaction, st, fraza) {
  st.fraza = fraza;
  st.wyniki = szukajIkon(fraza, 8);
  if (!st.wyniki.length) return interaction.reply(notice(`Nic nie znalazłem dla \`${clean(fraza)}\` 😕 – spróbuj innego słowa (albo po angielsku, np. \`cart\`).`));
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  return interaction.editReply(await buildWynikiIkon(st));
}

async function pokazPrzemalowany(interaction, st, att, nazwa) {
  if (!att) return interaction.reply(notice('Wgraj **obrazek** (PNG / JPG / WEBP).'));
  if (att.size > 8 * 1024 * 1024) return interaction.reply(notice('Za duży plik – max `8 MB`.'));
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const res = await fetch(att.url).catch(() => null);
  const buf = res?.ok ? Buffer.from(await res.arrayBuffer()) : null;
  if (!buf || !typObrazka(buf)) return interaction.editReply(notice('Nie udało się wczytać obrazka – wgraj **PNG / JPG / GIF / WEBP**.'));
  Object.assign(st, { obrazek: buf, ikona: null, nazwa: nazwaEmotki(nazwa || String(att.name || 'emotka').replace(/\.[a-z0-9]+$/i, '')) });
  try {
    return interaction.editReply(await buildPodgladEmotki(st));
  } catch (e) {
    st.obrazek = null;
    return interaction.editReply(notice(`Ups, nie umiem przemalować tego obrazka 😬 (${clean(e.message)})`));
  }
}

async function pokazZestaw(interaction, st, prefiksRaw) {
  const prefiks = String(prefiksRaw || '').trim().toLowerCase();
  if (prefiks && !/^[a-z0-9_]{1,8}$/.test(prefiks)) return interaction.reply(notice('Przedrostek może mieć tylko __litery, cyfry i _ __ (max 8), np. `vs_`.'));
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const { zip, pliki } = await zrobZestaw(st.kolor, st.hex, prefiks);
  const nazwaZip = `emotki-${poprawnyHex(st.hex) ? st.hex.replace('#', '').toLowerCase() : st.kolor}.zip`;
  const podglad = pliki.slice(0, 10).map((p, i) => new AttachmentBuilder(p.dane, { name: `podglad-${i + 1}.png` }));
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Zestaw Emotek`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.paczka}${S}**Gotowe!** \`${pliki.length}\` emotek w kolorze \`${nazwaKoloru(st.kolor, st.hex)}\` – plik ZIP __poniżej__.\n` +
        `> ${OE.arrow}${S}Nazwy plików to **klucze emotek bota** (\`${prefiks}koszyk\`, \`${prefiks}check\`…) – wgrasz je przez \`/emotki wgraj\` do dowolnego bota.`,
    ),
  );
  c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(...podglad.map((f) => new MediaGalleryItemBuilder().setURL(`attachment://${f.name}`))));
  c.addFileComponents(new FileBuilder().setURL(`attachment://${nazwaZip}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Zestaw Emotek'));
  return interaction.editReply({ components: [c], files: [...podglad, new AttachmentBuilder(zip, { name: nazwaZip })], flags: EPH });
}

async function iGenerator(interaction) {
  const cmd = interaction.isChatInputCommand() && interaction.commandName === 'emotki' ? interaction.options.getSubcommand() : null;
  const id = interaction.customId || '';
  if (!['generuj', 'przemaluj', 'zestaw'].includes(cmd) && !id.startsWith('nge_')) return DALEJ; // nie moja interakcja (np. /emotki wgraj)
  if (!isSeller(interaction.member)) return interaction.reply(tylkoAdm());
  const st = stanGenOf(interaction.guildId, interaction.user.id);

  // ── /emotki generuj | przemaluj | zestaw ──
  if (cmd) {
    const { hex, blad } = hexZ(interaction.options.getString('hex'));
    if (blad) return interaction.reply(notice(blad));
    st.kolor = interaction.options.getString('kolor') || st.kolor;
    st.hex = hex;
    if (cmd === 'generuj') return pokazWyniki(interaction, st, interaction.options.getString('fraza'));
    if (cmd === 'przemaluj') return pokazPrzemalowany(interaction, st, interaction.options.getAttachment('plik'), interaction.options.getString('nazwa'));
    return pokazZestaw(interaction, st, interaction.options.getString('prefiks'));
  }

  // ── panel: przyciski → formularze ──
  if (interaction.isButton() && id === 'nge_szukaj') return interaction.showModal(modalSzukaj(st));
  if (interaction.isButton() && id === 'nge_przemaluj') return interaction.showModal(modalPrzemaluj(st));
  if (interaction.isButton() && id === 'nge_zestaw') return interaction.showModal(modalZestaw(st));

  // ── formularze ──
  if (interaction.isModalSubmit()) {
    const { hex, blad } = hexZ(interaction.fields.getTextInputValue('hex'));
    if (blad) return interaction.reply(notice(blad));
    if (id === 'nge_nazwam') {
      const nazwa = nazwaEmotki(interaction.fields.getTextInputValue('nazwa'));
      if (nazwa.replace(/_/g, '').length < 2) return interaction.reply(notice('Ups 😅 – nazwa musi mieć min. __2 litery albo cyfry__.'));
      Object.assign(st, { nazwa, hex });
      const p = await buildPodgladEmotki(st);
      return interaction.isFromMessage?.() ? interaction.update(naUpdateGen(p)) : interaction.reply(p);
    }
    Object.assign(st, { kolor: kolorZ(interaction, st), hex });
    if (id === 'nge_szukajm') return pokazWyniki(interaction, st, interaction.fields.getTextInputValue('fraza'));
    if (id === 'nge_przemalujm') return pokazPrzemalowany(interaction, st, interaction.fields.getUploadedFiles('plik')?.first(), interaction.fields.getTextInputValue('nazwa'));
    if (id === 'nge_zestawm') return pokazZestaw(interaction, st, interaction.fields.getTextInputValue('prefiks'));
  }

  // ── wybór ikony, kolor, wgrywanie, PNG ──
  if (interaction.isStringSelectMenu() && id === 'nge_wybierz') {
    const ikona = interaction.values[0];
    Object.assign(st, { ikona, obrazek: null, nazwa: nazwaEmotki(st.fraza && szukajIkon(st.fraza, 1)[0] === ikona ? st.fraza : ikona) });
    return interaction.update(naUpdateGen(await buildPodgladEmotki(st)));
  }
  if (interaction.isStringSelectMenu() && id === 'nge_kolor') {
    Object.assign(st, { kolor: interaction.values[0], hex: null });
    if (!st.ikona && !st.obrazek) return interaction.reply(notice('Najpierw **wybierz** ikonę albo obrazek.'));
    return interaction.update(naUpdateGen(await buildPodgladEmotki(st)));
  }
  if (interaction.isButton() && id === 'nge_nazwa') return interaction.showModal(modalNazwa(st));
  if (interaction.isButton() && (id === 'nge_serwer' || id === 'nge_bot')) return wgrajEmotke(interaction, st, id === 'nge_bot' ? 'bot' : 'serwer');
  if (interaction.isButton() && id === 'nge_png') {
    if (!st.png) return interaction.reply(notice('Najpierw **wybierz** ikonę albo obrazek.'));
    return interaction.reply({ files: [new AttachmentBuilder(st.png, { name: `${st.nazwa}.png` })], flags: MessageFlags.Ephemeral });
  }

  return DALEJ;
}

Object.assign(global, { iGenerator });
