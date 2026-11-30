// 🌙 Notharis Studio ︲ funkcje dla klientów:
// Powiadom sprzedawców • Ocena obsługi • Poziomy lojalności • Propozycje • FAQ
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

sys.oceny ||= []; // oceny obsługi: { ticketId, guildId, sellerId, userId, n, at }
sys.propozycje ||= { counter: 0, items: {} };
const gwiazdki = (n) => '⭐'.repeat(n) + '☆'.repeat(5 - n);
const kanalLink = (guildId, key) => (kanalId(key) ? `https://discord.com/channels/${guildId}/${kanalId(key)}` : null);

// ╭──────────────── POWIADOM SPRZEDAWCÓW ────────────────╮
// kto dostaje PV: osoba, która przejęła ticket, a jak nikt – sprzedawcy z ról ticketa (bez tych na „Offline”)
async function sprzedawcyTicketa(guild, t) {
  if (t.claimedBy) return [t.claimedBy];
  const role = ticketStaffRoles(t);
  if (!role.length) return [];
  const all = await guild.members.fetch().catch(() => null);
  const ids = all ? [...all.values()].filter((m) => !m.user?.bot && role.some((r) => m.roles.cache.has(r))).map((m) => m.id) : [];
  const dostepni = ids.filter((id) => kadra.members[`${guild.id}:${id}`]?.dostepnosc?.status !== 'offline');
  return (dostepni.length ? dostepni : ids).slice(0, 15);
}

function buildPowiadomDm(t, guild) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Klient Czeka`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.dzwonek}${S}**Klient czeka** na Twoją odpowiedź w __tickecie__!\n` +
        `> - ${OE.arrow}${S}**Klient:** <@${t.ownerId}> \`${clean(t.ownerTag)}\`\n` +
        `> - ${OE.arrow}${S}**Ticket:** \`${ticketLabel(t)}\` \`#${t.id}\`\n` +
        `> - ${OE.zegar}${S}**Czeka od:** <t:${t.createdAt}:R>`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(new ActionRowBuilder().addComponents(linkBtn(`https://discord.com/channels/${guild.id}/${t.channelId}`, 'Przejdź do ticketa', OE.klodka)));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Klient Czeka'));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

// ╭──────────────── OCENA OBSŁUGI (PV po zamknięciu) ────────────────╮
function buildOcenaDm(t) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Oceń Obsługę`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.gwiazda}${S}**Jak oceniasz** naszą __obsługę__ w tickecie \`#${t.id}\`?${t.claimedBy ? `\n> ${OE.osoba}${S}**Obsługiwał(a):** <@${t.claimedBy}>` : ''}\n` +
        `> ${OE.arrow}${S}Jedno **kliknięcie** – to bardzo nam __pomaga__!`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      [1, 2, 3, 4, 5].map((n) => new ButtonBuilder().setCustomId(`msoc_r:${t.id}:${n}`).setStyle(n >= 4 ? ButtonStyle.Success : ButtonStyle.Secondary).setEmoji('⭐').setLabel(String(n))),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Oceń Obsługę'));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}
function buildPoOcenie(t, n) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Oceń Obsługę`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${OE.check}${S}**Dzięki** za ocenę \`${gwiazdki(n)}\`!\n> ${OE.serce}${S}Masz chwilę? Zostaw też **opinię** – innym bardzo to __pomaga__.`));
  const op = kanalLink(t.guildId, 'opinie');
  if (op) {
    c.addSeparatorComponents(sep());
    c.addActionRowComponents(new ActionRowBuilder().addComponents(linkBtn(op, 'Wystaw opinię', OE.olowek)));
  }
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Oceń Obsługę'));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}
function ocenyOf(sellerId, guildId) {
  const mine = sys.oceny.filter((o) => o.sellerId === sellerId && o.guildId === guildId);
  return { count: mine.length, avg: mine.length ? mine.reduce((s, o) => s + o.n, 0) / mine.length : 0 };
}

// ╭──────────────── POZIOMY LOJALNOŚCI ────────────────╮
const POZIOMY = () => config.lojalnosc?.poziomy || [];
function poziomKlienta(userId, guildId) {
  const wydane = purchasesOf(userId, guildId).reduce((s, p) => s + p.amount, 0);
  const lista = POZIOMY();
  let idx = 0;
  lista.forEach((p, i) => {
    if (wydane >= p.od) idx = i;
  });
  const poziom = lista[idx] || { nazwa: 'Klient', od: 0, rabat: 0, emoji: '🌱' };
  const nastepny = lista[idx + 1] || null;
  const frac = nastepny ? Math.min(1, (wydane - poziom.od) / (nastepny.od - poziom.od)) : 1;
  return { idx, poziom, nastepny, wydane, brakuje: nastepny ? nastepny.od - wydane : 0, frac };
}
const pasek10 = (frac) => '▰'.repeat(Math.round(frac * 10)) + '▱'.repeat(10 - Math.round(frac * 10));

