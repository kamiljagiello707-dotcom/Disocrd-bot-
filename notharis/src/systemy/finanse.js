// 🌙 Notharis Studio ︲ Finanse: prowizje, wpłaty, premie, rozliczenia (ile kto ma oddać studiu)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)
//
// każde zrealizowane zlecenie → twórca oddaje studiu prowizję (np. 20%) → owner/zarząd potwierdza wpłaty → saldo spada

sys.finanse ||= { prowizje: {}, wplaty: [], zgloszenia: {}, licznik: 0, przypomniano: 0 };
sys.zespolAdm ||= { ostrzezenia: {}, zawieszeni: {} };

const FIN = () => ({ prowizja: 20, celMiesieczny: 0, ...config.finanse });
const kluczGU = (g, u) => `${g}:${u}`;
const strzalka = () => E.e27 || OE.arrow; // » (jak w kadrze)
const zaokr = (x) => Math.round(Number(x || 0) * 100) / 100;
const pasekProc = (proc, n = 10) => {
  const k = Math.max(0, Math.min(n, Math.round((proc / 100) * n)));
  return '▰'.repeat(k) + '▱'.repeat(n - k);
};
const odmZlecen = (n) => odmianaZlecen(n);

// właściciel: ID z config.wlasciciel.ids, właściciel serwera albo rola „Właściciel”
function jestOwnerem(guildId, userId, member) {
  const w = config.wlasciciel || {};
  if ((w.ids || []).includes(userId)) return true;
  if (client.guilds.cache.get(guildId)?.ownerId === userId) return true;
  return Boolean(isId(w.rolaId) && member?.roles?.cache?.has(w.rolaId));
}
const ownerInt = (i) => jestOwnerem(i.guildId, i.user.id, i.member);
const zarzadInt = (i) => ownerInt(i) || isSeller(i.member); // owner + administracja (rozliczenia)
const zawieszony = (guildId, userId) => Boolean(sys.zespolAdm.zawieszeni[kluczGU(guildId, userId)]);
const ostrzezeniaOf = (guildId, userId) => sys.zespolAdm.ostrzezenia[kluczGU(guildId, userId)] || [];

// prowizja studia od twórcy (owner nie oddaje sam sobie)
function prowizjaOf(guildId, userId) {
  if (jestOwnerem(guildId, userId)) return 0;
  const p = sys.finanse.prowizje[kluczGU(guildId, userId)];
  return typeof p === 'number' ? p : FIN().prowizja;
}

// początek bieżącego miesiąca (czas polski) w sekundach
function poczatekMiesiaca() {
  const [r, m] = dzienWarszawa().split('-').map(Number);
  const utc = Date.UTC(r, m - 1, 1);
  return Math.floor((utc - warsawOffsetMs(utc)) / 1000);
}

// saldo twórcy: od = od kiedy liczyć zlecenia i wpłaty (0 = od początku)
function bilans(guildId, userId, od = 0) {
  const zak = db.purchases.filter((p) => p.guildId === guildId && p.sellerId === userId && p.createdAt >= od);
  const obrot = zak.reduce((s, p) => s + p.amount, 0);
  const naleznosc = zak.reduce((s, p) => s + p.amount * ((p.prowizja ?? prowizjaOf(guildId, userId)) / 100), 0);
  const wp = sys.finanse.wplaty.filter((w) => w.guildId === guildId && w.userId === userId && w.at >= od);
  const wplaty = wp.filter((w) => w.typ !== 'premia').reduce((s, w) => s + w.kwota, 0);
  const premie = wp.filter((w) => w.typ === 'premia').reduce((s, w) => s + w.kwota, 0);
  return {
    zlecenia: zak.length,
    obrot: zaokr(obrot),
    naleznosc: zaokr(naleznosc),
    wplaty: zaokr(wplaty),
    premie: zaokr(premie),
    doZaplaty: zaokr(Math.max(0, naleznosc - wplaty - premie)),
    zarobek: zaokr(obrot - naleznosc),
    prowizja: prowizjaOf(guildId, userId),
  };
}

// wszyscy, którzy mają coś wspólnego z kasą: kadra + każdy, kto zrealizował zlecenie
function pracownicy(guildId) {
  const ids = new Set(Object.values(kadra.members).filter((m) => m.guildId === guildId).map((m) => m.userId));
  for (const p of db.purchases) if (p.guildId === guildId && p.sellerId) ids.add(p.sellerId);
  return [...ids];
}

