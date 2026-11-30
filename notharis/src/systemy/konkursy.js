// 🌙 Notharis Studio ︲ Konkursy
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// ╭──────────────────────────────────────────────╮
// │                   KONKURSY                    │
// ╰──────────────────────────────────────────────╯
function buildGiveawayModal() {
  const input = (id, label, placeholder, max = 100) =>
    new LabelBuilder().setLabel(label).setTextInputComponent(new TextInputBuilder().setCustomId(id).setStyle(TextInputStyle.Short).setPlaceholder(placeholder).setMaxLength(max));
  return new ModalBuilder()
    .setCustomId('msg_m')
    .setTitle('Nowy Konkurs')
    .addLabelComponents(
      input('nagroda', 'Nagroda', 'np. Darmowa grafika – logo'),
      input('ilosc', 'Ilu zwycięzców?', 'np. 1', 2),
      input('koniec', 'Kiedy koniec?', 'np. 1d 12h albo 30.11.2026 20:00', 30),
    );
}
const osob = (n) => (n === 1 ? 'osoba' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'osoby' : 'osób');
function buildGiveaway(g) {
  const c = newContainer();
  const end = Math.floor(g.endsAt / 1000);
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Konkurs`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.serce}${S}**Nagrodą** w __Konkursie__ jest: \`${clean(g.prize)}\`\n` +
        `> ${OE.osoba}${S}__**Nagrodę może**__ wygrać: \`${g.winners} ${osob(g.winners)}\`!\n` +
        `> ${OE.kalendarz}${S}**Koniec:** <t:${end}:R> (**<t:${end}:F>**)` +
        (g.ended ? `\n> ${OE.gwiazda}${S}**Wygrali:** ${g.result?.length ? g.result.map((id) => `<@${id}>`).join(', ') : 'Brak uczestników'}` : '') +
        `\n\n> ${OE.arrow}${S}${g.ended ? 'Konkurs **zakończony** – dziękujemy za udział!' : 'Kliknij przycisk poniżej, aby **wziąć udział**!'}`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`msg_join:${g.id}`).setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.prezent)).setLabel(`${S}Kliknij, aby dołączyć do konkursu!`).setDisabled(!!g.ended),
    ),
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`msg_count:${g.id}`).setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.osoba)).setLabel(`${S}W konkursie wzięło udział ${g.users.length} ${osob(g.users.length)}!`).setDisabled(true),
    ),
  );
  const files = addBanner(c, 'konkurs');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Konkurs'));
  return { components: [c], files, flags: V2, allowedMentions: { parse: [] } };
}
async function endGiveaway(g) {
  g.ended = true;
  const pool = [...g.users];
  g.result = [];
  while (pool.length && g.result.length < g.winners) g.result.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  saveSys();
  const ch = await client.channels.fetch(g.channelId).catch(() => null);
  if (!ch) return;
  const msg = await ch.messages.fetch(g.messageId).catch(() => null);
  if (msg) await msg.edit(forEdit(buildGiveaway(g))).catch(() => {});
  await ch
    .send({
      ...msPanel(
        `${LOGO}${S}${SHOP}™ × Koniec Konkursu`,
        [
          g.result.length
            ? `> ${OE.konfetti}${S}**Koniec konkursu!** ${g.result.length > 1 ? 'Wygrali' : 'Wygrał/a'}: ${g.result.map((id) => `<@${id}>`).join(', ')} – **gratulacje**!\n> ${OE.prezent}${S}Po odbiór nagrody **stwórz ticket**${isId(config.channels.tickety) ? ` na <#${config.channels.tickety}>` : ''}.`
            : `> ${OE.konfetti}${S}**Koniec konkursu!** Niestety nikt nie wziął udziału.`,
          `-# ${OE.serce}${S}Nagroda: ${clean(g.prize)}`,
        ],
        'Koniec Konkursu',
      ),
      allowedMentions: { users: g.result },
    })
    .catch(() => {});
}

Object.assign(global, { buildGiveawayModal, osob, buildGiveaway, endGiveaway });
