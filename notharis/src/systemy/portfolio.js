// 🌙 Notharis Studio ︲ Portfolio – prace zespołu ze zdjęciami
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)
//
// /portfolio dodaj → formularz (tytuł, usługa, opis, link, zdjęcia) → post na kanale portfolio
// panel (zawsze na dole kanału) → menu kategorii → przeglądarka ◀ ▶ (prywatnie) → „Zamów podobne” otwiera ticket

const uslugaPf = (id) => TK().services.find((s) => s.id === id) || { id, label: 'Inne', emoji: 'pos_plus' };
const pracePf = (guildId, filtr) =>
  Object.values(pfdb.items)
    .filter((x) => x.guildId === guildId && !x.removed)
    .filter((x) => (!filtr ? true : filtr.startsWith('u-') ? x.creatorId === filtr.slice(2) : x.service === filtr.slice(2)))
    .sort((a, b) => b.createdAt - a.createdAt || b.number - a.number);
const odmianaPrac = (n) => `${n} ${n === 1 ? 'praca' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'prace' : 'prac'}`;
const mozeDodacPf = (member) =>
  isSeller(member) || (config.portfolio?.kadraMozeDodawac !== false && Boolean(kadra.members[`${member?.guild?.id}:${member?.id}`]));

function buildPortfolioPanel(guildId) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Portfolio`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.pomysl}${S}**Zobacz**, co już __stworzyliśmy__ – montaże, grafiki, boty i strony!\n` +
        `> ${OE.arrow}${S}**Wybierz** kategorię __poniżej__ i przeglądaj **nasze realizacje**.`,
    ),
  );
  const wszystkie = pracePf(guildId);
  const linie = TK()
    .services.map((s) => ({ s, n: wszystkie.filter((x) => x.service === s.id).length }))
    .filter((x) => x.n);
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      linie.length
        ? linie.map(({ s, n }) => `> • ${OE[s.emoji] || OE.arrow}${S}**${s.label}** — \`${odmianaPrac(n)}\``).join('\n')
        : `> ${OE.zegar}${S}Pierwsze **realizacje** już __niedługo__ – zajrzyj za chwilę!`,
    ),
  );
  c.addSeparatorComponents(sep());
  const menu = new StringSelectMenuBuilder().setCustomId('mspf_cat').setPlaceholder(`🔍${S}Wybierz kategorię, żeby zobaczyć prace`);
  if (linie.length) {
    menu.addOptions(
      { label: `${S}Wszystkie prace`, value: 'all', description: odmianaPrac(wszystkie.length), emoji: ce(OE.pomysl) },
      ...linie.map(({ s, n }) => ({ label: `${S}${s.label}`, value: s.id, description: odmianaPrac(n), emoji: ce(OE[s.emoji] || OE.arrow) })),
    );
  } else menu.addOptions({ label: 'Brak prac', value: 'brak' }).setDisabled(true);
  c.addActionRowComponents(new ActionRowBuilder().addComponents(menu));
  const files = addBanner(c, 'portfolio');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Portfolio'));
  return { components: [c], files, flags: V2 };
}

