// 🌙 Notharis Studio ︲ funkcje dla administracji:
// Dostępność zespołu • Notatki o klientach • Szablony odpowiedzi • Raport • Auto-zamykanie martwych ticketów
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

sys.notatki ||= {}; // { 'guildId:userId': [{ n, tekst, by, at }] }
const jestZespol = (member) => isSeller(member) || member?.permissions?.has(PermissionFlagsBits.ManageMessages) || TK().staffRoleIds.some((r) => member?.roles?.cache?.has(r));

// ╭──────────────── DOSTĘPNOŚĆ ZESPOŁU ────────────────╮
const DOSTEPNOSC = { dostepny: ['Dostępny', '🟢'], zajety: ['Zajęty', '🟡'], offline: ['Offline', '🔴'] };
const dostepnoscTekst = (m) => {
  const d = m?.dostepnosc;
  const [label, kropka] = DOSTEPNOSC[d?.status || 'dostepny'];
  return `${kropka} ${label}${d?.info ? ` – ${clean(d.info)}` : ''}`;
};

// ╭──────────────── NOTATKI O KLIENTACH ────────────────╮
const notatkiOf = (guildId, userId) => sys.notatki[`${guildId}:${userId}`] || [];
function buildNotatki(guildId, userId) {
  const lista = notatkiOf(guildId, userId);
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}Notatki o kliencie`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.osoba}${S}**Klient:** <@${userId}>\n` +
        (lista.length
          ? lista.map((x) => `> \`${x.n}.\`${S}${clean(x.tekst)} — <@${x.by}> <t:${x.at}:R>`).join('\n')
          : `> ${OE.info}${S}Brak notatek – dodasz przez \`/notatka dodaj\`.`),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`-# ${OE.klodka}${S}Widzi to tylko zespół.`));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

// ╭──────────────── SZABLONY ODPOWIEDZI ────────────────╮
const SZABLONY = () => config.szablony || [];
function buildSzablon(s, t, sprzedawcaId) {
  const wstaw = (x) =>
    String(x)
      .replace(/\{klient\}/g, `<@${t.ownerId}>`)
      .replace(/\{sprzedawca\}/g, `<@${sprzedawcaId}>`)
      .replace(/\{usluga\}/g, ticketLabel(t))
      .replace(/\{kwota\}/g, t.price ? pln(t.price) : 'do ustalenia');
  return {
    ...msPanel(`${LOGO}${S}${SHOP}™ × ${s.nazwa}`, [wstaw(s.tresc).split('\n').map((l, i) => `> ${i ? OE.arrow : OE[s.emoji] || OE.info}${S}${l}`)], s.nazwa),
    allowedMentions: { users: [t.ownerId] },
  };
}
function buildSzablonyWybor() {
  const c = newContainer();
  c.addTextDisplayComponents(text(`${OE.olowek}${S}Który **szablon** wysłać do klienta?`));
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('mst_szablon')
        .setPlaceholder(`📝${S}Wybierz szablon`)
        .addOptions(SZABLONY().map((s) => ({ label: `${S}${s.nazwa}`, value: s.id, description: s.tresc.replace(/\n/g, ' ').replace(/\*\*/g, '').replace(/\{\w+\}/g, '…').slice(0, 100), emoji: ce(OE[s.emoji] || OE.info) }))),
    ),
  );
  return { components: [c], flags: V2 };
}