function buildPoziom(userId, guildId) {
  const p = poziomKlienta(userId, guildId);
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}Mój poziom`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.medal}${S}**Twój poziom:** \`${p.poziom.emoji} ${p.poziom.nazwa}\`${p.poziom.rabat ? ` • stały rabat **−${p.poziom.rabat}%**` : ''}\n` +
        `> ${OE.koszyk}${S}**Wydałeś u nas:** \`${pln(p.wydane)}\`\n` +
        (p.nastepny
          ? `> ${OE.statystyki}${S}**Do ${p.nastepny.nazwa}:** \`${pasek10(p.frac)}\` \`${Math.round(p.frac * 100)}%\` – brakuje \`${pln(p.brakuje)}\``
          : `> ${OE.konfetti}${S}Masz **najwyższy** poziom – jesteś __legendą__ studia!`),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(POZIOMY().map((x, i) => `> ${i === p.idx ? OE.arrow : '•'}${S}${x.emoji} **${x.nazwa}** — od \`${pln(x.od)}\`${x.rabat ? ` • \`−${x.rabat}%\`` : ''}`).join('\n')),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Lojalność'));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

// lepszy rabat dla ticketa: kod rabatowy albo stały rabat z poziomu
function najlepszyRabat(t) {
  const kod = t.rabat ? { procent: t.rabat, opis: `kod ${t.answers?.kod?.kod}` } : { procent: 0 };
  const p = poziomKlienta(t.ownerId, t.guildId).poziom;
  const lojal = config.lojalnosc?.rabatAutomatyczny !== false && p.rabat ? { procent: p.rabat, opis: `stały klient ${p.emoji} ${p.nazwa}` } : { procent: 0 };
  return kod.procent >= lojal.procent ? kod : lojal;
}

// awans – PV + rola (dodawane w każdym zakupie, patrz niżej)
async function awansLojalnosci(guildId, userId, p) {
  const guild = client.guilds.cache.get(guildId);
  if (isId(p.poziom.roleId) && guild) {
    const m = await guild.members.fetch(userId).catch(() => null);
    if (m) {
      for (const x of POZIOMY()) if (isId(x.roleId) && x.roleId !== p.poziom.roleId) await m.roles.remove(x.roleId).catch(() => {});
      await m.roles.add(p.poziom.roleId).catch(() => {});
    }
  }
  const user = await client.users.fetch(userId).catch(() => null);
  user
    ?.send(
      msPanel(
        `${LOGO}${S}${SHOP}™ × Level Up`,
        [`> ${OE.konfetti}${S}**Level up!** Wbiłeś poziom \`${p.poziom.emoji} ${p.poziom.nazwa}\` w **${SHOP}**!`, `> ${OE.prezent}${S}Od teraz masz stały rabat **−${p.poziom.rabat}%** – nalicza się sam przy wycenie.`],
        'Lojalność',
      ),
    )
    .catch(() => {});
}
// każdy zakup (ticket „Zrealizowano” i /zakup dodaj) sprawdza awans
const _dodajZakup = addPurchaseMs;
global.addPurchaseMs = function addPurchaseMsZLojalnoscia(args) {
  const przed = poziomKlienta(args.clientId, args.guildId).idx;
  const p = _dodajZakup(args);
  const po = poziomKlienta(args.clientId, args.guildId);
  if (po.idx > przed) awansLojalnosci(args.guildId, args.clientId, po).catch(() => {});
  return p;
};

