// 🌊 WaveStudio ︲ Rekrutacja do administracji (Pomocnik, Moderator, Administrator, Zarząd)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)
//
// kandydat: stanowisko → sprawdzenie wymagań → podanie w 3 krokach → status na PV → (rozmowa) → okres próbny → pełny skład
// zarząd:   karta podania z głosowaniem Za / Przeciw / Wstrzymuję, notatki, rozmowa (kanał), przyjęcie, odrzucenie z powodem
// owner/zarząd: powołania (osoba przyjmuje na PV), wpis obecnej administracji, awans, degradacja, zdjęcie, skład, historia

sys.rekrutacjaAdm ||= {};
const RAD = sys.rekrutacjaAdm;
for (const [k, v] of Object.entries({ licznik: 0, podania: {}, szkice: {}, sklad: {}, powolania: {}, historia: [], odrzucenia: {}, aktywnosc: {}, otwarte: {} })) RAD[k] ??= v;

const RA = () => ({ rekruterzy: [], glosyDoPrzyjecia: 2, okresProbnyDni: 7, odstepPoOdrzuceniuDni: 14, waznoscPowolaniaGodzin: 72, stanowiska: [], pytaniaRozmowa: [], ...config.rekrutacjaAdm });
const stAdm = (id) => RA().stanowiska.find((s) => s.id === id);
const idxAdm = (id) => RA().stanowiska.findIndex((s) => s.id === id);
const ikAdm = (st) => OE[st?.emoji] || E[st?.emoji] || OE.tarcza;
const otwarteAdm = (st) => !st.tylkoPowolanie && (RAD.otwarte[st.id] ?? st.otwarte !== false);
const dni = (ms) => Math.floor(ms / 86400000);
const jestRolaAdm = (rola) => RA().stanowiska.some((s) => s.nazwa === rola || String(rola || '').endsWith(` • ${s.nazwa}`));
const odmDniAdm = (n) => `${n} ${n === 1 ? 'dzień' : 'dni'}`;
const AKTYWNE = ['nowe', 'rozmowa'];
const STATUSY = { nowe: ['Nowe – czeka na głosy', 'zegar'], rozmowa: ['Zaproszony na rozmowę', 'czat'], przyjete: ['Przyjęty – okres próbny', 'check'], odrzucone: ['Odrzucone', 'x'], wycofane: ['Wycofane przez kandydata', 'x'] };

const jestRekruterem = (member) =>
  Boolean(member) &&
  (member.permissions?.has(PermissionFlagsBits.Administrator) || jestOwnerem(member.guild?.id, member.id, member) || RA().rekruterzy.some((r) => member.roles?.cache?.has(r)));

// ── ile osób na stanowisku (skład prowadzony przez bota) i obecne stanowisko osoby ──
const skladNa = (guildId, stId) => Object.entries(RAD.sklad).filter(([k, v]) => k.startsWith(`${guildId}:`) && v.stanowisko === stId);
function aktualneStanowisko(guildId, userId, member) {
  const zap = RAD.sklad[kluczGU(guildId, userId)];
  if (zap) return zap.stanowisko;
  const z = [...RA().stanowiska].reverse().find((s) => isId(s.rolaId) && member?.roles?.cache?.has(s.rolaId));
  return z?.id || null;
}

// ── licznik wiadomości (do wymagań) – zapis co 30 s ──
let aktywnoscBrudna = false;
client.on('messageCreate', (msg) => {
  if (!msg.guild || msg.author?.bot || msg.system) return;
  const k = kluczGU(msg.guild.id, msg.author.id);
  RAD.aktywnosc[k] = (RAD.aktywnosc[k] || 0) + 1;
  aktywnoscBrudna = true;
});