function podsumowanieStudia(guildId) {
  const od = poczatekMiesiaca();
  const ludzie = pracownicy(guildId).map((id) => ({ id, m: bilans(guildId, id, od), all: bilans(guildId, id) }));
  const zakMies = db.purchases.filter((p) => p.guildId === guildId && p.createdAt >= od);
  return {
    ludzie,
    obrotMies: zaokr(zakMies.reduce((s, p) => s + p.amount, 0)),
    zleceniaMies: zakMies.length,
    prowizjaMies: zaokr(ludzie.reduce((s, x) => s + x.m.naleznosc, 0)),
    doOdebrania: zaokr(ludzie.reduce((s, x) => s + x.all.doZaplaty, 0)),
    obrotAll: zaokr(db.purchases.filter((p) => p.guildId === guildId).reduce((s, p) => s + p.amount, 0)),
    prowizjaAll: zaokr(ludzie.reduce((s, x) => s + x.all.naleznosc, 0)),
    wplatyAll: zaokr(ludzie.reduce((s, x) => s + x.all.wplaty, 0)),
  };
}

function dodajWplate(guildId, userId, kwota, by, notatka = '', typ = 'wplata') {
  sys.finanse.licznik += 1;
  const w = { id: sys.finanse.licznik, guildId, userId, kwota: zaokr(kwota), typ, notatka: String(notatka || '').slice(0, 200), by, at: now() };
  sys.finanse.wplaty.push(w);
  saveSys();
  return w;
}
const kwotaZ = (raw) => {
  const n = Number(String(raw || '').replace(',', '.').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n > 0 && n < 1e6 ? zaokr(n) : null;
};

// ╭──────────────── PANEL ROZLICZEŃ ────────────────╮
function buildRozliczenia(guildId) {
  const s = podsumowanieStudia(guildId);
  const winni = s.ludzie.filter((x) => x.all.doZaplaty > 0 || x.m.zlecenia).sort((a, b) => b.all.doZaplaty - a.all.doZaplaty).slice(0, 20);
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Rozliczenia`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${OE.kasa}${S}**Kto ile oddaje studiu** – prowizja od każdego zrealizowanego zlecenia. Wpłaty potwierdzasz __tutaj__.`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      winni.length
        ? winni.map((x) => `> • ${OE.osoba}${S}<@${x.id}> — do zapłaty \`${pln(x.all.doZaplaty)}\` • prowizja \`${x.all.prowizja}%\` • ten miesiąc \`${odmZlecen(x.m.zlecenia)}\``).join('\n')
        : `> ${OE.check}${S}**Wszyscy rozliczeni** – nikt nic nie wisi studiu.`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> • ${strzalka()}${S}**Do odebrania łącznie:** \`${pln(s.doOdebrania)}\`\n` +
        `> • ${strzalka()}${S}**Ten miesiąc:** obrót \`${pln(s.obrotMies)}\` • prowizja studia \`${pln(s.prowizjaMies)}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('nfin_wplata').setStyle(ButtonStyle.Success).setEmoji(ce(OE.kasa)).setLabel(`${S}Dodaj wpłatę`),
      new ButtonBuilder().setCustomId('nfin_przyp').setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.zegar)).setLabel(`${S}Przypomnij o wpłatach`),
      new ButtonBuilder().setCustomId('nfin_hist').setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.lista)).setLabel(`${S}Historia wpłat`),
    ),
  );
  const files = addBanner(c, 'rozliczenia');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Rozliczenia'));
  return { components: [c], files, flags: V2, allowedMentions: { parse: [] } };
}

function buildHistoriaWplat(guildId) {
  const lista = sys.finanse.wplaty.filter((w) => w.guildId === guildId).slice(-15).reverse();
  return {
    ...msPanel(
      `${LOGO}${S}${SHOP}™ × Historia Wpłat`,
      [
        lista.length
          ? lista.map((w) => `> • \`+${pln(w.kwota)}\` ${w.typ === 'premia' ? '**premia** dla' : 'od'} <@${w.userId}> • <t:${w.at}:R> • przez <@${w.by}>${w.notatka ? ` – ${clean(w.notatka)}` : ''}`).join('\n')
          : `> ${OE.info}${S}Nie ma jeszcze **żadnych wpłat**.`,
      ],
      'Historia Wpłat',
    ),
    flags: EPH,
  };
}

