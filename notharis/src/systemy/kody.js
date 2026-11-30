// 🌙 Notharis Studio ︲ Kody rabatowe + Etapy zlecenia
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// ── kody rabatowe (/kod dodaj | usun | lista) ──
// klient wpisuje kod w formularzu zakupu → przy wycenie bot sam odejmuje rabat
function sprawdzKod(raw) {
  const kod = String(raw || '').trim().toUpperCase();
  if (!kod) return null;
  const k = sys.kody[kod];
  if (!k) return { kod, ok: false, powod: 'nie ma takiego kodu' };
  if (k.wazneDo && Date.now() > k.wazneDo) return { kod, ok: false, powod: 'kod wygasł' };
  if (k.limit && k.uzyte >= k.limit) return { kod, ok: false, powod: 'limit użyć się skończył' };
  return { kod, ok: true, procent: k.procent };
}
function uzyjKod(kod) {
  if (sys.kody[kod]) sys.kody[kod].uzyte = (sys.kody[kod].uzyte || 0) + 1;
  saveSys();
}
const poRabacie = (kwota, procent) => Math.round(kwota * (100 - procent)) / 100;

function buildKodyLista() {
  const lista = Object.entries(sys.kody);
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Kody Rabatowe`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      lista.length
        ? lista
            .map(([kod, k]) => {
              const stan = k.wazneDo && Date.now() > k.wazneDo ? 'wygasł' : k.limit && k.uzyte >= k.limit ? 'wykorzystany' : 'aktywny';
              return `> • ${OE.prezent}${S}\`${kod}\` — **−${k.procent}%** • użyty \`${k.uzyte || 0}${k.limit ? `/${k.limit}` : ''}\`${k.wazneDo ? ` • do <t:${Math.floor(k.wazneDo / 1000)}:f>` : ''} • \`${stan}\``;
            })
            .join('\n')
        : `> ${OE.info}${S}Nie ma jeszcze **żadnych kodów** – dodaj pierwszy: \`/kod dodaj\``,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Kody Rabatowe'));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

// ── etapy zlecenia ──
const ETAPY = () => config.etapy || ['W kolejce', 'W realizacji', 'Poprawki', 'Gotowe do odbioru'];
const pasekEtapu = (i) => '▰'.repeat(i + 1) + '▱'.repeat(Math.max(0, ETAPY().length - i - 1));
const etapTekst = (t) => `\`${ETAPY()[t.etap || 0]}\` \`${pasekEtapu(t.etap || 0)}\``;

function buildEtapy(t) {
  const c = newContainer();
  c.addTextDisplayComponents(text(`${OE.statystyki}${S}Na jakim **etapie** jest zlecenie \`#${t.id}\`?`));
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('mst_etap')
        .setPlaceholder(`🧩${S}Wybierz etap`)
        .addOptions(ETAPY().map((e, i) => ({ label: `${S}${e}`, value: String(i), description: pasekEtapu(i), emoji: ce(i === ETAPY().length - 1 ? OE.check : OE.arrow), default: i === (t.etap || 0) }))),
    ),
  );
  return { components: [c], flags: V2 };
}

function buildEtapZmiana(t, kto) {
  return msPanel(
    `${LOGO}${S}${SHOP}™ × Etap Zlecenia`,
    [`> ${OE.statystyki}${S}<@${t.ownerId}>, Twoje zlecenie \`#${t.id}\` (**${ticketLabel(t)}**) jest teraz na etapie: ${etapTekst(t)}`, `> ${OE.osoba}${S}Zmienił: <@${kto}>`],
    'Etap Zlecenia',
  );
}

// panel klienta → „Moje zlecenia” (otwarte zakupy z etapem)
function buildMojeZlecenia(userId, guildId) {
  const moje = Object.values(sys.tickets).filter((t) => !t.closed && t.ownerId === userId && t.guildId === guildId && TK().categories[t.cat]?.service);
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}Moje zlecenia`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      moje.length
        ? moje
            .map(
              (t) =>
                `> • ${OE.paczka}${S}**${ticketLabel(t)}** \`#${t.id}\` – <#${t.channelId}>\n` +
                `>   ${OE.arrow}${S}**Etap:** ${t.completed ? `\`Zrealizowane\` \`${pasekEtapu(ETAPY().length - 1)}\`` : etapTekst(t)} • **Do zapłaty:** \`${t.price ? pln(t.price) : 'do ustalenia'}\``,
            )
            .join('\n')
        : `> ${OE.info}${S}Nie masz teraz **otwartych zleceń** – zamów coś w __cenniku__ albo __portfolio__!`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Moje zlecenia'));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

Object.assign(global, { sprawdzKod, uzyjKod, poRabacie, buildKodyLista, ETAPY, pasekEtapu, etapTekst, buildEtapy, buildEtapZmiana, buildMojeZlecenia });