// ╭──────────────── WYMAGANIA ────────────────╮
async function sprawdzWymagania(guild, userId, st) {
  const member = await guild.members.fetch(userId).catch(() => null);
  const w = st.wymagania || {};
  const kontoDni = member?.user?.createdTimestamp ? dni(Date.now() - member.user.createdTimestamp) : 0;
  const serwerDni = member?.joinedTimestamp ? dni(Date.now() - member.joinedTimestamp) : 0;
  const wiad = RAD.aktywnosc[kluczGU(guild.id, userId)] || 0;
  const teraz = aktualneStanowisko(guild.id, userId, member);
  const aktywne = Object.values(RAD.podania).find((p) => p.guildId === guild.id && p.userId === userId && AKTYWNE.includes(p.status));
  const odrz = RAD.odrzucenia[kluczGU(guild.id, userId)];
  const kiedyZnowu = odrz ? odrz + RA().odstepPoOdrzuceniuDni * 86400 : 0;
  const lista = [
    { ok: otwarteAdm(st), tekst: otwarteAdm(st) ? 'Rekrutacja **otwarta**' : 'Rekrutacja na to stanowisko jest **zamknięta**' },
    { ok: skladNa(guild.id, st.id).length < (st.miejsca || 99), tekst: `Wolne miejsca: \`${Math.max(0, (st.miejsca || 99) - skladNa(guild.id, st.id).length)}/${st.miejsca || '∞'}\`` },
    { ok: kontoDni >= (w.dniKonta || 0), tekst: `Konto Discord: \`${odmDniAdm(kontoDni)}\` (min. \`${w.dniKonta || 0}\`)` },
    { ok: serwerDni >= (w.dniNaSerwerze || 0), tekst: `Na serwerze: \`${odmDniAdm(serwerDni)}\` (min. \`${w.dniNaSerwerze || 0}\`)` },
    ...(w.wiadomosci ? [{ ok: wiad >= w.wiadomosci, tekst: `Wiadomości: \`${wiad}\` (min. \`${w.wiadomosci}\`)` }] : []),
    ...(w.zeStanowiska ? [{ ok: idxAdm(teraz) >= idxAdm(w.zeStanowiska), tekst: `Tylko awans – musisz być już **${stAdm(w.zeStanowiska)?.nazwa}**` }] : []),
    { ok: !blOf(guild.id, userId), tekst: blOf(guild.id, userId) ? 'Jesteś na **blackliście**' : 'Czysto – brak blacklisty' },
    { ok: idxAdm(teraz) < idxAdm(st.id), tekst: teraz ? `Obecnie: **${stAdm(teraz)?.nazwa}**` : 'Nie jesteś jeszcze w administracji' },
    { ok: !aktywne, tekst: aktywne ? `Masz już otwarte podanie \`#${aktywne.id}\`` : 'Brak otwartego podania' },
    { ok: now() >= kiedyZnowu, tekst: now() >= kiedyZnowu ? 'Brak przerwy po odrzuceniu' : `Kolejne podanie możesz złożyć <t:${kiedyZnowu}:R>` },
  ];
  return { ok: lista.every((x) => x.ok), lista, metryki: { kontoDni, serwerDni, wiad, teraz }, member };
}
const linieWymagan = (lista) => lista.map((x) => `> ${x.ok ? '✅' : '❌'}${S}${x.tekst}`).join('\n');

// ╭──────────────── PANEL PUBLICZNY ────────────────╮
function buildPanelRekrutacjiAdm(guildId) {
  const st = RA().stanowiska;
  const wolneNa = (s) => Math.max(0, (s.miejsca || 0) - skladNa(guildId, s.id).length);
  const statusSt = (s) => (s.tylkoPowolanie ? 'tylko z powołania' : !otwarteAdm(s) ? 'Zamknięta' : wolneNa(s) ? 'Otwarta' : 'Brak miejsc');
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Rekrutacja do Administracji`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${OE.tarcza}${S}**Chcesz dołączyć do administracji?** Wybierz stanowisko __poniżej__ – resztę ogarniemy krok po kroku.`));
  c.addSeparatorComponents(sep());
  // smooth: jedna linijka na stanowisko – opis i wymagania są po wybraniu z menu
  c.addTextDisplayComponents(
    text(st.map((s) => `> **${s.nazwa}** — \`${statusSt(s)}\`${s.tylkoPowolanie ? '' : ` • wolne \`${wolneNa(s)}/${s.miejsca || 0}\``}`).join('\n')),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${OE.lista}${S}Podanie → głosowanie → rozmowa → okres próbny \`${odmDniAdm(RA().okresProbnyDni)}\`. Każdą zmianę dostaniesz na **PV**.`));
  c.addSeparatorComponents(sep());
  const doWyboru = st.filter((s) => !s.tylkoPowolanie);
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('nra_wybierz')
        .setPlaceholder(`🛡️${S}Wybierz stanowisko i sprawdź wymagania`)
        .addOptions(doWyboru.map((s) => ({ label: `${s.nazwa}`, value: s.id, description: `${statusSt(s)} • wolne ${wolneNa(s)}/${s.miejsca || 0}`.slice(0, 100), emoji: ce(ikAdm(s)) }))),
    ),
  );
  c.addActionRowComponents(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('nra_moje').setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.lupa)).setLabel(`Moje podanie`)));
  const files = addBanner(c, 'rekrutacjaadm');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Rekrutacja do Administracji'));
  return { components: [c], files, flags: V2, allowedMentions: { parse: [] } };
}

