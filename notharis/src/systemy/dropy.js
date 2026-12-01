// 🌙 Notharis Studio ︲ Dropy (kto pierwszy, ten lepszy) + jednorazowe kody rabatowe (dropy, boosty, podziękowania)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

sys.dropy ||= { aktywne: {}, licznik: 0, nastepny: 0 };
const DR = () => ({ dniWaznosci: 7, ...config.dropy, auto: { wlaczone: false, kanal: 'dropy', coGodzin: [6, 12], procent: 10, ilosc: 1, minut: 30, ...config.dropy?.auto } });

// jednorazowy kod rabatowy, np. DROP-7K2QX (działa w formularzu zakupu jak każdy inny kod)
function nowyKodJednorazowy(prefix, procent, dni, opis = '') {
  let kod;
  do kod = `${prefix}-${randomTicketId().slice(0, 5)}`;
  while (sys.kody[kod]);
  sys.kody[kod] = { procent, limit: 1, uzyte: 0, wazneDo: Date.now() + dni * 86400000, opis, utworzono: now() };
  saveSys();
  return kod;
}

function buildDrop(d) {
  const zostalo = d.ilosc - d.odebrali.length;
  const koniec = d.zakonczony || zostalo <= 0 || now() >= d.koniec;
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Drop`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      koniec
        ? d.odebrali.length
          ? `> ${OE.konfetti}${S}**Drop zakończony!** Zgarnęli: ${d.odebrali.map((x) => `<@${x.u}>`).join(', ')} – gratulacje!`
          : `> ${OE.zegar}${S}**Nikt nie zdążył** – następnym razem bądźcie szybsi!`
        : `> ${OE.prezent}${S}**DROP!** Kto pierwszy kliknie __Odbierz__, ten zgarnia nagrodę – szybka piłka ⚡`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> • ${strzalka()}${S}**Nagroda:** \`${d.nagroda}\`\n` +
        `> • ${strzalka()}${S}**Zostało:** \`${Math.max(0, zostalo)}/${d.ilosc}\`\n` +
        `> • ${strzalka()}${S}**${koniec ? 'Zakończony' : 'Koniec'}:** <t:${koniec && d.zakonczonyAt ? d.zakonczonyAt : d.koniec}:R>`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`ndr_odbierz:${d.id}`).setStyle(ButtonStyle.Success).setEmoji(ce(OE.prezent)).setLabel(`${S}${koniec ? 'Drop zakończony' : 'Odbierz drop!'}`).setDisabled(koniec),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Drop'));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

function buildPanelDropow() {
  const a = DR().auto;
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Dropy`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.prezent}${S}**Szybcy wygrywają!** Co jakiś czas wpada tu __drop__ z kodem rabatowym.\n` +
        `> ${OE.arrow}${S}Kliknij **Odbierz**, zanim zrobi to ktoś inny – kod dostaniesz od razu i na PV.`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      (a.wlaczone ? `> • ${strzalka()}${S}**Auto-drop:** losowo co \`${a.coGodzin[0]}–${a.coGodzin[1]} h\` • kod \`−${a.procent}%\`\n` : '') +
        `> • ${strzalka()}${S}**Kod ważny:** \`${DR().dniWaznosci} dni\` • jeden kod na osobę w każdym dropie`,
    ),
  );
  const files = addBanner(c, 'dropy');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Dropy'));
  return { components: [c], files, flags: V2 };
}

