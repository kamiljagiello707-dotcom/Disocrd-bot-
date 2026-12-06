// ❄️ WinterCode︲NASZA KADRA – skład z rang (Właściciel, Developer…), profil każdej osoby ze statystykami
// i karta Developera przy przejęciu ticketu. Panel sam się odświeża, gdy ktoś dostanie albo straci rangę.
const { ContainerBuilder, SectionBuilder, ThumbnailBuilder } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');

const T = () => config.texts.team;

// tylko własna emotka (<:wc_x:id>) – zwykłego emoji nie wstawiamy wcale
const ce = (k) => {
  const v = ui.e(k);
  return /^<a?:\w+:\d+>$/.test(v) ? v : null;
};
const linia = (k, tekst) => (ce(k) ? ui.quote(ce(k), tekst) : `> ${tekst}`);
const szara = (k, tekst) => (ce(k) ? `> -# ${ce(k)}${ui.sep()}${tekst}` : `> -# ${tekst}`);
// wiersz danych: własna emotka (dobrana po etykiecie) + JEDNA wartość
const wiersz = (etykieta, wartosc, k = ui.ikonaWiersza(etykieta)) => `> ${ce(k) ? `${ce(k)}${ui.sep()}` : ''}**${etykieta}:** ${wartosc}`;
const ph = (tekst) => `»${ui.sep()}${tekst}`;
const awatar = (m) => m?.displayAvatarURL?.({ extension: 'png', size: 256 }) || m?.user?.displayAvatarURL?.({ extension: 'png', size: 256 }) || null;
const nazwaRangi = (key) => config.setup.roles.find((r) => r.key === key)?.name || key;

// ───────────── statystyki Developera (zamówienia, opinie, oceny, tickety) ─────────────
function statystyki(userId) {
  const zam = (db.load('orders').list || []).filter((o) => o.by === userId);
  const opinie = (db.load('reviews').list || []).filter((o) => o.realizator === userId);
  const tk = db.load('tickets');
  const oceny = [
    ...opinie.filter((o) => o.oceny?.length).map((o) => o.oceny.reduce((s, n) => s + n, 0) / o.oceny.length),
    ...(tk.ratings || []).filter((r) => r.staff === userId).map((r) => r.n),
  ];
  return {
    zamowienia: zam.length,
    ostatnie: zam.at(-1)?.at || null,
    opinie: opinie.length,
    srednia: oceny.length ? oceny.reduce((s, n) => s + n, 0) / oceny.length : null,
    ocen: oceny.length,
    tickety: (tk.history || []).filter((t) => t.claimedBy === userId).length + Object.values(tk.open || {}).filter((t) => t.claimedBy === userId).length,
  };
}
const ocenaTxt = (s) => ui.code(s.srednia === null ? T().noRatings : `${s.srednia.toFixed(1).replace('.0', '')}/5`);
function wierszeStat(userId) {
  const s = statystyki(userId);
  return [
    wiersz('Zrealizowane Zamówienia', ui.code(s.zamowienia)),
    wiersz('Średnia Ocena', ocenaTxt(s)),
    wiersz('Oceny', ui.code(s.ocen)),
    wiersz('Opinie', ui.code(s.opinie)),
    wiersz('Obsłużone Tickety', ui.code(s.tickety)),
    s.ostatnie ? wiersz('Ostatnia Realizacja', ui.ts(s.ostatnie, 'R')) : null,
  ].filter(Boolean);
}

// karta przy przejęciu ticketu: „@ola przejął Twój ticket…” + statystyki, awatar po prawej
function buildPrzejecie(member, tekst) {
  const tresc = [linia('lock', tekst), ...wierszeStat(member.id)].join('\n');
  const c = new ContainerBuilder().setAccentColor(config.color);
  const av = awatar(member);
  if (av) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(ui.text(tresc)).setThumbnailAccessory(new ThumbnailBuilder().setURL(av)));
  else c.addTextDisplayComponents(ui.text(tresc));
  return { components: [c], flags: ui.V2, allowedMentions: { parse: [] } };
}