// karta stanowiska z wymaganiami (prywatnie) – „Wypełnij podanie” tylko gdy wszystko ✅
function buildKartaStanowiska(st, w) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × ${st.nazwa}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${ikAdm(st)}${S}${st.opis}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`### ${OE.lista}${S}Wymagania\n${linieWymagan(w.lista)}\n> ${OE.info}${S}Wiek (min. \`${st.wymagania?.wiek || 13}\`) podasz w formularzu.`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      w.ok
        ? `> ${OE.check}${S}**Wszystko gra!** Podanie ma \`3\` kroki: o Tobie → \`${(st.pytania || []).length}\` pytań na stanowisko → potwierdzenie.`
        : `> ${OE.x}${S}Jeszcze **nie spełniasz** wszystkich wymagań – wróć, jak będą __zielone__.`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`nra_start:${st.id}`).setStyle(ButtonStyle.Success).setEmoji(ce(OE.olowek)).setLabel(`Wypełnij podanie`).setDisabled(!w.ok)),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Rekrutacja do Administracji'));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

// ╭──────────────── FORMULARZ (3 KROKI) ────────────────╮
const KROKI = ['O Tobie', 'Pytania na stanowisko', 'Potwierdzenie'];
const poleRa = (id, label, placeholder, { styl = TextInputStyle.Short, wymagane = true, max = 100, min, opis, wartosc } = {}) => {
  const p = new TextInputBuilder().setCustomId(id).setStyle(styl).setPlaceholder(placeholder).setRequired(wymagane).setMaxLength(max);
  if (min) p.setMinLength(min);
  if (wartosc) p.setValue(String(wartosc).slice(0, max));
  const l = new LabelBuilder().setLabel(label.slice(0, 45)).setTextInputComponent(p);
  if (opis) l.setDescription(opis.slice(0, 100));
  return l;
};
function modalKroku(st, krok, szkic = {}) {
  const o = szkic.odpowiedzi || {};
  const m = new ModalBuilder().setCustomId(`nra_m${krok}:${st.id}`).setTitle(`Podanie: ${st.nazwa} (${krok}/3)`.slice(0, 45));
  if (krok === 1) {
    m.addLabelComponents(
      poleRa('imie', 'Jak się do Ciebie zwracać?', 'np. Kuba', { max: 40, wartosc: o.imie }),
      poleRa('wiek', 'Ile masz lat?', 'np. 16', { max: 3, wartosc: o.wiek }),
      poleRa('godziny', 'Ile godzin dziennie możesz poświęcić?', 'np. 3 h', { max: 30, wartosc: o.godziny }),
      poleRa('kiedy', 'W jakich godzinach jesteś aktywny?', 'np. 16:00–22:00, weekendy cały dzień', { max: 80, wartosc: o.kiedy }),
      poleRa('doswiadczenie', 'Doświadczenie w administracji', 'Gdzie byłeś w administracji? Co robiłeś? (jak nigdzie – napisz)', { styl: TextInputStyle.Paragraph, max: 1000, min: 10, wartosc: o.doswiadczenie }),
    );
  } else if (krok === 2) {
    (st.pytania || []).slice(0, 5).forEach((q, i) => m.addLabelComponents(poleRa(`q${i}`, `Pytanie ${i + 1}/${Math.min(5, st.pytania.length)}`, 'Twoja odpowiedź', { styl: TextInputStyle.Paragraph, max: 1000, min: 10, opis: q, wartosc: o[`q${i}`] })));
  } else {
    m.addLabelComponents(
      new LabelBuilder()
        .setLabel('Potwierdzenie')
        .setStringSelectMenuComponent(
          new StringSelectMenuBuilder()
            .setCustomId('zgoda')
            .setMinValues(1)
            .setMaxValues(1)
            .addOptions({ label: 'Znam regulamin i podałem prawdę', value: 'tak', description: 'Kłamstwo w podaniu = odrzucenie bez dyskusji' }),
        ),
      poleRa('skad', 'Skąd wiesz o rekrutacji?', 'np. kanał ogłoszeń, znajomy', { wymagane: false, max: 100, wartosc: o.skad }),
      poleRa('dodatkowe', 'Coś jeszcze, co powinniśmy wiedzieć?', 'Opcjonalnie', { styl: TextInputStyle.Paragraph, wymagane: false, max: 1000, wartosc: o.dodatkowe }),
    );
  }
  return m;
}

function buildPostep(st, krok) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Podanie: ${st.nazwa}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.olowek}${S}**Krok \`${krok}/3\`** – ${KROKI[krok - 1]}\n` +
        `> ${KROKI.map((k, i) => `${i + 1 < krok ? '✅' : '⏳'} ${k}`).join(' • ')}\n` +
        `> ${OE.info}${S}Odpowiedzi zapisują się same – jak przerwiesz, wrócisz do nich z panelu.`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`nra_dalej:${st.id}:${krok}`).setStyle(ButtonStyle.Success).setEmoji(ce(OE.arrow)).setLabel(`Dalej: ${KROKI[krok - 1]}`),
      new ButtonBuilder().setCustomId('nra_anuluj').setStyle(ButtonStyle.Danger).setEmoji(ce(OE.x)).setLabel(`Anuluj`),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Rekrutacja do Administracji'));
  return { components: [c], flags: EPH };
}