// ╭──────────────── RAPORT (dzień / tydzień / miesiąc) ────────────────╮
const OKRESY = { dzien: ['Dzisiaj', 1], tydzien: ['Ostatnie 7 dni', 7], miesiac: ['Ostatnie 30 dni', 30] };
function buildRaport(guildId, okres) {
  const [nazwa, dni] = OKRESY[okres] || OKRESY.tydzien;
  // „dzisiaj” = od północy czasu polskiego
  const [r, m, d] = dzienWarszawa().split('-').map(Number);
  const polnocUtc = Date.UTC(r, m - 1, d);
  const od = okres === 'dzien' ? Math.floor((polnocUtc - warsawOffsetMs(polnocUtc)) / 1000) : now() - dni * 86400;
  const zakupy = db.purchases.filter((p) => p.guildId === guildId && p.createdAt >= od);
  const obrot = zakupy.reduce((s, p) => s + p.amount, 0);
  const tickety = Object.values(sys.tickets).filter((t) => t.guildId === guildId);
  const nowe = tickety.filter((t) => t.createdAt >= od);
  const zamkniete = tickety.filter((t) => t.closedAt >= od).length;
  const otwarte = tickety.filter((t) => !t.closed).length;
  const lc = Object.entries(sys.dzienne)
    .filter(([d]) => new Date(`${d}T23:59:59Z`).getTime() / 1000 >= od)
    .reduce((s, [, x]) => s + x.lc, 0);
  const opinie = opdb.opinions.filter((o) => o.guildId === guildId && o.createdAt >= od).length;
  const oceny = sys.oceny.filter((o) => o.guildId === guildId && o.at >= od);
  const srOcen = oceny.length ? oceny.reduce((s, o) => s + o.n, 0) / oceny.length : 0;
  const pierwszy = {};
  for (const p of db.purchases.filter((x) => x.guildId === guildId)) pierwszy[p.clientId] = Math.min(pierwszy[p.clientId] ?? Infinity, p.createdAt);
  const nowiKlienci = Object.values(pierwszy).filter((x) => x >= od).length;
  const ranking = {};
  for (const p of zakupy) (ranking[p.sellerId] ||= { kwota: 0, ile: 0 }), (ranking[p.sellerId].kwota += p.amount), (ranking[p.sellerId].ile += 1);
  const top = Object.entries(ranking)
    .sort((a, b) => b[1].kwota - a[1].kwota)
    .slice(0, 5);
  const uslugi = {};
  for (const t of nowe.filter((x) => x.service)) uslugi[t.service] = (uslugi[t.service] || 0) + 1;
  const hit = Object.entries(uslugi).sort((a, b) => b[1] - a[1])[0];
  const MEDALE = ['🥇', '🥈', '🥉', '4.', '5.'];
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Raport`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${OE.kalendarz}${S}**Okres:** \`${nazwa}\` • od <t:${od}:f>`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> • ${OE.koszyk}${S}**Obrót:** \`${pln(obrot)}\` • **Zlecenia:** \`${zakupy.length}\`\n` +
        `> • ${OE.ticket}${S}**Nowe tickety:** \`${nowe.length}\` • **Zamknięte:** \`${zamkniete}\` • **Otwarte teraz:** \`${otwarte}\`\n` +
        `> • ${OE.legit}${S}**Legit checki:** \`${lc}\` • **Nowe opinie:** \`${opinie}\`\n` +
        `> • ${OE.gwiazda}${S}**Ocena obsługi:** ${oceny.length ? `\`${srOcen.toFixed(2)}/5\` z \`${oceny.length} ${oceny.length === 1 ? 'oceny' : 'ocen'}\`` : '`brak ocen`'}\n` +
        `> • ${OE.members}${S}**Nowi klienci:** \`${nowiKlienci}\`${hit ? ` • **Hit:** \`${TK().services.find((s) => s.id === hit[0])?.label || hit[0]}\` (\`${hit[1]}×\`)` : ''}`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `### ${OE.medal}${S}Ranking sprzedawców\n` +
        (top.length ? top.map(([id, x], i) => `> ${MEDALE[i]}${S}<@${id}> — \`${pln(x.kwota)}\` • \`${odmianaZlecen(x.ile)}\``).join('\n') : `> ${OE.info}${S}Brak zleceń w tym okresie.`),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Raport'));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

// ╭──────────────── AUTO-ZAMYKANIE MARTWYCH TICKETÓW ────────────────╮
const AZ = () => config.autoZamykanie || { poGodzinach: 48, ostrzezenieGodzin: 24 };
function buildMartwyTicket(t) {
  const koniec = now() + AZ().ostrzezenieGodzin * 3600;
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Cisza w Tickecie`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.zegar}${S}<@${t.ownerId}> w tym tickecie **nic się nie dzieje** od \`${AZ().poGodzinach} h\`.\n` +
        `> ${OE.klodka}${S}Ticket **zamknie się sam** <t:${koniec}:R> – chyba że ktoś coś __napisze__ albo kliknie __poniżej__.`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(stackBtn('msid_keep', 'Zostaw ticket otwarty', OE.klodka_otwarta));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Cisza w Tickecie'));
  return { components: [c], flags: V2, allowedMentions: { users: [t.ownerId] } };
}
// każda wiadomość w tickecie (z wiadomosci.js)
function aktywnoscTicketu(t) {
  t.lastMsgAt = now();
  t.martwyWarnAt = null;
  saveSys();
}
async function sprawdzMartwe() {
  const az = AZ();
  for (const t of Object.values(sys.tickets)) {
    if (t.closed) continue;
    const ostatnio = Math.max(t.lastMsgAt || 0, t.createdAt || 0, t.keepAt || 0);
    if (!t.martwyWarnAt && now() - ostatnio > az.poGodzinach * 3600) {
      const ch = await client.channels.fetch(t.channelId).catch(() => null);
      if (!ch) continue;
      t.martwyWarnAt = now();
      saveSys();
      await ch.send(buildMartwyTicket(t)).catch(() => {});
    } else if (t.martwyWarnAt && now() - t.martwyWarnAt > az.ostrzezenieGodzin * 3600) {
      const ch = await client.channels.fetch(t.channelId).catch(() => null);
      if (ch) await finishClose(ch.guild, ch, t, client.user.id, `Brak aktywności przez ${az.poGodzinach + az.ostrzezenieGodzin} h`, 3000);
    }
  }
}

Object.assign(global, { jestZespol, DOSTEPNOSC, dostepnoscTekst, notatkiOf, buildNotatki, SZABLONY, buildSzablon, buildSzablonyWybor, OKRESY, buildRaport, buildMartwyTicket, aktywnoscTicketu, sprawdzMartwe });