// ───────────── skład z rang ─────────────
let ostatniFetch = 0;
async function sklad(guild) {
  if (!guild) return [];
  if (Date.now() - ostatniFetch > 60000) {
    ostatniFetch = Date.now();
    await guild.members.fetch().catch(() => null); // pełna lista osób (Server Members Intent)
  }
  const uzyte = new Set();
  const grupy = [];
  for (const r of config.team.roles) {
    const rid = ids.roleId(r.key);
    if (!rid) continue;
    const osoby = [...guild.members.cache.values()].filter((m) => !m.user?.bot && m.roles?.cache?.has(rid) && !uzyte.has(m.id));
    osoby.forEach((m) => uzyte.add(m.id));
    if (osoby.length) grupy.push({ ...r, nazwa: nazwaRangi(r.key), osoby });
  }
  return grupy;
}
const rangaOsoby = (member) => config.team.roles.find((r) => ids.roleId(r.key) && member?.roles?.cache?.has(ids.roleId(r.key))) || null;

// ───────────── panel Nasza Kadra ─────────────
async function buildKadra(guild) {
  const grupy = await sklad(guild);
  const osoby = grupy.flatMap((g) => g.osoby);
  return ui.panel({
    title: T().title,
    blocks: [
      [
        linia('crown', ui.fill(T().p1, { marka: ui.marka(), liczba: ui.code(ui.odm(osoby.length, 'osoba', 'osoby', 'osób')) })),
        '',
        ...(grupy.length ? grupy.map((g) => `> ${ce(g.emoji) ? `${ce(g.emoji)}${ui.sep()}` : ''}**${g.nazwa}:** ${g.osoby.map((m) => `<@${m.id}>`).join(' ')}`) : [`> ${T().empty}`]),
        '',
        szara('arrow', T().cta),
      ].join('\n'),
    ],
    rows: [ui.select('kd:profil', ph(T().placeholder), osoby.slice(0, 25).map((m) => ({ label: m.displayName || m.user?.username, value: m.id })))],
    banner: 'kadra',
    footer: T().title,
  });
}
registry.register('team', (guild) => buildKadra(guild));

// profil osoby (prywatnie): kto to, jaka ranga, statystyki, awatar
function buildProfil(member) {
  const r = rangaOsoby(member);
  if (!r) return ui.notice(T().noMember, 'info');
  const tresc = [linia(r.emoji, ui.fill(T().profileP1, { user: `<@${member.id}>`, rola: `**${nazwaRangi(r.key)}**`, marka: ui.marka() })), ...wierszeStat(member.id)].join('\n');
  const av = awatar(member);
  return ui.panel({ title: T().profileTitle, blocks: [av ? { text: tresc, thumbnail: av } : tresc], footer: T().title, ephemeral: true });
}

// ───────────── obsługa kd:* ─────────────
async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (akcja === 'profil') {
    const id = interaction.values[0];
    await registry.reset(interaction, 'team'); // placeholder wraca – można kliknąć tę samą osobę jeszcze raz
    const m = interaction.guild.members.cache.get(id) || (await interaction.guild.members.fetch(id).catch(() => null));
    return interaction.reply(m ? buildProfil(m) : ui.notice(T().noMember, 'info'));
  }
  return null;
}

// ktoś dostał / stracił rangę ekipy albo wyszedł → panel odświeża się sam (z małym opóźnieniem, żeby nie spamować)
let timer = null;
function onMemberUpdate(stary, nowy) {
  const rangi = config.team.roles.map((r) => ids.roleId(r.key)).filter(Boolean);
  const zmiana = !nowy || rangi.some((r) => Boolean(stary?.roles?.cache?.has(r)) !== Boolean(nowy?.roles?.cache?.has(r)));
  if (!zmiana || !db.load('panels').team) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    ostatniFetch = 0;
    registry.refresh(nowy?.client || stary?.client || (nowy || stary)?.guild?.client, 'team').catch(() => {});
  }, (config.team.refreshDelay ?? 5) * 1000);
  timer.unref?.();
}

module.exports = { statystyki, wierszeStat, buildPrzejecie, buildKadra, buildProfil, sklad, onMemberUpdate, handle };
