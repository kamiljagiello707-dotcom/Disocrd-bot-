// 🌙 Notharis Studio ︲ Gotowe boty (paczki w cenniku) + „Wyceń swojego bota”
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)
//
// cennik → menu „Wybierz bota” → karta paczki (cena, hosting, moduły z funkcjami) → kup z hostingiem / bez → ticket z ceną
// cennik → „Wyceń swojego bota” → baza + funkcje + hosting → cena od–do i czas → „Zamów z tą wyceną” → ticket z wyceną

const BD = () => config.botyDiscord || { hosting: 0, paczki: [], opisy: {}, przygotuj: [], wycena: { rozrzut: 0.25, bazy: [], funkcje: [], hosting: [] } };
const WY = () => BD().wycena;
const ik = (k) => OE[k] || E[k] || OE.arrow;
const strz = () => E.e27 || OE.arrow; // » podwójna strzałka (jak w kadrze)
const kwota = (n) => `${Number.isInteger(n) ? n : Number(n).toFixed(2)} PLN`;
const paczkaBota = (id) => BD().paczki.find((p) => p.id === id);
const maKarte = (p) => Boolean(p?.moduly?.length);
const ileFunkcji = (p) => (p.moduly || []).reduce((s, m) => s + m.funkcje.length, 0);
const odmFunkcji = (n) => (n === 1 ? 'funkcja' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'funkcje' : 'funkcji');
const odmModulow = (n) => (n === 1 ? 'module' : 'modułach');
const odmDni = (n) => (n === 1 ? 'dzień' : 'dni');
const NA_STRONE = 3; // modułów na stronę w „Wszystkie funkcje”
const stronyFunkcji = (p) => Math.max(1, Math.ceil((p.moduly || []).length / NA_STRONE));
const pracBotow = (guildId) => pracePf(guildId, 's-bot').length;
const przycisk = (id, label, emoji, style = ButtonStyle.Secondary, disabled = false) =>
  new ButtonBuilder().setCustomId(id).setStyle(style).setEmoji(ce(emoji)).setLabel(`${S}${label}`).setDisabled(disabled);
const rzad = (...b) => new ActionRowBuilder().addComponents(...b);

// ╭──────────────── W CENNIKU ────────────────╮
function liniePaczek() {
  const paczki = BD().paczki;
  if (!paczki.length) return null;
  const ceny = paczki.map((p) => p.cena).filter((x) => typeof x === 'number');
  return (
    `### ${OE.pos_bot}${S}Gotowe boty\n` +
    `> ${OE.paczka}${S}**Szukasz gotowego bota?** Paczki od \`${kwota(Math.min(...ceny))}\` – postawione, skonfigurowane i __hostowane u nas__!\n` +
    paczki.map((p) => `> • ${ik(p.emoji)}${S}**${p.nazwa}** — \`${p.cena == null ? 'wycena indywidualna' : kwota(p.cena)}\`${p.dopisek ? ` • ${clean(p.dopisek)}` : ''}`).join('\n') +
    (BD().hosting ? `\n> ${OE.rakieta}${S}**Hosting u nas:** \`${kwota(BD().hosting)} / miesiąc\` – bot śmiga 24/7, a my pilnujemy, żeby działał.` : '')
  );
}
function menuPaczek() {
  const paczki = BD().paczki;
  if (!paczki.length) return [];
  return [
    rzad(
      new StringSelectMenuBuilder()
        .setCustomId('nbd_paczka')
        .setPlaceholder(`🤖${S}Kliknij, aby wybrać bota i zobaczyć funkcje`)
        .addOptions(
          paczki.map((p) => ({
            label: `${S}${p.nazwa}`,
            value: p.id,
            description: `${p.cena == null ? 'wycena indywidualna' : kwota(p.cena)}${p.dopisek ? ` • ${p.dopisek}` : ''}`.slice(0, 100),
            emoji: ce(ik(p.emoji)),
          })),
        ),
    ),
    rzad(przycisk('nbd_wycena', 'Wyceń swojego bota', OE.kasa), przycisk('nbd_ai', 'Wyceń z AI', OE.pomysl)),
  ];
}