// start dropa: procent = kod rabatowy, nagroda = własny opis (wtedy bez kodu)
async function startDrop(guild, { procent = 10, ilosc = 1, minut = 30, nagroda = '', kanal = null, auto = false, by = null } = {}) {
  const ch = kanal || (await guild.channels.fetch(kanalId(auto ? DR().auto.kanal : 'dropy') || kanalId('dropy') || '0').catch(() => null));
  if (!ch) return null;
  sys.dropy.licznik += 1;
  const d = {
    id: sys.dropy.licznik,
    guildId: guild.id,
    channelId: ch.id,
    typ: nagroda ? 'tekst' : 'kod',
    nagroda: nagroda ? String(nagroda).slice(0, 80) : `Kod −${procent}% na zamówienie`,
    procent,
    ilosc: Math.max(1, Math.min(20, ilosc)),
    koniec: now() + Math.max(1, Math.min(1440, minut)) * 60,
    odebrali: [],
    auto,
    by,
  };
  const msg = await ch.send(buildDrop(d)).catch((e) => console.error('Drop:', e.message));
  if (!msg) return null;
  d.messageId = msg.id;
  sys.dropy.aktywne[d.id] = d;
  saveSys();
  console.log(`🎁 Drop #${d.id}: ${d.nagroda} (${d.ilosc} szt.)`);
  return d;
}

async function odswiezDrop(d) {
  const ch = await client.channels.fetch(d.channelId).catch(() => null);
  await ch?.messages.edit(d.messageId, forEdit(buildDrop(d))).catch(() => {});
}

// odbiór: jedna nagroda na osobę, kod od razu w odpowiedzi i na PV
async function odbierzDrop(interaction, id) {
  const d = sys.dropy.aktywne[id];
  if (!d || d.zakonczony || now() >= d.koniec || d.odebrali.length >= d.ilosc) return interaction.reply(notice('Ten drop już się **skończył** – następnym razem szybciej!'));
  if (d.odebrali.some((x) => x.u === interaction.user.id)) return interaction.reply(notice('Ten drop już **odebrałeś** – daj szansę innym!'));
  if (blOf(interaction.guildId, interaction.user.id)) return interaction.reply(notice('Osoby z blacklisty nie biorą udziału w dropach.'));
  const wpis = { u: interaction.user.id, at: now() };
  if (d.typ === 'kod') wpis.kod = nowyKodJednorazowy('DROP', d.procent, DR().dniWaznosci, `drop #${d.id}`);
  d.odebrali.push(wpis);
  if (d.odebrali.length >= d.ilosc) Object.assign(d, { zakonczony: true, zakonczonyAt: now() });
  saveSys();
  const tresc = wpis.kod
    ? `**Masz to!** 🎉 Twój kod: \`${wpis.kod}\` (**−${d.procent}%**, ważny \`${DR().dniWaznosci} dni\`) – wpisz go w formularzu zakupu.`
    : `**Masz to!** 🎉 Wygrałeś: **${clean(d.nagroda)}** – odbierz nagrodę na __tickecie__.`;
  await interaction.reply(notice(tresc, true));
  interaction.user.send(msPanel(`${LOGO}${S}${SHOP}™ × Drop`, [`> ${OE.prezent}${S}${tresc}`], 'Drop')).catch(() => {});
  await odswiezDrop(d);
}

// co 30 s: koniec dropów po czasie + auto-dropy
async function sprawdzDropy() {
  for (const d of Object.values(sys.dropy.aktywne)) {
    if (!d.zakonczony && now() >= d.koniec) {
      Object.assign(d, { zakonczony: true, zakonczonyAt: now() });
      saveSys();
      await odswiezDrop(d);
    }
    if (d.zakonczony && now() - (d.zakonczonyAt || d.koniec) > 7 * 86400) delete sys.dropy.aktywne[d.id]; // sprzątanie po tygodniu
  }
  const a = DR().auto;
  if (!a.wlaczone) return;
  const losuj = () => now() + Math.round((a.coGodzin[0] + Math.random() * (a.coGodzin[1] - a.coGodzin[0])) * 3600);
  if (!sys.dropy.nastepny) {
    sys.dropy.nastepny = losuj();
    return saveSys();
  }
  if (now() < sys.dropy.nastepny) return;
  sys.dropy.nastepny = losuj();
  saveSys();
  const guild = client.guilds.cache.get((config.dozwoloneSerwery || [])[0]) || client.guilds.cache.first();
  if (guild) await startDrop(guild, { procent: a.procent, ilosc: a.ilosc, minut: a.minut, auto: true });
}

Object.assign(global, { DR, nowyKodJednorazowy, buildDrop, buildPanelDropow, startDrop, odbierzDrop, sprawdzDropy });