// ╭──────────────── PROPOZYCJE ────────────────╮
function buildPropozycjePanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Propozycje`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.pomysl}${S}Masz **pomysł** na nową __usługę__ albo ulepszenie serwera?\n` +
        `> ${OE.like}${S}**Zgłoś** go – społeczność __zagłosuje__, a zespół **ogarnie** najlepsze!`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(stackBtn('mspr_new', 'Zgłoś propozycję', OE.pomysl));
  const files = addBanner(c, 'propozycje');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Propozycje'));
  return { components: [c], files, flags: V2 };
}
function buildPropozycjaModal() {
  const input = (id, style, placeholder, max) => new TextInputBuilder().setCustomId(id).setStyle(style).setPlaceholder(placeholder).setRequired(true).setMaxLength(max);
  return new ModalBuilder()
    .setCustomId('mspr_m')
    .setTitle('Nowa propozycja')
    .addLabelComponents(
      new LabelBuilder().setLabel('Tytuł').setTextInputComponent(input('tytul', TextInputStyle.Short, 'np. Dodajcie animowane banery', 80)),
      new LabelBuilder().setLabel('Opisz pomysł').setTextInputComponent(input('opis', TextInputStyle.Paragraph, 'Co i dlaczego? Im konkretniej, tym lepiej.', 800)),
    );
}
const STATUS_PROP = { oczekuje: ['Czeka na decyzję', 'zegar'], przyjeta: ['Przyjęta', 'check'], odrzucona: ['Odrzucona', 'x'] };
function buildPropozycja(p, avatar) {
  const za = Object.values(p.glosy).filter((g) => g === 1).length;
  const przeciw = Object.values(p.glosy).filter((g) => g === -1).length;
  const razem = za + przeciw;
  const [stLabel, stEmoji] = STATUS_PROP[p.status];
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Propozycja #${pad(p.n)}`));
  c.addSeparatorComponents(sep());
  const info = text(`### ${OE.pomysl}${S}${clean(p.tytul)}\n> ${clean(p.opis).replace(/\n+/g, '\n> ')}\n> \n> ${OE.osoba}${S}**Autor:** <@${p.userId}> • <t:${p.at}:R>`);
  if (avatar) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(info).setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)));
  else c.addTextDisplayComponents(info);
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.like}${S}**Za:** \`${za}\` • **Przeciw:** \`${przeciw}\`${razem ? ` • \`${pasek10(za / razem)}\` \`${Math.round((za / razem) * 100)}%\`` : ''}\n` +
        `> ${OE[stEmoji]}${S}**Status:** \`${stLabel}\`${p.decyzjaBy ? ` – <@${p.decyzjaBy}>` : ''}${p.powod ? ` • ${clean(p.powod)}` : ''}`,
    ),
  );
  c.addSeparatorComponents(sep());
  const koniec = p.status !== 'oczekuje';
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`mspr_v:${p.n}:1`).setStyle(ButtonStyle.Success).setEmoji('👍').setLabel(String(za)).setDisabled(koniec),
      new ButtonBuilder().setCustomId(`mspr_v:${p.n}:-1`).setStyle(ButtonStyle.Danger).setEmoji('👎').setLabel(String(przeciw)).setDisabled(koniec),
      new ButtonBuilder().setCustomId(`mspr_ok:${p.n}`).setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.check)).setLabel(`${S}Przyjmij`).setDisabled(koniec),
      new ButtonBuilder().setCustomId(`mspr_no:${p.n}`).setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.x)).setLabel(`${S}Odrzuć`).setDisabled(koniec),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Propozycje'));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}
function propozycjeNaDole(channel, delay = 2500) {
  panelNaDole(channel, {
    store: sys.sticky,
    save: () => {
      sys.panels.propozycje = { channelId: channel.id, messageId: sys.sticky[channel.id] };
      saveSys();
    },
    build: () => buildPropozycjePanel(),
    marker: 'mspr_new',
    delay,
  });
}

// ╭──────────────── FAQ ────────────────╮
const FAQ = () => config.faq || [];
const emotkaFaq = (x) => OE[x.emoji] || x.emoji || OE.pytajnik;
function buildFaqPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × FAQ`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${OE.pytajnik}${S}Masz **pytanie**? Sprawdź, czy nie ma odpowiedzi __poniżej__ – to **szybsze** niż ticket!`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(FAQ().map((x, i) => `> \`${i + 1}.\`${S}${x.pytanie}`).join('\n')));
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('msfaq')
        .setPlaceholder(`❓${S}Wybierz pytanie`)
        .addOptions(FAQ().slice(0, 25).map((x, i) => ({ label: `${S}${x.pytanie}`.slice(0, 100), value: String(i), emoji: ce(emotkaFaq(x)) }))),
    ),
  );
  const files = addBanner(c, 'faq');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('FAQ'));
  return { components: [c], files, flags: V2 };
}
function buildFaqOdpowiedz(i, guildId) {
  const x = FAQ()[i];
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}FAQ`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`### ${emotkaFaq(x)}${S}${x.pytanie}\n> ${String(x.odpowiedz).replace(/\n/g, '\n> ')}`));
  const tk = kanalLink(guildId, 'tickety');
  if (tk) {
    c.addSeparatorComponents(sep());
    c.addTextDisplayComponents(text(`-# ${OE.info}${S}Nie ma odpowiedzi na Twoje pytanie? Otwórz ticket __Pomoc__.`));
    c.addActionRowComponents(new ActionRowBuilder().addComponents(linkBtn(tk, 'Otwórz ticket', OE.ticket)));
  }
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('FAQ'));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

Object.assign(global, {
  gwiazdki,
  kanalLink,
  sprzedawcyTicketa,
  buildPowiadomDm,
  buildOcenaDm,
  buildPoOcenie,
  ocenyOf,
  POZIOMY,
  poziomKlienta,
  pasek10,
  buildPoziom,
  najlepszyRabat,
  awansLojalnosci,
  buildPropozycjePanel,
  buildPropozycjaModal,
  buildPropozycja,
  propozycjeNaDole,
  FAQ,
  buildFaqPanel,
  buildFaqOdpowiedz,
});