// ╭──────────────── KARTA PACZKI ────────────────╮
function miniaturka(p) {
  if (/^https?:\/\//.test(p.obrazek || '')) return { url: p.obrazek, files: [] };
  const logo = path.join(ROOT, 'logo', 'logo-ikona.png');
  return fs.existsSync(logo) ? { url: 'attachment://logo-ikona.png', files: [new AttachmentBuilder(logo, { name: 'logo-ikona.png' })] } : { url: null, files: [] };
}
const modulyTekst = (moduly) => moduly.map((m) => `### ${ik(m.emoji)}${S}${m.nazwa}\n${m.funkcje.map((f) => `\`${f}\``).join(' ')}`).join('\n');

function buildPaczka(guildId, id) {
  const p = paczkaBota(id);
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × ${p.nazwa}`));
  c.addSeparatorComponents(sep());
  const n = ileFunkcji(p);
  const info = text(
    `### ${ik(p.emoji)}${S}${p.nazwa}\n` +
      `> • ${strz()}${S}**Cena:** \`${kwota(p.cena)}\` jednorazowo\n` +
      (BD().hosting ? `> • ${strz()}${S}**Hosting:** \`${kwota(BD().hosting)} / miesiąc\` (płatny osobno)\n` : '') +
      `> • ${strz()}${S}**W paczce:** \`${n}+\` ${odmFunkcji(n)} w \`${p.moduly.length}\` ${odmModulow(p.moduly.length)}`,
  );
  const mini = miniaturka(p);
  if (mini.url) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(info).setThumbnailAccessory(new ThumbnailBuilder().setURL(mini.url)));
  else c.addTextDisplayComponents(info);
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${p.opis}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(modulyTekst(p.moduly)));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.info}${S}Nie wszystko jest tu wypisane – bot ma **więcej funkcji**. Chcesz dopytać o coś konkretnego? **Otwórz ticket**, odpowiemy na luzie.\n` +
        `> ${OE.info}${S}Listę rzeczy, które musisz przygotować (grafiki, emotki, teksty), **dostaniesz na tickecie** po zakupie.`,
    ),
  );
  c.addSeparatorComponents(sep());
  const h = BD().hosting;
  c.addActionRowComponents(
    rzad(
      new StringSelectMenuBuilder()
        .setCustomId(`nbd_kup:${p.id}`)
        .setPlaceholder(sys.studio.open ? `🛒${S}Kliknij, aby zakupić tego bota!` : `⏸️${S}Teraz nie przyjmujemy zamówień`)
        .setDisabled(!sys.studio.open)
        .addOptions(
          { label: `${S}Bez hostingu`, value: 'bez', description: `${kwota(p.cena)} jednorazowo`, emoji: ce(OE.koszyk) },
          ...(h ? [{ label: `${S}Z hostingiem u nas`, value: 'host', description: `${kwota(p.cena)} + ${kwota(h)} / miesiąc`, emoji: ce(OE.rakieta) }] : []),
        ),
    ),
  );
  const prace = pracBotow(guildId);
  c.addActionRowComponents(rzad(przycisk(`nbd_fun:${p.id}:0:k`, `Wszystkie funkcje (${stronyFunkcji(p)} str.)`, E.e29 || OE.paczka)));
  c.addActionRowComponents(rzad(przycisk(`nbd_pf:${p.id}`, `Portfolio (${prace})`, OE.lupa, ButtonStyle.Secondary, !prace)));
  c.addActionRowComponents(rzad(przycisk(`nbd_prz:${p.id}`, 'Co przygotować', OE.zwoj)));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot(p.nazwa));
  return { components: [c], files: mini.files, flags: EPH, allowedMentions: { parse: [] } };
}

// „Wszystkie funkcje” – moduły z opisem każdej funkcji, po 3 na stronę
function buildFunkcjePaczki(id, strona) {
  const p = paczkaBota(id);
  const ile = stronyFunkcji(p);
  const s = Math.min(Math.max(0, strona), ile - 1);
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × ${p.nazwa}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${E.e29 || OE.paczka}${S}**Wszystkie funkcje** – strona \`${s + 1}/${ile}\``));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      p.moduly
        .slice(s * NA_STRONE, (s + 1) * NA_STRONE)
        .map((m) => `### ${ik(m.emoji)}${S}${m.nazwa}\n` + m.funkcje.map((f) => `> • ${strz()}${S}**${f}**${BD().opisy?.[f] ? ` – ${BD().opisy[f]}` : ''}`).join('\n'))
        .join('\n'),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    rzad(
      new ButtonBuilder().setCustomId(`nbd_fun:${p.id}:${s - 1}`).setStyle(ButtonStyle.Secondary).setLabel('◀').setDisabled(s === 0),
      new ButtonBuilder().setCustomId(`nbd_fun:${p.id}:${s + 1}`).setStyle(ButtonStyle.Secondary).setLabel('▶').setDisabled(s >= ile - 1),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot(p.nazwa));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

function buildPrzygotuj(id) {
  const p = paczkaBota(id);
  const lista = p?.przygotuj || BD().przygotuj || [];
  const panel = msPanel(
    `${LOGO}${S}${SHOP}™ × Co przygotować`,
    [
      [`> ${OE.zwoj}${S}Pełną listę **dostaniesz na tickecie** po zakupie. Na start przyda się:`],
      lista.map((x) => `> • ${strz()}${S}${x}`),
      [`> ${OE.info}${S}Czegoś nie masz? **Spoko** – grafiki, emotki i serwer też ogarniemy.`],
    ],
    'Co przygotować',
  );
  return { ...panel, flags: EPH };
}

