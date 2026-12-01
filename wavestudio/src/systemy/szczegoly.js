// 🌊 WaveStudio ︲ Po otwarciu ticketa: ping działu (np. Bot Developer) + mały panel „Wypisz funkcje”
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)
//
// klient zaznacza, czego potrzebuje (albo dopisuje własnymi słowami) → panel zmienia się w miejscu,
// a wybór od razu widać w podsumowaniu ticketa i na karcie w giełdzie zleceń (bez dodatkowych wiadomości)

const SZ = () => TK().szczegoly || {};
const szczegolyDla = (t) => (t.cat === 'zakup' && t.service ? SZ()[t.service] : null);

// opcje do wyboru: dla bota funkcje z kalkulatora (z cenami), dla reszty lista z configu
function opcjeSzczegolow(cfg) {
  if (cfg.zKalkulatora) return WY().funkcje.slice(0, 25).map((f) => ({ id: f.id, nazwa: f.nazwa, cena: f.cena }));
  return (cfg.opcje || []).slice(0, 25).map((n) => ({ id: n.slice(0, 100), nazwa: n }));
}
const wybraneNazwy = (t, cfg) => {
  const opcje = opcjeSzczegolow(cfg);
  return (t.szczegoly?.wybrane || []).map((id) => opcje.find((o) => o.id === id)?.nazwa).filter(Boolean);
};

// przy wycenie z kalkulatora / AI zaznacz od razu to, co klient już wybrał
function startoweSzczegoly(t, cfg) {
  if (!cfg.zKalkulatora || !t.wycena?.funkcje?.length) return [];
  return opcjeSzczegolow(cfg)
    .filter((o) => t.wycena.funkcje.includes(o.nazwa))
    .map((o) => o.id);
}

// szacunkowa cena na żywo (tylko bot): bez paczki = jak kalkulator, z paczką = ile kosztują dodatki
function wycenaSzczegolow(t, cfg) {
  if (!cfg.zKalkulatora || !t.szczegoly?.wybrane?.length) return null;
  if (t.paczka) {
    const suma = opcjeSzczegolow(cfg)
      .filter((o) => t.szczegoly.wybrane.includes(o.id))
      .reduce((s, o) => s + (o.cena || 0), 0);
    return `**Dodatki do paczki:** ok. \`+${suma} PLN\``;
  }
  const x = liczWycene({ baza: WY().bazy[0]?.id, funkcje: t.szczegoly.wybrane, hosting: WY().hosting[0]?.id });
  return `**Szacunkowo:** \`${x.od}–${x.do} PLN\` • ok. \`${x.dni} ${x.dni === 1 ? 'dzień' : 'dni'}\``;
}

function buildPanelSzczegolow(t) {
  const cfg = szczegolyDla(t);
  const sz = t.szczegoly || {};
  const nazwy = wybraneNazwy(t, cfg);
  const wycena = wycenaSzczegolow(t, cfg);
  const c = newContainer();
  if (!nazwy.length && !sz.opis) {
    c.addTextDisplayComponents(
      text(
        `### ${OE.puzzle}${S}${cfg.tytul}\n` +
          `> **Zapomniałeś o czymś?** Zaznacz ${cfg.zKalkulatora ? 'funkcje' : 'co trzeba'} z listy __poniżej__ albo dopisz własnymi słowami – zespół od razu to zobaczy.` +
          (t.paczka ? `\n> ${OE.paczka}${S}Masz paczkę **${t.paczka.nazwa}** – zaznacz tylko to, co chcesz __dorzucić__.` : ''),
      ),
    );
  } else {
    c.addTextDisplayComponents(
      text(
        `### ${OE.puzzle}${S}${cfg.etykieta || 'Szczegóły'} (\`${nazwy.length}\`)\n` +
          (nazwy.length ? `> ${nazwy.map((n) => `\`${n}\``).join(' ')}\n` : '') +
          (sz.opis ? `> ${OE.olowek}${S}**Własnymi słowami:** ${clean(sz.opis).replace(/\n+/g, ' ').slice(0, 600)}\n` : '') +
          (wycena ? `> ${OE.kasa}${S}${wycena}\n` : '') +
          `-# ${OE.check}${S}Zapisane <t:${sz.at}:R> przez <@${sz.by}> • zmienisz w każdej chwili`,
      ),
    );
  }
  const opcje = opcjeSzczegolow(cfg);
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('nsz_wybor')
        .setPlaceholder(`🧩${S}${cfg.zKalkulatora ? 'Zaznacz funkcje bota' : 'Zaznacz, co trzeba zrobić'}`)
        .setMinValues(0)
        .setMaxValues(opcje.length)
        .setDisabled(Boolean(t.completed || t.closed))
        .addOptions(
          opcje.map((o) => ({
            label: `${S}${o.nazwa}`.slice(0, 100),
            value: o.id,
            ...(o.cena ? { description: `+${o.cena} PLN` } : {}),
            emoji: ce(OE.puzzle),
            default: (sz.wybrane || []).includes(o.id),
          })),
        ),
    ),
  );
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('nsz_dopisz')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji(ce(OE.olowek))
        .setLabel(`${S}${sz.opis ? 'Zmień opis' : 'Dopisz własnymi słowami'}`)
        .setDisabled(Boolean(t.completed || t.closed)),
    ),
  );
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

