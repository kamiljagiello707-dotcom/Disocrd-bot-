// 🌙 Notharis Studio ︲ Ogłoszenia (/ogloszenie) + Ankiety (/ankieta)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// ── ogłoszenie ──
function buildOgloszenieModal(channelId, ping) {
  const input = (id, style, placeholder, required = true, max = 200) =>
    new TextInputBuilder().setCustomId(id).setStyle(style).setPlaceholder(placeholder).setRequired(required).setMaxLength(max);
  return new ModalBuilder()
    .setCustomId(`msog_m:${channelId}:${ping}`)
    .setTitle('Nowe ogłoszenie')
    .addLabelComponents(
      new LabelBuilder().setLabel('Tytuł').setTextInputComponent(input('tytul', TextInputStyle.Short, 'np. Zimowa promocja – 20% na wszystko!', true, 80)),
      new LabelBuilder().setLabel('Treść').setTextInputComponent(input('tresc', TextInputStyle.Paragraph, 'Każda linia = osobny punkt. **pogrubienie** działa.', true, 1500)),
      new LabelBuilder().setLabel('Link (opcjonalnie)').setTextInputComponent(input('link', TextInputStyle.Short, 'https://… – pojawi się przycisk', false, 300)),
      new LabelBuilder().setLabel('Obrazek (opcjonalnie)').setDescription('Zamiast banera – np. grafika promocji').setFileUploadComponent(new FileUploadBuilder().setCustomId('obraz').setRequired(false).setMaxValues(1)),
    );
}

function buildOgloszenie({ tytul, tresc, link, obraz, ping, autor }) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Ogłoszenie`));
  c.addSeparatorComponents(sep());
  if (ping) c.addTextDisplayComponents(text(`-# ${ping === 'everyone' ? '@everyone' : ping === 'here' ? '@here' : `<@&${ping}>`}`));
  const linie = String(tresc)
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => `> ${OE.arrow}${S}${l}`);
  c.addTextDisplayComponents(text(`### ${OE.dzwonek}${S}${clean(tytul)}\n${linie.join('\n')}`));
  if (obraz) c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(`attachment://${obraz}`)));
  c.addSeparatorComponents(sep());
  if (/^https?:\/\/\S+$/.test(link || '')) {
    c.addActionRowComponents(new ActionRowBuilder().addComponents(linkBtn(link, 'Sprawdź', OE.lupa)));
    c.addSeparatorComponents(sep());
  }
  c.addTextDisplayComponents(text(`-# ${OE.osoba}${S}Ogłosił(a): <@${autor}> • <t:${now()}:f>`));
  const files = obraz ? [] : addBanner(c, 'ogloszenie');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Ogłoszenie'));
  return { components: [c], files, flags: V2, allowedMentions: ping ? (ping === 'everyone' || ping === 'here' ? { parse: ['everyone'] } : { roles: [ping] }) : { parse: [] } };
}

// ── ankiety ──
const CYFRY = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'];
const pasekAnkiety = (pct) => '▰'.repeat(Math.round(pct / 10)) + '▱'.repeat(10 - Math.round(pct / 10));
const odmianaGlosow = (n) => `${n} ${n === 1 ? 'głos' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'głosy' : 'głosów'}`;

function wynikiAnkiety(a) {
  const glosy = Object.values(a.glosy);
  const ile = a.opcje.map((_, i) => glosy.filter((g) => g === i).length);
  return { ile, razem: glosy.length };
}

function buildAnkieta(a) {
  const { ile, razem } = wynikiAnkiety(a);
  const max = Math.max(...ile);
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Ankieta`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `### ${OE.pytajnik}${S}${clean(a.pytanie)}\n` +
        a.opcje
          .map((o, i) => {
            const pct = razem ? Math.round((ile[i] / razem) * 100) : 0;
            const lider = a.ended && razem && ile[i] === max;
            return `> ${CYFRY[i]}${S}${lider ? `**${clean(o)}** 🏆` : `**${clean(o)}**`}\n> \`${pasekAnkiety(pct)}\` \`${pct}%\` • \`${odmianaGlosow(ile[i])}\``;
          })
          .join('\n'),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      a.ended
        ? `> ${OE.check}${S}**Ankieta zakończona** • oddano \`${odmianaGlosow(razem)}\``
        : `> ${OE.zegar}${S}**Koniec** <t:${Math.floor(a.koniec / 1000)}:R> • oddano \`${odmianaGlosow(razem)}\`\n> ${OE.arrow}${S}**Kliknij** odpowiedź __poniżej__ – możesz zmienić zdanie do końca!`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      a.opcje.map((o, i) =>
        new ButtonBuilder()
          .setCustomId(`msan_v:${a.id}:${i}`)
          .setStyle(ButtonStyle.Secondary)
          .setEmoji(CYFRY[i])
          .setLabel(`${S}${o}`.slice(0, 80))
          .setDisabled(Boolean(a.ended)),
      ),
    ),
  );
  const files = addBanner(c, 'ankieta');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Ankieta'));
  return { components: [c], files, flags: V2, allowedMentions: { parse: [] } };
}

// odświeżanie wyników (najwyżej raz na 1,5 s na ankietę)
const czekaAnkieta = {};
function odswiezAnkiete(a, delay = 1500) {
  clearTimeout(czekaAnkieta[a.id]);
  czekaAnkieta[a.id] = setTimeout(async () => {
    const ch = await client.channels.fetch(a.channelId).catch(() => null);
    if (ch) await ch.messages.edit(a.messageId, forEdit(buildAnkieta(a))).catch((e) => console.error('Ankieta:', e.message));
  }, delay);
}

// co 30 s: koniec ankiet
async function sprawdzAnkiety() {
  for (const a of Object.values(sys.ankiety)) {
    if (a.ended || Date.now() < a.koniec) continue;
    a.ended = true;
    saveSys();
    odswiezAnkiete(a, 0);
  }
}

Object.assign(global, { buildOgloszenieModal, buildOgloszenie, CYFRY, pasekAnkiety, odmianaGlosow, wynikiAnkiety, buildAnkieta, odswiezAnkiete, sprawdzAnkiety });