// tekst do formularza zamówienia (pole „Opisz, czego potrzebujesz”)
function opisZamowieniaPaczki(p, zHostingiem) {
  return (
    `Paczka: ${p.nazwa} (${kwota(p.cena)})\n` +
    `Hosting: ${zHostingiem ? `tak – ${kwota(BD().hosting)} / miesiąc` : 'nie'}\n\n` +
    'Nazwa serwera i co chcesz zmienić w bocie: '
  ).slice(0, 1000);
}

// ╭──────────────── WYCEŃ SWOJEGO BOTA ────────────────╮
const wycenyBotow = new Map(); // `${guildId}:${userId}` → { baza, funkcje: [], hosting } (do restartu bota)
const stanWyceny = (guildId, userId) => {
  const k = `${guildId}:${userId}`;
  if (!wycenyBotow.has(k)) wycenyBotow.set(k, { baza: WY().bazy[0]?.id, funkcje: [], hosting: WY().hosting[0]?.id });
  return wycenyBotow.get(k);
};
const resetWyceny = (guildId, userId) => wycenyBotow.delete(`${guildId}:${userId}`);

function liczWycene(st) {
  const w = WY();
  const baza = w.bazy.find((b) => b.id === st.baza) || w.bazy[0];
  const funkcje = w.funkcje.filter((f) => st.funkcje.includes(f.id));
  const hosting = w.hosting.find((h) => h.id === st.hosting) || w.hosting[0];
  const suma = (baza?.cena || 0) + funkcje.reduce((s, f) => s + f.cena, 0);
  const r = w.rozrzut ?? 0.25;
  const do5 = (x) => Math.max(5, Math.round(x / 5) * 5);
  const dni = Math.max(1, Math.ceil((baza?.dni || 0) + funkcje.reduce((s, f) => s + (f.dni || 0), 0)));
  return { baza, funkcje, hosting, suma, od: do5(suma * (1 - r)), do: do5(suma * (1 + r)), dni };
}

function opisZamowieniaWyceny(x) {
  return (
    `Wycena z kalkulatora: ${x.od}–${x.do} PLN • ok. ${x.dni} ${odmDni(x.dni)}\n` +
    `Baza: ${x.baza?.nazwa}\n` +
    `Funkcje: ${x.funkcje.length ? x.funkcje.map((f) => f.nazwa).join(', ') : 'brak'}\n` +
    `Hosting: ${x.hosting?.cena ? `${x.hosting.nazwa} (${kwota(x.hosting.cena)})` : 'nie'}\n\n` +
    'Opisz swój serwer i co bot ma robić: '
  ).slice(0, 1000);
}

function buildWycena(st) {
  const w = WY();
  const x = liczWycene(st);
  const n = x.funkcje.length;
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Wycena Bota`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${OE.pos_bot}${S}**Wyceń swojego bota** – wybierz bazę, funkcje i hosting, a od razu zobaczysz **szacunkową cenę** i czas realizacji.`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `### ${OE.lista}${S}Twój bot (\`${n}\` ${odmFunkcji(n)})\n` +
        `> • ${strz()}${S}**Baza:** ${x.baza?.nazwa} – \`${kwota(x.baza?.cena || 0)}\`\n` +
        (n ? `> • ${strz()}${S}**Funkcje:** ${x.funkcje.map((f) => `\`${f.nazwa}\``).join(' ')}\n` : `> • ${strz()}${S}Nie wybrano jeszcze funkcji – zaznacz je na liście **poniżej**.\n`) +
        `> • ${strz()}${S}**Hosting:** ${x.hosting?.cena ? `${x.hosting.nazwa.replace(/^Hosting /, '')} – \`${kwota(x.hosting.cena)}\`` : `\`${x.hosting?.nazwa || 'Bez hostingu'}\``}`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `### ${OE.kasa}${S}Szacunkowa cena\n` +
        `> • ${strz()}${S}**Bot:** \`${x.od} PLN – ${x.do} PLN\`\n` +
        (x.hosting?.cena ? `> • ${strz()}${S}**Hosting:** \`${kwota(x.hosting.cena)}\` (${x.hosting.nazwa.replace(/^Hosting /, '')})\n` : '') +
        `> • ${strz()}${S}**Czas realizacji:** ok. \`${x.dni} ${odmDni(x.dni)}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${OE.info}${S}Wycena jest **orientacyjna** – ostateczną cenę ustala zespół na tickecie.`));
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    rzad(
      new StringSelectMenuBuilder()
        .setCustomId('nbd_w_baza')
        .setPlaceholder(`✏️${S}Wybierz bazę bota`)
        .addOptions(w.bazy.map((b) => ({ label: `${S}${b.nazwa} - ${kwota(b.cena)}`, value: b.id, emoji: ce(ik(b.emoji)), default: b.id === x.baza?.id }))),
    ),
    rzad(
      new StringSelectMenuBuilder()
        .setCustomId('nbd_w_fun')
        .setPlaceholder(`🧩${S}Kliknij, aby zaznaczyć funkcje`)
        .setMinValues(0)
        .setMaxValues(w.funkcje.length)
        .addOptions(w.funkcje.map((f) => ({ label: `${S}${f.nazwa}`, value: f.id, description: `+${kwota(f.cena)}`, emoji: ce(OE.puzzle), default: st.funkcje.includes(f.id) }))),
    ),
    rzad(
      new StringSelectMenuBuilder()
        .setCustomId('nbd_w_host')
        .setPlaceholder(`🚀${S}Hosting`)
        .addOptions(w.hosting.map((h) => ({ label: `${S}${h.nazwa}`, value: h.id, description: h.cena ? kwota(h.cena) : 'sam hostujesz bota', emoji: ce(ik(h.emoji)), default: h.id === x.hosting?.id }))),
    ),
  );
  c.addActionRowComponents(rzad(przycisk('nbd_w_zamow', 'Zamów z tą wyceną', OE.koszyk, ButtonStyle.Success, !sys.studio.open)));
  c.addActionRowComponents(rzad(przycisk('nbd_w_reset', 'Wyczyść', OE.odswiez)));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Wycena Bota'));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

