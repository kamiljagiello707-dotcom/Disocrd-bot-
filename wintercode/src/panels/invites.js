// ❄️ WinterCode︲ZAPROSZENIA – bot pamięta, kto kogo zaprosił (porównuje użycia zaproszeń przy każdym wejściu),
// liczy prawdziwe / wyszli / fałszywe (konto młodsze niż X dni), wrzuca info na kanał zaproszeń, daje każdemu
// własny link i topkę. Nagrody (rangi za X zaproszeń) i bonusy ustawiasz w panelu „Ustawienia Bota”. Dane w data/invites.json.
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const settings = require('../settings.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.invites;
const C = () => settings.get('invites'); // config.js + zmiany z panelu „Ustawienia Bota”
const D = () => db.load('invites');
const zapisz = () => db.save('invites');

// tylko własna emotka (<:wc_x:id>) – zwykłego emoji nie wstawiamy wcale
const ce = (k) => {
  const v = ui.e(k);
  return /^<a?:\w+:\d+>$/.test(v) ? v : null;
};
const linia = (k, tekst) => (ce(k) ? ui.quote(ce(k), tekst) : `> ${tekst}`);
const szara = (k, tekst) => (ce(k) ? `> -# ${ce(k)}${ui.sep()}${tekst}` : `> -# ${tekst}`);
const wiersz = (etykieta, wartosc, k) => `> ${ce(k) ? `${ce(k)}${ui.sep()}` : ''}**${etykieta}:** ${wartosc}`;
const ph = (tekst) => `»${ui.sep()}${tekst}`;
const MEDALE = ['crown', 'medal', 'star'];

// ───────────── liczenie ─────────────
const prawdziwy = (m) => !m.left && !m.fake;
// prawdziwe = zostali na serwerze i nie są fałszywe (+ bonus od ekipy)
function staty(userId) {
  const lista = Object.values(D().members).filter((m) => userId && m.inviterId === userId);
  const wyszli = lista.filter((m) => m.left).length;
  const falszywe = lista.filter((m) => m.fake && !m.left).length;
  const bonus = D().bonus?.[userId] || 0;
  const od = (sek) => lista.filter((m) => prawdziwy(m) && m.at >= ui.now() - sek).length;
  return { wszystkie: lista.length, wyszli, falszywe, bonus, prawdziwe: Math.max(0, lista.length - wyszli - falszywe + bonus), doba: od(86400), tydzien: od(7 * 86400) };
}
function ranking() {
  const licz = {};
  for (const m of Object.values(D().members)) if (m.inviterId && prawdziwy(m)) licz[m.inviterId] = (licz[m.inviterId] || 0) + 1;
  for (const [id, b] of Object.entries(D().bonus || {})) licz[id] = (licz[id] || 0) + b;
  return Object.entries(licz)
    .map(([id, n]) => ({ id, n }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n);
}
// ostatnie osoby, które ktoś zaprosił (najnowsze najpierw)
const ostatni = (userId, ile = 5) =>
  Object.entries(D().members)
    .filter(([, m]) => m.inviterId === userId)
    .sort((a, b) => (b[1].at || 0) - (a[1].at || 0))
    .slice(0, ile);

// ───────────── pamięć zaproszeń (kod → użycia) ─────────────
const pamiec = new Map(); // guildId → Map(kod → { uses, inviterId, maxUses, vanity })
async function wczytaj(guild) {
  const lista = await guild.invites?.fetch?.().catch(() => null);
  if (!lista) return null;
  const m = new Map();
  for (const inv of lista.values()) m.set(inv.code, { uses: inv.uses || 0, inviterId: inv.inviter?.id || inv.inviterId || null, maxUses: inv.maxUses || 0 });
  const vanity = guild.vanityURLCode ? await guild.fetchVanityData?.().catch(() => null) : null;
  if (vanity?.code) m.set(vanity.code, { uses: vanity.uses || 0, inviterId: null, maxUses: 0, vanity: true });
  return m;
}
// po starcie – stan wszystkich zaproszeń, żeby przy pierwszym wejściu było z czym porównać
async function przygotuj(client) {
  for (const g of client.guilds.cache.values()) {
    const m = await wczytaj(g);
    if (m) pamiec.set(g.id, m);
  }
  // własne linki, których już nie ma na serwerze, wylatują z bazy
  const d = D();
  let zmiana = false;
  for (const kod of Object.keys(d.links)) {
    const jest = [...pamiec.values()].some((m) => m.has(kod));
    if (pamiec.size && !jest) {
      delete d.links[kod];
      zmiana = true;
    }
  }
  if (zmiana) zapisz();
}
function onInviteCreate(inv) {
  const m = pamiec.get(inv.guild?.id);
  if (m) m.set(inv.code, { uses: inv.uses || 0, inviterId: inv.inviter?.id || inv.inviterId || null, maxUses: inv.maxUses || 0 });
}
// usunięte zaproszenie zostaje w pamięci do najbliższego wejścia (wyczerpany limit użyć = Discord je kasuje)
function onInviteDelete(inv) {
  const x = pamiec.get(inv.guild?.id)?.get(inv.code);
  if (x) x.usuniete = true;
}
function ktoZaprosil(stare, nowe) {
  for (const [code, n] of nowe) if (n.uses > (stare.get(code)?.uses || 0)) return { code, ...n };
  for (const [code, s] of stare) if (!nowe.has(code) && s.maxUses && s.uses + 1 >= s.maxUses) return { code, ...s };
  return null;
}

// ───────────── wejście / wyjście ─────────────
let kolejka = Promise.resolve(); // wejścia po kolei – dwa naraz nie pomylą zaproszeń
const onJoin = (member) => (kolejka = kolejka.then(() => wejscie(member)).catch((e) => console.error('⚠️ Zaproszenia:', e.message)));

async function wejscie(member) {
  if (member.user?.bot) return;
  const guild = member.guild;
  const stare = pamiec.get(guild.id) || new Map();
  const nowe = await wczytaj(guild);
  if (nowe) pamiec.set(guild.id, nowe);
  const hit = nowe ? ktoZaprosil(stare, nowe) : null;
  const d = D();
  let inviterId = (hit && d.links[hit.code]) || hit?.inviterId || null; // własny link z panelu (zrobił go bot) → osoba
  if (inviterId === guild.client.user.id) inviterId = null;
  const poprzedni = d.members[member.id];
  if (!inviterId && !hit?.vanity && poprzedni?.inviterId) inviterId = poprzedni.inviterId; // wrócił – zaproszenie zostaje u tej samej osoby
  const wiek = (Date.now() - (member.user?.createdTimestamp || Date.now())) / 86400000;
  const fake = wiek < (C().fakeDays ?? 7) || inviterId === member.id;
  d.members[member.id] = { inviterId, code: hit?.code || null, vanity: Boolean(hit?.vanity), fake, left: false, at: ui.now() };
  zapisz();

  const chId = ids.channelId('invites');
  const ch = chId && (await guild.channels.fetch(chId).catch(() => null));
  if (ch && (inviterId || hit?.vanity || C().showUnknown)) {
    const linie = [
      linia('invite', ui.fill(T().joined, { user: `<@${member.id}>` })),
      wiersz('Zaprosił', inviterId ? `<@${inviterId}>` : ui.code(hit?.vanity ? T().vanity : T().unknown), 'user'),
      inviterId ? wiersz('Zaproszenia', ui.code(staty(inviterId).prawdziwe), 'users') : null,
      fake ? szara('warn', ui.fill(T().fake, { dni: C().fakeDays ?? 7 })) : null,
    ].filter(Boolean);
    await ch.send(ui.maly(linie, { footer: T().title })).catch((e) => console.error('⚠️ Zaproszenia (kanał):', e.message));
    registry.przyklej(ch, 'invites', C().stickyDelay ?? 3);
  }
  if (inviterId) await nagrody(guild, inviterId, ch);
  if (inviterId || hit?.vanity) {
    await log(guild, 'Zaproszenie', [
      ui.row(ui.e('user'), 'Kto', `<@${member.id}>`),
      ui.row(ui.e('invite'), 'Zaprosił', inviterId ? `<@${inviterId}>` : ui.code(T().vanity)),
      ui.row(ui.e('list'), 'Kod', ui.code(hit?.code || '—')),
      ui.row(ui.e('warn'), 'Fałszywe', ui.code(fake ? 'tak' : 'nie')),
    ]);
  }
}

async function onLeave(member) {
  if (member.user?.bot) return;
  const d = D();
  const m = d.members[member.id];
  if (!m || m.left) return;
  m.left = true;
  m.leftAt = ui.now();
  zapisz();
  if (m.inviterId) await log(member.guild, 'Wyjście', [ui.row(ui.e('user'), 'Kto', `<@${member.id}>`), ui.row(ui.e('leave'), 'Zaprosił Go', `<@${m.inviterId}>`)]);
}

// nagrody (panel „Ustawienia Bota” albo config): { ile: 5, rola: 'ID rangi' } – ranga za tyle prawdziwych zaproszeń
async function nagrody(guild, userId, ch) {
  const lista = (C().rewards || []).filter((r) => r?.ile && r?.rola);
  if (!lista.length) return;
  const n = staty(userId).prawdziwe;
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!member) return;
  for (const r of lista.sort((a, b) => a.ile - b.ile)) {
    const rola = ids.roleId(r.rola);
    if (!rola || n < r.ile || member.roles.cache.has(rola)) continue;
    const ok = await member.roles.add(rola).then(() => true).catch(() => false);
    if (ok && ch) await ch.send(ui.maly([linia('gift', ui.fill(T().reward, { user: `<@${userId}>`, rola: `<@&${rola}>`, ile: r.ile }))], { footer: T().title })).catch(() => {});
  }
}

// ───────────── panel (zawsze na dole kanału) + widoki ─────────────
const OPCJE = () => [
  { label: T().opt.me, value: 'me', emoji: ce('user') },
  { label: T().opt.link, value: 'link', emoji: ce('invite') },
  { label: T().opt.top, value: 'top', emoji: ce('medal') },
];
function buildPanel() {
  return ui.panel({
    title: T().title,
    blocks: [[linia('invite', ui.fill(T().p1, { marka: ui.marka() })), '', ui.cta(T().cta)].join('\n')],
    rows: [ui.select('zp:menu', ph(T().placeholder), OPCJE())],
    banner: 'zaproszenia',
    footer: T().title,
  });
}
registry.register('invites', () => buildPanel());

function buildMe(user) {
  const st = staty(user.id);
  const miejsce = ranking().findIndex((x) => x.id === user.id);
  const dane = [
    wiersz('Zaproszenia', ui.code(st.prawdziwe), 'invite'),
    wiersz('Ostatnie 24 h', ui.code(st.doba), 'time'),
    wiersz('Ostatnie 7 Dni', ui.code(st.tydzien), 'calendar'),
    wiersz('Wyszli', ui.code(st.wyszli), 'leave'),
    wiersz('Fałszywe', ui.code(st.falszywe), 'warn'),
    st.bonus ? wiersz('Bonus', ui.code(st.bonus > 0 ? `+${st.bonus}` : st.bonus), 'gift') : null,
    wiersz('Miejsce W Topce', ui.code(miejsce >= 0 ? `#${miejsce + 1}` : '—'), 'medal'),
  ].filter(Boolean);
  const lista = ostatni(user.id).map(([id, m]) => `> ${ce('arrow') ? `${ce('arrow')}${ui.sep()}` : ''}<@${id}> ${ui.code(m.left ? T().st.left : m.fake ? T().st.fake : T().st.ok)}`);
  const bloki = [[linia('user', ui.fill(T().meP1, { user: `<@${user.id}>` })), '', ...dane].join('\n')];
  if (lista.length) bloki.push([linia('users', T().lastTitle), ...lista].join('\n'));
  return ui.panel({ title: T().meTitle, blocks: bloki, footer: T().title, ephemeral: true });
}
function buildTop(user) {
  const r = ranking();
  if (!r.length) return ui.panel({ title: T().topTitle, blocks: [linia('medal', T().topEmpty)], footer: T().title, ephemeral: true });
  const lista = r.slice(0, C().top || 10).map((x, i) => `> ${ce(MEDALE[i] || 'arrow') ? `${ce(MEDALE[i] || 'arrow')}${ui.sep()}` : ''}**#${i + 1}** <@${x.id}> - ${ui.code(x.n)}`);
  const ja = r.findIndex((x) => x.id === user.id);
  const moje = ja >= 0 ? ['', wiersz('Twoje Miejsce', ui.code(`#${ja + 1}`), 'user')] : ['', szara('invite', T().topJoin)];
  return ui.panel({ title: T().topTitle, blocks: [[linia('medal', ui.fill(T().topP1, { marka: ui.marka() })), '', ...lista, ...moje].join('\n')], footer: T().title, ephemeral: true });
}
function buildLink(user, kod) {
  const dane = [wiersz('Twój Link', ui.code(`https://discord.gg/${kod}`), 'invite'), wiersz('Zaproszenia', ui.code(staty(user.id).prawdziwe), 'users')];
  return ui.panel({ title: T().linkTitle, blocks: [[linia('invite', T().linkP1), '', ...dane].join('\n')], footer: T().title, ephemeral: true });
}
// własny link: bot robi zaproszenie bez limitu i zapisuje, czyje jest (wejścia liczą się tej osobie)
async function mojLink(interaction) {
  const guild = interaction.guild;
  const d = D();
  const mam = Object.entries(d.links).find(([kod, uid]) => uid === interaction.user.id && (!pamiec.get(guild.id) || pamiec.get(guild.id).has(kod)));
  if (mam) return buildLink(interaction.user, mam[0]);
  const chId = ids.channelId('welcome') || ids.channelId('verify') || interaction.channelId;
  const ch = await guild.channels.fetch(chId).catch(() => null);
  const inv = ch && (await ch.createInvite({ maxAge: 0, maxUses: 0, unique: true, reason: `${config.name} – link zaproszeń dla ${interaction.user.username}` }).catch(() => null));
  if (!inv) return ui.notice(T().noLink, 'err');
  for (const [kod, uid] of Object.entries(d.links)) if (uid === interaction.user.id) delete d.links[kod];
  d.links[inv.code] = interaction.user.id;
  zapisz();
  pamiec.get(guild.id)?.set(inv.code, { uses: inv.uses || 0, inviterId: interaction.client.user.id, maxUses: 0 });
  return buildLink(interaction.user, inv.code);
}

async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (akcja !== 'menu') return null;
  const v = interaction.values?.[0];
  if (v === 'link') {
    await interaction.deferReply({ flags: ui.EPH });
    await registry.reset(interaction, 'invites');
    const widok = await mojLink(interaction);
    return interaction.editReply(ui.forEdit(widok));
  }
  await registry.reset(interaction, 'invites'); // placeholder wraca – tę samą opcję można kliknąć znowu
  return interaction.reply(v === 'top' ? buildTop(interaction.user) : buildMe(interaction.user));
}

module.exports = { buildPanel, buildMe, buildTop, staty, ranking, nagrody, przygotuj, onJoin, onLeave, onInviteCreate, onInviteDelete, handle };