// ╭──────────────── KARTA PODANIA (dla zarządu) ────────────────╮
const glosyOf = (p) => {
  const v = Object.entries(p.glosy || {});
  return { za: v.filter(([, x]) => x === 'za').map(([u]) => u), przeciw: v.filter(([, x]) => x === 'przeciw').map(([u]) => u), wstrz: v.filter(([, x]) => x === 'wstrz').map(([u]) => u) };
};
const skrot = (t, n) => {
  const s = clean(String(t || '')).replace(/\n+/g, ' ');
  return s.length > n ? `${s.slice(0, n - 1)}…` : s || '`brak`';
};
function buildKartaPodania(p) {
  const st = stAdm(p.stanowisko);
  const g = glosyOf(p);
  const o = p.odpowiedzi;
  const [statusTxt, statusEmo] = STATUSY[p.status] || [p.status, 'info'];
  const poprzednie = Object.values(RAD.podania).filter((x) => x.guildId === p.guildId && x.userId === p.userId && x.id !== p.id);
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Podanie #${p.id}`));
  c.addSeparatorComponents(sep());
  const info = text(
    `### ${ikAdm(st)}${S}${clean(o.imie || p.nazwa)} → ${st?.nazwa}\n` +
      `> **Osoba**${S}<@${p.userId}> • **Wiek**${S}\`${clean(o.wiek)}\`\n` +
      `> **Dostępność**${S}\`${clean(o.godziny)}\` • \`${clean(o.kiedy)}\`\n` +
      `> **Konto**${S}\`${odmDniAdm(p.metryki.kontoDni)}\` • **Na serwerze**${S}\`${odmDniAdm(p.metryki.serwerDni)}\` • **Wiadomości**${S}\`${p.metryki.wiad}\`\n` +
      `> **Ostrzeżenia**${S}\`${ostrzezeniaOf(p.guildId, p.userId).length}\` • **Wcześniejsze podania**${S}\`${poprzednie.length}\`${poprzednie.length ? ` (${poprzednie.map((x) => `\`#${x.id} ${x.status}\``).join(', ')})` : ''}`,
  );
  if (p.avatar) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(info).setThumbnailAccessory(new ThumbnailBuilder().setURL(p.avatar)));
  else c.addTextDisplayComponents(info);
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `### ${OE.czat}${S}Odpowiedzi\n` +
        `> **Doświadczenie**${S}${skrot(o.doswiadczenie, 300)}\n` +
        (st?.pytania || [])
          .slice(0, 5)
          .map((q, i) => `> **${skrot(q, 90)}**\n> ${skrot(o[`q${i}`], 250)}`)
          .join('\n') +
        (o.dodatkowe ? `\n> **Dodatkowo**${S}${skrot(o.dodatkowe, 200)}` : ''),
    ),
  );
  c.addSeparatorComponents(sep());
  const prog = RA().glosyDoPrzyjecia;
  c.addTextDisplayComponents(
    text(
      `### ${OE.like}${S}Głosowanie zarządu\n` +
        `> **Za**${S}\`${g.za.length}\` • **Przeciw**${S}\`${g.przeciw.length}\` • **Wstrzymuję się**${S}\`${g.wstrz.length}\`${prog ? ` • próg \`${prog}\` ${g.za.length >= prog ? '✅' : '⏳'}` : ''}\n` +
        (g.za.length || g.przeciw.length ? `> ${[...g.za.map((u) => `👍 <@${u}>`), ...g.przeciw.map((u) => `👎 <@${u}>`)].join(' ')}\n` : '') +
        `> **Status**${S}\`${statusTxt}\`${p.kanalRozmowy ? ` • rozmowa: <#${p.kanalRozmowy}>` : ''}${p.decyzja ? ` • decyzja: <@${p.decyzja.by}> <t:${p.decyzja.at}:R>` : ''}` +
        (p.powod ? `\n> **Powód**${S}${skrot(p.powod, 200)}` : '') +
        (p.notatki?.length ? `\n> **Notatki (\`${p.notatki.length}\`)**${S}${skrot(p.notatki.at(-1).tekst, 150)} — <@${p.notatki.at(-1).by}>` : ''),
    ),
  );
  c.addSeparatorComponents(sep());
  const aktywne = AKTYWNE.includes(p.status);
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`nra_za:${p.id}`).setStyle(ButtonStyle.Success).setEmoji(ce(OE.like)).setLabel(`Za`).setDisabled(!aktywne),
      new ButtonBuilder().setCustomId(`nra_przeciw:${p.id}`).setStyle(ButtonStyle.Danger).setEmoji(ce(OE.x)).setLabel(`Przeciw`).setDisabled(!aktywne),
      new ButtonBuilder().setCustomId(`nra_wstrz:${p.id}`).setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.zegar)).setLabel(`Wstrzymuję się`).setDisabled(!aktywne),
    ),
  );
  const decyzje = [
    p.status === 'nowe' && { label: 'Zaproś na rozmowę', value: 'rozmowa', emoji: ce(OE.czat) },
    aktywne && { label: 'Przyjmij', value: 'przyjmij', emoji: ce(OE.check) },
    aktywne && { label: 'Odrzuć', value: 'odrzuc', emoji: ce(OE.zakaz) },
    { label: 'Dodaj notatkę', value: 'notatka', emoji: ce(OE.olowek) },
    { label: 'Pełne odpowiedzi', value: 'pelne', emoji: ce(OE.zwoj) },
  ].filter(Boolean);
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId(`nra_decyzja:${p.id}`).setPlaceholder(aktywne ? 'Decyzja i więcej' : 'Więcej').addOptions(decyzje)),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot(`Podanie #${p.id} • ${statusTxt}`));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}
const ikonaStatusu = (p) => OE[(STATUSY[p.status] || [])[1]] || OE.info;