const modalSzczegolow = (t) => {
  const cfg = szczegolyDla(t);
  const pole = new TextInputBuilder()
    .setCustomId('opis')
    .setStyle(TextInputStyle.Paragraph)
    .setPlaceholder(cfg.zKalkulatora ? 'np. ruletka za punkty, auto-role za zakupy, ranking klientów' : 'Opisz, czego dokładnie potrzebujesz')
    .setRequired(false)
    .setMaxLength(1000);
  if (t.szczegoly?.opis) pole.setValue(t.szczegoly.opis);
  return new ModalBuilder()
    .setCustomId('nsz_dopiszm')
    .setTitle(cfg.tytul.slice(0, 45))
    .addLabelComponents(new LabelBuilder().setLabel(cfg.zKalkulatora ? 'Jakie funkcje ma mieć bot?' : 'Co jeszcze?').setTextInputComponent(pole));
};

// mały panel z pingiem działu (np. @Bot Developer) – zostaje na kanale, żeby było widać, kogo wołamy
function buildPingDzialu(t, rolaId) {
  const c = newContainer();
  c.addTextDisplayComponents(
    text(`> ${OE[serviceOf(t)?.emoji] || OE.dzwonek}${S}<@&${rolaId}> **nowe zlecenie:** \`${ticketLabel(t)}\` – kto pierwszy, ten bierze! Kliknij **Przejmij Ticketa** w podsumowaniu __wyżej__.`),
  );
  return { components: [c], flags: V2, allowedMentions: { roles: [rolaId] } };
}

// po otwarciu ticketa (z createTicket)
async function poOtwarciuTicketa(channel, t) {
  const dzial = deptRoleOf(t);
  if (dzial && TK().pingDzialu !== false) await channel.send(buildPingDzialu(t, dzial)).catch((e) => console.error('Ping działu:', e.message));
  const cfg = szczegolyDla(t);
  if (!cfg) return;
  const start = startoweSzczegoly(t, cfg);
  if (start.length) t.szczegoly = { wybrane: start, opis: '', at: now(), by: t.ownerId };
  const msg = await channel.send(buildPanelSzczegolow(t)).catch((e) => console.error('Panel funkcji:', e.message));
  if (msg) t.szczegolyMsg = msg.id;
  saveSys();
}

// linia do podsumowania ticketa i karty w giełdzie zleceń
// znak '' = bez emotki (giełda zleceń – panel smooth)
function liniaSzczegolow(t, znak = '-') {
  const cfg = szczegolyDla(t);
  if (!cfg || (!t.szczegoly?.wybrane?.length && !t.szczegoly?.opis)) return null;
  const nazwy = wybraneNazwy(t, cfg);
  return `> ${znak === '' ? `**${cfg.etykieta || 'Szczegóły'}**${S}` : `${znak} ${znak === '-' ? OE.arrow : strzalka()}${S}**${cfg.etykieta || 'Szczegóły'}:** `}${nazwy.length ? nazwy.map((n) => `\`${n}\``).join(' ') : ''}${t.szczegoly.opis ? `${nazwy.length ? ' • ' : ''}${clean(t.szczegoly.opis).replace(/\n+/g, ' ').slice(0, 200)}` : ''}`;
}

Object.assign(global, { szczegolyDla, opcjeSzczegolow, buildPanelSzczegolow, modalSzczegolow, buildPingDzialu, poOtwarciuTicketa, liniaSzczegolow });