// ╭──────────────── TICKET: paczka / wycena ────────────────╮
// dopisek w ID formularza („mst_m:zakup:pk-shop-h” albo „…:wy”) → dane do ticketa
function zamowienieZFormularza(extra, guildId, userId) {
  const pk = /^pk-([\w-]+?)(-h)?$/.exec(extra || '');
  if (pk) {
    const p = paczkaBota(pk[1]);
    if (p && p.cena != null) return { paczka: { id: p.id, nazwa: p.nazwa, cena: p.cena, hosting: Boolean(pk[2]) } };
  }
  if (extra === 'ai') {
    const w = ostatnieAI.get(kluczGU(guildId, userId));
    if (w) return { wycena: { zrodlo: w.zrodlo, baza: w.baza?.nazwa, funkcje: [...w.funkcje.map((f) => f.nazwa), ...w.dodatkowe.map((d) => `${d.nazwa} (+${d.cena} PLN)`)], hosting: null, od: w.od, do: w.do, dni: w.dni } };
  }
  if (extra === 'wy') {
    const x = liczWycene(stanWyceny(guildId, userId));
    return { wycena: { baza: x.baza?.nazwa, funkcje: x.funkcje.map((f) => f.nazwa), hosting: x.hosting?.cena ? `${x.hosting.nazwa} (${kwota(x.hosting.cena)})` : null, od: x.od, do: x.do, dni: x.dni } };
  }
  return {};
}
function liniePodsumowania(t) {
  const l = [];
  if (t.paczka) l.push(`> - ${OE.arrow}${S}**Paczka:** \`${t.paczka.nazwa}\` • \`${kwota(t.paczka.cena)}\`${t.paczka.hosting ? ` + hosting \`${kwota(BD().hosting)} / miesiąc\`` : ''}`);
  if (t.wycena) {
    l.push(`> - ${OE.arrow}${S}**${t.wycena.zrodlo === 'AI' ? 'Wycena AI' : t.wycena.zrodlo === 'auto' ? 'Wycena automatyczna' : 'Wycena z kalkulatora'}:** \`${t.wycena.od} PLN – ${t.wycena.do} PLN\` • ok. \`${t.wycena.dni} ${odmDni(t.wycena.dni)}\``);
    l.push(`> - ${OE.arrow}${S}**Funkcje:** ${t.wycena.funkcje.length ? t.wycena.funkcje.map((f) => `\`${f}\``).join(' ') : '`brak`'}${t.wycena.hosting ? ` • **Hosting:** \`${t.wycena.hosting}\`` : ''}`);
  }
  return l;
}

Object.assign(global, {
  WY,
  paczkaBota,
  maKarte,
  liniePaczek,
  menuPaczek,
  buildPaczka,
  buildFunkcjePaczki,
  stronyFunkcji,
  buildPrzygotuj,
  opisZamowieniaPaczki,
  stanWyceny,
  resetWyceny,
  liczWycene,
  opisZamowieniaWyceny,
  buildWycena,
  zamowienieZFormularza,
  liniePodsumowania,
  kwotaPln: kwota,
});
