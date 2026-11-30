// 🌙 Notharis Studio ︲ Dzienne LC (raport o 00:00) + Statystyki studia (panel na żywo)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// ── daty po polsku (strefa Europe/Warsaw) ──
const dzienWarszawa = (ms = Date.now()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
const dzienKropki = (d) => d.split('-').reverse().join('.'); // 30.11.2026
const dzienSlownie = (d) => new Intl.DateTimeFormat('pl-PL', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${d}T12:00:00Z`)); // 12 listopada 2026
const lekko = (s) => s.replace(/e/g, 'ε').replace(/i/g, 'ι'); // „Lεgιt Chεck” jak w nagłówkach
const odmianaLc = (n) => `${n} ${lekko(n === 1 ? 'Legit Check' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'Legit Checki' : 'Legit Checków')}`;
const pln = (n) => `${(Number(n) || 0).toFixed(2)} PLN`;

// legit check z dzisiaj (wywoływane z wiadomosci.js)
function dodajLcDnia() {
  const d = dzienWarszawa();
  (sys.dzienne[d] ||= { lc: 0 }).lc += 1;
  saveSys();
}
const kaskaDnia = (guildId, d) => db.purchases.filter((p) => p.guildId === guildId && dzienWarszawa(p.createdAt * 1000) === d).reduce((s, p) => s + p.amount, 0);
function rekordy(guildId) {
  let lc = { n: 0, d: null };
  for (const [d, x] of Object.entries(sys.dzienne)) if (x.lc > lc.n) lc = { n: x.lc, d };
  const dni = {};
  for (const p of db.purchases.filter((x) => x.guildId === guildId)) {
    const d = dzienWarszawa(p.createdAt * 1000);
    dni[d] = (dni[d] || 0) + p.amount;
  }
  let kasa = { n: 0, d: null };
  for (const [d, n] of Object.entries(dni)) if (n > kasa.n) kasa = { n, d };
  return { lc, kasa };
}

function buildDzienne(guildId, d) {
  const lc = sys.dzienne[d]?.lc || 0;
  const kasa = kaskaDnia(guildId, d);
  const r = rekordy(guildId);
  const kiedy = (x) => (x.d ? ` *(z ${dzienSlownie(x.d)})*` : '');
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Dzienne LC`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> • ${OE.arrow}${S}**LCki** są z dnia: \`${dzienKropki(d)}\`\n` +
        `> • ${OE.arrow}${S}**__Zdobyliśmy__ tego dnia:** \`${odmianaLc(lc)}\`\n` +
        `> • ${OE.arrow}${S}**__Wydaliście__** u nas **tego dnia:** \`${pln(kasa)}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  const nowy = [lc > 0 && r.lc.d === d ? 'LC' : null, kasa > 0 && r.kasa.d === d ? 'kaski' : null].filter(Boolean);
  c.addTextDisplayComponents(
    text(
      `> • ${OE.arrow}${S}**__Aktualny__ rekord** LC to: \`${odmianaLc(r.lc.n)}\`${kiedy(r.lc)}\n` +
        `> • ${OE.arrow}${S}Oraz **rekord** wydanej **kaski** to: \`${pln(r.kasa.n)}\`${kiedy(r.kasa)}` +
        (nowy.length ? `\n> • ${OE.konfetti}${S}**NOWY REKORD** ${nowy.join(' i ')} – __właśnie dziś__! 🔥` : ''),
    ),
  );
  c.addTextDisplayComponents(text(`${OE.check}${S}**Dziękujemy** że jesteście **__z nami__**! To __dzięki wam__ \`${lekko(SHOP)}™\` osiąga **takie** __wyniki__!`));
  const files = addBanner(c, 'dzienne');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Dzienne LC'));
  return { components: [c], files, flags: V2, allowedMentions: { parse: [] } };
}

async function wyslijDzienne(guild, d) {
  const ch = await guild.channels.fetch(kanalId('dzienne') || '0').catch(() => null);
  if (!ch) return null;
  const msg = await ch.send(buildDzienne(guild.id, d)).catch((e) => console.error('Dzienne LC:', e.message));
  if (msg) ustawLicznik(ch, 'dzienne', sys.dzienne[d]?.lc || 0);
  return msg;
}