// formularz wpłaty / premii (z panelu: wybór osoby; z karty pracownika: osoba już wybrana)
function modalWplaty(typ = 'wplata', userId = null) {
  const premia = typ === 'premia';
  const modal = new ModalBuilder().setCustomId(`nfin_m:${typ}:${userId || ''}`).setTitle(premia ? 'Premia dla twórcy' : 'Dodaj wpłatę');
  if (!userId) modal.addLabelComponents(new LabelBuilder().setLabel('Kto?').setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId('kto').setMaxValues(1)));
  modal.addLabelComponents(
    new LabelBuilder().setLabel('Kwota (PLN)').setTextInputComponent(new TextInputBuilder().setCustomId('kwota').setStyle(TextInputStyle.Short).setPlaceholder('np. 40').setMaxLength(10)),
    new LabelBuilder()
      .setLabel(premia ? 'Za co?' : 'Notatka (opcjonalnie)')
      .setTextInputComponent(new TextInputBuilder().setCustomId('notatka').setStyle(TextInputStyle.Short).setPlaceholder(premia ? 'np. Najlepszy miesiąc!' : 'np. BLIK 01.12').setRequired(premia).setMaxLength(150)),
  );
  return modal;
}

// twórca zgłasza wpłatę → karta na kanale rozliczeń z „Potwierdź / Odrzuć”
function modalZgloszenia() {
  return new ModalBuilder()
    .setCustomId('nfin_zglm')
    .setTitle('Zgłoś wpłatę')
    .addLabelComponents(
      new LabelBuilder().setLabel('Ile wpłaciłeś? (PLN)').setTextInputComponent(new TextInputBuilder().setCustomId('kwota').setStyle(TextInputStyle.Short).setPlaceholder('np. 40').setMaxLength(10)),
      new LabelBuilder().setLabel('Jak i kiedy?').setTextInputComponent(new TextInputBuilder().setCustomId('notatka').setStyle(TextInputStyle.Short).setPlaceholder('np. BLIK dziś o 18:00').setRequired(false).setMaxLength(150)),
    );
}
function buildZgloszenie(z) {
  const b = bilans(z.guildId, z.userId);
  const stan =
    z.status === 'ok' ? `> ${OE.check}${S}**Potwierdzone** przez <@${z.by}> <t:${z.kiedy}:R>` : z.status === 'nie' ? `> ${OE.x}${S}**Odrzucone** przez <@${z.by}> <t:${z.kiedy}:R>` : `> ${OE.zegar}${S}**Czeka** na potwierdzenie.`;
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Zgłoszenie Wpłaty`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> • ${strzalka()}${S}**Kto:** <@${z.userId}>\n` +
        `> • ${strzalka()}${S}**Kwota:** \`${pln(z.kwota)}\`${z.notatka ? ` – ${clean(z.notatka)}` : ''}\n` +
        `> • ${strzalka()}${S}**Saldo teraz:** \`${pln(b.doZaplaty)}\` do zapłaty`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(stan));
  if (!z.status) {
    c.addSeparatorComponents(sep());
    c.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`nfin_zok:${z.id}`).setStyle(ButtonStyle.Success).setEmoji(ce(OE.check)).setLabel(`${S}Potwierdź`),
        new ButtonBuilder().setCustomId(`nfin_zno:${z.id}`).setStyle(ButtonStyle.Danger).setEmoji(ce(OE.x)).setLabel(`${S}Odrzuć`),
      ),
    );
  }
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Zgłoszenie Wpłaty'));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

// PV do twórców z zaległością
async function przypomnijOWplatach(guild) {
  let ile = 0;
  for (const id of pracownicy(guild.id)) {
    const b = bilans(guild.id, id);
    if (b.doZaplaty <= 0) continue;
    const u = await client.users.fetch(id).catch(() => null);
    if (!u) continue;
    const ok = await u
      .send(
        msPanel(
          `${LOGO}${S}${SHOP}™ × Rozliczenie`,
          [
            [
              `> ${OE.kasa}${S}**Hejka!** Masz do oddania studiu \`${pln(b.doZaplaty)}\` (prowizja \`${b.prowizja}%\` od Twoich zleceń).`,
              `> ${OE.arrow}${S}Przelej kasę ownerowi i kliknij **Zgłoś wpłatę** w panelu twórców – potwierdzimy __na spokojnie__.`,
            ],
          ],
          'Rozliczenie',
        ),
      )
      .then(() => true)
      .catch(() => false);
    if (ok) ile += 1;
  }
  sys.finanse.przypomniano = now();
  saveSys();
  return ile;
}

Object.assign(global, {
  FIN,
  kluczGU,
  strzalka,
  zaokr,
  pasekProc,
  jestOwnerem,
  ownerInt,
  zarzadInt,
  zawieszony,
  ostrzezeniaOf,
  prowizjaOf,
  poczatekMiesiaca,
  bilans,
  pracownicy,
  podsumowanieStudia,
  dodajWplate,
  kwotaZ,
  buildRozliczenia,
  buildHistoriaWplat,
  modalWplaty,
  modalZgloszenia,
  buildZgloszenie,
  przypomnijOWplatach,
});