// pełne odpowiedzi (strona 1: o Tobie, strona 2: pytania)
function buildPelnePodanie(p, strona) {
  const st = stAdm(p.stanowisko);
  const o = p.odpowiedzi;
  const pelne = (t, n = 700) => skrot(t, n);
  const tresc =
    strona === 1
      ? `### ${OE.osoba}${S}O Tobie\n> **Imię**${S}${pelne(o.imie)} • **Wiek**${S}\`${clean(o.wiek)}\`\n> **Ile czasu**${S}${pelne(o.godziny)}\n> **Kiedy aktywny**${S}${pelne(o.kiedy)}\n> **Doświadczenie**${S}${pelne(o.doswiadczenie, 1000)}\n> **Skąd wie**${S}${pelne(o.skad)}\n> **Dodatkowo**${S}${pelne(o.dodatkowe, 1000)}`
      : `### ${OE.czat}${S}Pytania na stanowisko\n${(st?.pytania || [])
          .slice(0, 5)
          .map((q, i) => `> **${clean(q)}**\n> ${pelne(o[`q${i}`])}`)
          .join('\n')}`;
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Podanie #${p.id}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(tresc));
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`nra_pelne:${p.id}:1`).setStyle(ButtonStyle.Secondary).setLabel('O Tobie').setDisabled(strona === 1),
      new ButtonBuilder().setCustomId(`nra_pelne:${p.id}:2`).setStyle(ButtonStyle.Secondary).setLabel('Pytania').setDisabled(strona === 2),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot(`Podanie #${p.id}`));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

// ╭──────────────── PANEL ZARZĄDU (kanał podań) ────────────────╮
function buildPanelPodanAdm(guildId) {
  const podania = Object.values(RAD.podania).filter((p) => p.guildId === guildId);
  const od30 = now() - 30 * 86400;
  const probne = Object.entries(RAD.sklad).filter(([k, v]) => k.startsWith(`${guildId}:`) && v.probnyDo);
  const ile = (st) => podania.filter((p) => p.status === st).length;
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Podania do Administracji`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${OE.tarcza}${S}**Tu ogarniasz administrację** – podania, rozmowy, powołania i awanse.`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> **Czeka**${S}nowe \`${ile('nowe')}\` • rozmowy \`${ile('rozmowa')}\` • okres próbny \`${probne.length}\`\n` +
        `> **30 dni**${S}przyjęci \`${podania.filter((p) => p.status === 'przyjete' && p.decyzja?.at >= od30).length}\` • odrzuceni \`${podania.filter((p) => p.status === 'odrzucone' && p.decyzja?.at >= od30).length}\` • powołania \`${RAD.historia.filter((h) => h.guildId === guildId && h.typ === 'powolanie' && h.at >= od30).length}\`\n` +
        `> **Skład**${S}${RA()
          .stanowiska.map((s) => `${s.nazwa} \`${skladNa(guildId, s.id).length}/${s.miejsca || '∞'}\``)
          .join(' • ')}`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('nra_akcja')
        .setPlaceholder('Co chcesz zrobić?')
        .addOptions(
          { label: 'Powołaj do administracji', value: 'powolaj', emoji: ce(OE.korona) },
          { label: 'Awans', value: 'awans', emoji: ce(OE.rakieta) },
          { label: 'Degradacja', value: 'degradacja', emoji: ce(OE.ostrzezenie) },
          { label: 'Zdejmij z administracji', value: 'zdejmij', emoji: ce(OE.zakaz) },
          { label: 'Skład administracji', value: 'sklad', emoji: ce(OE.members) },
          { label: 'Historia zmian', value: 'historia', emoji: ce(OE.zwoj) },
        ),
    ),
  );
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('nra_przelacz')
        .setPlaceholder(`🔓${S}Otwórz / zamknij rekrutację`)
        .addOptions(RA().stanowiska.filter((s) => !s.tylkoPowolanie).map((s) => ({ label: `${s.nazwa}`, value: s.id, description: otwarteAdm(s) ? 'Otwarta – kliknij, żeby zamknąć' : 'Zamknięta – kliknij, żeby otworzyć', emoji: ce(otwarteAdm(s) ? OE.klodka_otwarta : OE.klodka) }))),
    ),
  );
  const files = addBanner(c, 'podaniaadm');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Podania do Administracji'));
  return { components: [c], files, flags: V2, allowedMentions: { parse: [] } };
}

function buildSkladAdm(guildId) {
  return {
    ...msPanel(
      `${LOGO}${S}${SHOP}™ × Skład Administracji`,
      [
        [...RA().stanowiska]
          .reverse()
          .map((s) => {
            const lista = skladNa(guildId, s.id);
            return (
              `### ${ikAdm(s)}${S}${s.nazwa} (\`${lista.length}/${s.miejsca || '∞'}\`)\n` +
              (lista.length
                ? lista.map(([k, v]) => `> • <@${k.split(':')[1]}> — od <t:${v.od}:D>${v.probnyDo ? ` • \`okres próbny\` do <t:${v.probnyDo}:R>` : ''}`).join('\n')
                : '> `nikogo`')
            );
          })
          .join('\n'),
        `-# ${OE.info}${S}Obecną administrację dopiszesz przez **Powołaj** → tryb „Wpis do składu”.`,
      ],
      'Skład Administracji',
    ),
    flags: EPH,
  };
}