// co 30 s: zmiana dnia → raport za miniony dzień
async function sprawdzDzienne() {
  const dzis = dzienWarszawa();
  if (!sys.dzienneOstatni) {
    sys.dzienneOstatni = dzis;
    return saveSys();
  }
  if (sys.dzienneOstatni === dzis) return;
  const d = sys.dzienneOstatni;
  sys.dzienneOstatni = dzis;
  saveSys();
  for (const guild of client.guilds.cache.values()) await wyslijDzienne(guild, d);
  console.log(`📊 Dzienne LC za ${dzienKropki(d)} wysłane`);
}

// ── Statystyki studia (panel na żywo) ──
function buildStatystyki(guildId) {
  const zakupy = db.purchases.filter((p) => p.guildId === guildId);
  const obrot = zakupy.reduce((s, p) => s + p.amount, 0);
  const klienci = new Set(zakupy.map((p) => p.clientId)).size;
  const opinie = opdb.opinions.filter((o) => o.guildId === guildId);
  const srednia = opinie.length ? opinie.reduce((s, o) => s + (Number(o.rating) || 0), 0) / opinie.length : 0;
  const zespol = Object.values(kadra.members).filter((m) => m.guildId === guildId).length;
  const r = rekordy(guildId);
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Statystyki`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${OE.statystyki}${S}Zobacz, **ile już razem** zrobiliśmy – liczby __nie kłamią__! 💪`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> • ${OE.legit}${S}**Legit checki:** \`${sys.counters.legit || 0}\`\n` +
        `> • ${OE.check}${S}**Zrealizowane zlecenia:** \`${zakupy.length}\`\n` +
        `> • ${OE.koszyk}${S}**Obrót studia:** \`${pln(obrot)}\`\n` +
        `> • ${OE.members}${S}**Klienci:** \`${klienci}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> • ${OE.gwiazda}${S}**Opinie:** \`${opinie.length}\`${opinie.length ? ` • średnio \`${srednia.toFixed(2)}/5\` ${'⭐'.repeat(Math.round(srednia))}` : ''}\n` +
        `> • ${OE.pomysl}${S}**Prace w portfolio:** \`${pracePf(guildId).length}\`\n` +
        `> • ${OE.osoba}${S}**Zespół:** \`${zespol}\`\n` +
        `> • ${OE.zegar}${S}**W kolejce:** \`${odmianaZlecen(kolejka(guildId))}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> • ${OE.medal}${S}**Rekord LC:** \`${odmianaLc(r.lc.n)}\`${r.lc.d ? ` *(z ${dzienSlownie(r.lc.d)})*` : ''}\n` +
        `> • ${OE.medal}${S}**Rekord kaski:** \`${pln(r.kasa.n)}\`${r.kasa.d ? ` *(z ${dzienSlownie(r.kasa.d)})*` : ''}\n` +
        `-# ${OE.zegar}${S}Aktualizacja <t:${now()}:R> – panel odświeża się sam`,
    ),
  );
  const files = addBanner(c, 'statystyki');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Statystyki'));
  return { components: [c], files, flags: V2, allowedMentions: { parse: [] } };
}

let ostatnieStaty = '';
async function odswiezStatystyki(force = false) {
  const p = sys.panels.statystyki;
  if (!p) return;
  const ch = await client.channels.fetch(p.channelId).catch(() => null);
  if (!ch) return;
  // edycja tylko, gdy zmieniły się liczby (bez „aktualizacja … temu”)
  const klucz = JSON.stringify(buildStatystyki(ch.guild.id).components[0].toJSON()).replace(/<t:\d+:R>/g, '');
  if (!force && klucz === ostatnieStaty) return;
  ostatnieStaty = klucz;
  await ch.messages.edit(p.messageId, forEdit(buildStatystyki(ch.guild.id))).catch((e) => console.error('Statystyki:', e.message));
}

Object.assign(global, { dzienWarszawa, dzienKropki, dzienSlownie, lekko, odmianaLc, pln, dodajLcDnia, kaskaDnia, rekordy, buildDzienne, wyslijDzienne, sprawdzDzienne, buildStatystyki, odswiezStatystyki });