// opis pracy (post na kanale i przeglądarka)
function liniePracy(p) {
  const s = uslugaPf(p.service);
  return [
    `> • ${OE.pomysl}${S}**Projekt:** \`${clean(p.title)}\``,
    `> • ${OE.osoba}${S}**Twórca:** <@${p.creatorId}>`,
    `> • ${OE[s.emoji] || OE.arrow}${S}**Usługa:** \`${s.label}\``,
    p.desc ? `> • ${OE.olowek}${S}**Opis:** ${clean(p.desc).replace(/\n+/g, ' ').slice(0, 600)}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}
const przyciskZamow = (service) =>
  new ButtonBuilder().setCustomId(`msp_order:${service}`).setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.koszyk)).setLabel(`${S}Zamów podobne`);

function buildPortfolioPost(p) {
  const s = uslugaPf(p.service);
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × ${s.label}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(liniePracy(p)));
  if (p.images?.length) c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(...p.images.slice(0, 10).map((n) => new MediaGalleryItemBuilder().setURL(`attachment://${n}`))));
  c.addSeparatorComponents(sep());
  const row = new ActionRowBuilder().addComponents(przyciskZamow(p.service));
  if (/^https?:\/\//.test(p.link || '')) row.addComponents(linkBtn(p.link, 'Zobacz projekt', OE.lupa));
  c.addActionRowComponents(row);
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot(`Portfolio #${pad(p.number)}`));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

// przeglądarka (prywatnie): praca nr idx z listy, ◀ ▶
async function buildPortfolioView(guild, filtr, idx) {
  const lista = pracePf(guild.id, filtr === 'all' ? null : filtr);
  if (!lista.length) return notice('Tu jeszcze nie ma żadnych prac – zajrzyj niedługo!');
  const i = ((idx % lista.length) + lista.length) % lista.length;
  const p = lista[i];
  // świeże linki do zdjęć (linki Discorda wygasają) – z posta na kanale
  const ch = p.channelId && (await guild.channels.fetch(p.channelId).catch(() => null));
  const msg = ch && (await ch.messages.fetch(p.messageId).catch(() => null));
  const urls = msg ? [...msg.attachments.values()].map((a) => a.url) : [];
  const tytul = filtr === 'all' ? 'Portfolio' : filtr.startsWith('u-') ? 'Portfolio twórcy' : uslugaPf(filtr.slice(2)).label;
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × ${tytul}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(liniePracy(p)));
  if (urls.length) c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(...urls.slice(0, 10).map((u) => new MediaGalleryItemBuilder().setURL(u))));
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`mspf_v:${filtr}:${i - 1}`).setStyle(ButtonStyle.Secondary).setEmoji('◀️').setDisabled(lista.length < 2),
      new ButtonBuilder().setCustomId('mspf_licz').setStyle(ButtonStyle.Secondary).setLabel(`${i + 1} / ${lista.length}`).setDisabled(true),
      new ButtonBuilder().setCustomId(`mspf_v:${filtr}:${i + 1}`).setStyle(ButtonStyle.Secondary).setEmoji('▶️').setDisabled(lista.length < 2),
    ),
  );
  const row = new ActionRowBuilder().addComponents(przyciskZamow(p.service));
  if (msg) row.addComponents(linkBtn(msg.url, 'Pokaż post', OE.arrow));
  if (/^https?:\/\//.test(p.link || '')) row.addComponents(linkBtn(p.link, 'Zobacz projekt', OE.lupa));
  c.addActionRowComponents(row);
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot(`Portfolio #${pad(p.number)}`));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

function buildPortfolioModal(creatorId) {
  const input = (id, style, placeholder, required = true, max = 200) =>
    new TextInputBuilder().setCustomId(id).setStyle(style).setPlaceholder(placeholder).setRequired(required).setMaxLength(max);
  return new ModalBuilder()
    .setCustomId(`mspf_m:${creatorId}`)
    .setTitle('Nowa praca w portfolio')
    .addLabelComponents(
      new LabelBuilder().setLabel('Tytuł projektu').setTextInputComponent(input('tytul', TextInputStyle.Short, 'np. Logo dla serwera NightRP', true, 80)),
      new LabelBuilder()
        .setLabel('Usługa')
        .setStringSelectMenuComponent(
          new StringSelectMenuBuilder()
            .setCustomId('usluga')
            .setPlaceholder('Wybierz usługę')
            .addOptions(TK().services.map((x) => ({ label: `${S}${x.label}`, value: x.id, emoji: ce(OE[x.emoji] || OE.koszyk) }))),
        ),
      new LabelBuilder().setLabel('Opis (opcjonalnie)').setTextInputComponent(input('opis', TextInputStyle.Paragraph, 'Co było do zrobienia, jakie efekty, czas realizacji…', false, 600)),
      new LabelBuilder().setLabel('Link (opcjonalnie)').setTextInputComponent(input('link', TextInputStyle.Short, 'np. https://youtube.com/… albo strona', false, 300)),
      new LabelBuilder()
        .setLabel('Zdjęcia / screeny (do 10)')
        .setDescription('Pierwsze zdjęcie będzie największe')
        .setFileUploadComponent(new FileUploadBuilder().setCustomId('zdjecia').setRequired(true).setMinValues(1).setMaxValues(10)),
    );
}

// panel portfolio zawsze na dole kanału (pod nowymi pracami)
function portfolioNaDole(channel, delay = 2500) {
  panelNaDole(channel, {
    store: sys.sticky,
    save: () => {
      sys.panels.portfolio = { channelId: channel.id, messageId: sys.sticky[channel.id] };
      saveSys();
    },
    build: () => buildPortfolioPanel(channel.guild.id),
    marker: 'mspf_cat',
    delay,
  });
}

Object.assign(global, { uslugaPf, pracePf, odmianaPrac, mozeDodacPf, buildPortfolioPanel, buildPortfolioPost, buildPortfolioView, buildPortfolioModal, portfolioNaDole });