const OPIS_HISTORII = { przyjecie: 'przyjęty', powolanie: 'powołany', wpis: 'wpisany do składu', awans: 'awans', degradacja: 'degradacja', zdjecie: 'zdjęty z ADM', zatwierdzenie: 'zaliczył okres próbny', przedluzenie: 'okres próbny przedłużony' };
function buildHistoriaAdm(guildId) {
  const h = RAD.historia.filter((x) => x.guildId === guildId).slice(-15).reverse();
  return {
    ...msPanel(
      `${LOGO}${S}${SHOP}™ × Historia Zmian`,
      [
        h.length
          ? h
              .map(
                (x) =>
                  `> • <t:${x.at}:R> <@${x.userId}> — **${OPIS_HISTORII[x.typ] || x.typ}**${x.z || x.na ? ` \`${stAdm(x.z)?.nazwa || '—'} → ${stAdm(x.na)?.nazwa || '—'}\`` : ''} • przez <@${x.by}>${x.powod ? ` – ${skrot(x.powod, 80)}` : ''}`,
              )
              .join('\n')
          : `> ${OE.info}${S}Jeszcze **żadnych zmian** w składzie.`,
      ],
      'Historia Zmian',
    ),
    flags: EPH,
  };
}

// ╭──────────────── ZMIANY W SKŁADZIE ────────────────╮
function wpiszHistorie(guildId, userId, typ, { z = null, na = null, by, powod = '' } = {}) {
  RAD.historia.push({ guildId, userId, typ, z, na, by, powod: String(powod || '').slice(0, 300), at: now() });
  if (RAD.historia.length > 500) RAD.historia.splice(0, RAD.historia.length - 500);
}
// nadaje stanowisko: rola (stare role ADM zdejmuje), skład, kadra, historia
async function nadajStanowisko(guild, userId, stId, { probny = false, by, typ, powod = '' } = {}) {
  const st = stAdm(stId);
  const member = await guild.members.fetch(userId).catch(() => null);
  const z = aktualneStanowisko(guild.id, userId, member);
  if (member) {
    for (const s of RA().stanowiska) if (s.id !== stId && isId(s.rolaId) && member.roles.cache.has(s.rolaId)) await member.roles.remove(s.rolaId).catch(() => {});
    if (isId(st.rolaId)) await member.roles.add(st.rolaId).catch((e) => console.error('Rola ADM:', e.message));
  }
  const k = kluczGU(guild.id, userId);
  // twórca (np. Bot Developer) zostaje twórcą: w kadrze „Bot Developer • Pomocnik”, po zdjęciu z ADM wraca do „Bot Developer”
  const przed = kadra.members[k];
  const rolaBazowa = RAD.sklad[k]?.rolaBazowa ?? (przed?.role && !jestRolaAdm(przed.role) ? przed.role : null);
  RAD.sklad[k] = { stanowisko: stId, od: now(), probnyDo: probny ? now() + RA().okresProbnyDni * 86400 : null, przez: by, startWiad: RAD.aktywnosc[k] || 0, rolaBazowa };
  kadra.members[k] = { ...(przed || {}), guildId: guild.id, userId, name: member?.displayName || member?.user?.username || przed?.name || userId, role: rolaBazowa ? `${rolaBazowa} • ${st.nazwa}` : st.nazwa, since: przed?.since || now(), status: 'Aktywny' };
  saveKadra();
  wpiszHistorie(guild.id, userId, typ, { z, na: stId, by, powod });
  saveSys();
  await refreshKadraPanels(guild).catch(() => {});
  return { z, st };
}
async function zdejmijZAdm(guild, userId, { by, powod = '' } = {}) {
  const member = await guild.members.fetch(userId).catch(() => null);
  const z = aktualneStanowisko(guild.id, userId, member);
  if (member) for (const s of RA().stanowiska) if (isId(s.rolaId) && member.roles.cache.has(s.rolaId)) await member.roles.remove(s.rolaId).catch(() => {});
  const k = kluczGU(guild.id, userId);
  const rolaBazowa = RAD.sklad[k]?.rolaBazowa;
  delete RAD.sklad[k];
  if (kadra.members[k] && rolaBazowa) kadra.members[k].role = rolaBazowa; // twórca zostaje w kadrze
  else if (jestRolaAdm(kadra.members[k]?.role)) delete kadra.members[k];
  saveKadra();
  wpiszHistorie(guild.id, userId, 'zdjecie', { z, na: null, by, powod });
  saveSys();
  await refreshKadraPanels(guild).catch(() => {});
  return z;
}

// publiczne ogłoszenie na kanale rekrutacji (panel wraca pod nie)
const TEKSTY_OGLOSZEN = {
  przyjecie: (u, st) => `**Witamy w administracji!** 🎉 <@${u}> dołącza jako **${st.nazwa}** – okres próbny \`${odmDniAdm(RA().okresProbnyDni)}\`. Trzymamy kciuki!`,
  powolanie: (u, st) => `**Nowe powołanie!** 👑 <@${u}> zostaje **${st.nazwa}** z powołania zarządu. Gratulacje!`,
  awans: (u, st, z) => `**Awans!** 🚀 <@${u}>: **${stAdm(z)?.nazwa || '—'} → ${st.nazwa}**. Zasłużone!`,
  zatwierdzenie: (u, st) => `**Okres próbny zaliczony!** ✅ <@${u}> zostaje z nami na stałe jako **${st.nazwa}**.`,
};
async function ogloszZmianeAdm(guild, typ, userId, stId, z = null) {
  const ch = await guild.channels.fetch(kanalId('rekrutacjaadm') || '0').catch(() => null);
  if (!ch || !TEKSTY_OGLOSZEN[typ]) return;
  await ch.send({ ...msPanel(`${LOGO}${S}${SHOP}™ × Administracja`, [`> ${OE.korona}${S}${TEKSTY_OGLOSZEN[typ](userId, stAdm(stId), z)}`], 'Administracja'), allowedMentions: { users: [userId] } }).catch(() => {});
  const stary = sys.panels.rekrutacjaadm;
  if (stary?.channelId === ch.id) await ch.messages.delete(stary.messageId).catch(() => {});
  const msg = await ch.send(buildPanelRekrutacjiAdm(guild.id)).catch(() => null);
  if (msg) {
    sys.panels.rekrutacjaadm = { channelId: ch.id, messageId: msg.id };
    saveSys();
  }
}
// info dla zarządu na kanale podań
async function infoDlaZarzadu(guild, tytul, linie, przyciski = null) {
  const ch = await guild.channels.fetch(kanalId('podaniaadm') || '0').catch(() => null);
  if (!ch) return null;
  const p = msPanel(`${LOGO}${S}${SHOP}™ × ${tytul}`, [linie], tytul);
  if (przyciski) p.components[0].spliceComponents(-2, 0, new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small), przyciski);
  return ch.send(p).catch(() => null);
}
const pvAdm = async (userId, tytul, linie, extra = {}) => {
  const u = await client.users.fetch(userId).catch(() => null);
  return u ? u.send({ ...msPanel(`${LOGO}${S}${SHOP}™ × ${tytul}`, [linie], tytul), ...extra }).catch(() => null) : null;
};

// karta podania: odśwież wiadomość na kanale podań
async function odswiezPodanie(p) {
  const ch = await client.channels.fetch(p.msg?.channelId || '0').catch(() => null);
  await ch?.messages.edit(p.msg.messageId, forEdit(buildKartaPodania(p))).catch(() => {});
}

// ── powołanie: PV z „Przyjmuję / Odmawiam” ──
function kartaPowolania(pw) {
  const st = stAdm(pw.stanowisko);
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Powołanie`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.korona}${S}**Zostałeś powołany do administracji!** <@${pw.by}> chce, żebyś został **${st?.nazwa}**.\n` +
        (pw.powod ? `> **Dlaczego Ty**${S}${skrot(pw.powod, 300)}\n` : '') +
        `> **Stanowisko**${S}\`${st?.nazwa}\`${pw.probny ? ` • okres próbny \`${odmDniAdm(RA().okresProbnyDni)}\`` : ''}\n` +
        `> **Ważne do**${S}<t:${pw.wygasa}:R>`,
    ),
  );
  c.addSeparatorComponents(sep());
  if (pw.status === 'czeka') {
    c.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`nra_pok:${pw.id}`).setStyle(ButtonStyle.Success).setEmoji(ce(OE.check)).setLabel(`Przyjmuję`),
        new ButtonBuilder().setCustomId(`nra_pnie:${pw.id}`).setStyle(ButtonStyle.Danger).setEmoji(ce(OE.x)).setLabel(`Odmawiam`),
      ),
    );
  } else {
    c.addTextDisplayComponents(
      text(pw.status === 'przyjete' ? `> ${OE.check}${S}**Przyjąłeś powołanie** – witamy w administracji! 🎉` : pw.status === 'odmowa' ? `> ${OE.x}${S}**Odmówiłeś** powołania.` : `> ${OE.zegar}${S}Powołanie **wygasło**.`),
    );
  }
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Powołanie'));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

// ╭──────────────── CO 30 S: koniec okresu próbnego, wygasłe powołania, licznik wiadomości ────────────────╮
function buildKoniecProby(k, v) {
  const [guildId, userId] = k.split(':');
  const st = stAdm(v.stanowisko);
  const tickety = Object.values(sys.tickets).filter((t) => t.guildId === guildId && t.claimedBy === userId && (t.claimedAt || t.createdAt) >= v.od).length;
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Koniec Okresu Próbnego`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.zegar}${S}<@${userId}> kończy okres próbny jako **${st?.nazwa}**. Zostaje?\n` +
        `> **Od**${S}<t:${v.od}:D> • **Wiadomości w tym czasie**${S}\`${(RAD.aktywnosc[k] || 0) - (v.startWiad || 0)}\`\n` +
        `> **Obsłużone tickety**${S}\`${tickety}\` • **Ocena obsługi**${S}${ocenaObslugi(guildId, userId)} • **Ostrzeżenia**${S}\`${ostrzezeniaOf(guildId, userId).length}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`nra_zatw:${userId}`).setStyle(ButtonStyle.Success).setEmoji(ce(OE.check)).setLabel(`Zatwierdź`),
      new ButtonBuilder().setCustomId(`nra_przedl:${userId}`).setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.zegar)).setLabel(`Przedłuż o ${odmDniAdm(RA().okresProbnyDni)}`),
      new ButtonBuilder().setCustomId(`nra_zdejmijp:${userId}`).setStyle(ButtonStyle.Danger).setEmoji(ce(OE.zakaz)).setLabel(`Zdejmij`),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Okres Próbny'));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

async function sprawdzRekrutacjeAdm() {
  if (aktywnoscBrudna) {
    aktywnoscBrudna = false;
    saveSys();
  }
  for (const [k, v] of Object.entries(RAD.sklad)) {
    if (!v.probnyDo || now() < v.probnyDo || v.przypomniano) continue;
    v.przypomniano = now();
    saveSys();
    const ch = await client.channels.fetch(kanalId('podaniaadm') || '0').catch(() => null);
    await ch?.send(buildKoniecProby(k, v)).catch(() => {});
  }
  for (const pw of Object.values(RAD.powolania)) {
    if (pw.status !== 'czeka' || now() < pw.wygasa) continue;
    pw.status = 'wygasle';
    saveSys();
    const ch = await client.channels.fetch(pw.dm?.channelId || '0').catch(() => null);
    await ch?.messages.edit(pw.dm.messageId, forEdit(kartaPowolania(pw))).catch(() => {});
    const guild = client.guilds.cache.get(pw.guildId);
    if (guild) await infoDlaZarzadu(guild, 'Powołanie Wygasło', [`> ${OE.zegar}${S}<@${pw.userId}> nie odpowiedział na powołanie na **${stAdm(pw.stanowisko)?.nazwa}** – wygasło.`]);
  }
}

Object.assign(global, {
  RA,
  RAD,
  stAdm,
  idxAdm,
  otwarteAdm,
  AKTYWNE,
  jestRekruterem,
  skladNa,
  aktualneStanowisko,
  sprawdzWymagania,
  buildPanelRekrutacjiAdm,
  buildKartaStanowiska,
  modalKroku,
  buildPostep,
  buildKartaPodania,
  ikonaStatusu,
  buildPelnePodanie,
  buildPanelPodanAdm,
  buildSkladAdm,
  buildHistoriaAdm,
  wpiszHistorie,
  nadajStanowisko,
  zdejmijZAdm,
  ogloszZmianeAdm,
  infoDlaZarzadu,
  pvAdm,
  odswiezPodanie,
  kartaPowolania,
  buildKoniecProby,
  sprawdzRekrutacjeAdm,
  odmDniAdm,
  STATUSY,
});
