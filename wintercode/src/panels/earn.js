// ❄️ WinterCode︲ZARABIAJ NA STATUSIE – ktoś ma link serwera w statusie Discorda → co minutę wpadają mu punkty
// i ranga Promotor (znika sama, jak link zniknie). Punkty wymienia na jednorazowe kody rabatowe do ticketów.
// Stan w data/earn.json (restart niczego nie gubi). Ustawienia: panel „Ustawienia Bota” → Zarabiaj Na Statusie.
// Bot musi widzieć statusy: Presence Intent w Developer Portal (bez niego reszta bota działa normalnie).
const { GatewayIntentBits } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const settings = require('../settings.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.earn;
const S = () => settings.get('earn');
const D = () => db.load('earn');
const zapisz = () => db.save('earn');

const ce = (k) => {
  const v = ui.e(k);
  return /^<a?:\w+:\d+>$/.test(v) ? v : null;
};
const linia = (k, tekst) => (ce(k) ? ui.quote(ce(k), tekst) : `> ${tekst}`);
const szara = (k, tekst) => (ce(k) ? `> -# ${ce(k)}${ui.sep()}${tekst}` : `> -# ${tekst}`);
const wiersz = (etykieta, wartosc, k) => `> ${ce(k) ? `${ce(k)}${ui.sep()}` : ''}**${etykieta}:** ${wartosc}`;
const ph = (tekst) => `»${ui.sep()}${tekst}`;
const MEDALE = ['crown', 'medal', 'star'];

// ───────────── co ma być w statusie ─────────────
const LINK = /^(?:https?:\/\/)?(?:www\.)?(?:discord(?:app)?\.com\/invite\/|discord\.gg\/|\.gg\/|gg\/)/i;
const rdzen = (f) => String(f || '').trim().replace(LINK, '').replace(/\/+$/, '');
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// „.gg/wintercode” pasuje do „discord.gg/wintercode” i „.gg/wintercode”, ale nie do „.gg/wintercode2”
function pasuje(tekst, fraza) {
  const r = rdzen(fraza);
  if (!r || !tekst) return false;
  if (LINK.test(String(fraza).trim())) return new RegExp(`(?:gg|invite)/${escape(r)}(?![\\w-])`, 'i').test(tekst);
  return String(tekst).toLowerCase().includes(r.toLowerCase());
}
// fraza: z ustawień → vanity serwera → stałe zaproszenie zrobione przez bota
const fraza = (guild) => S().tekst || (guild?.vanityURLCode ? `.gg/${guild.vanityURLCode}` : D().kod ? `.gg/${D().kod}` : null);
const frazaTxt = (guild) => {
  const f = fraza(guild);
  if (!f) return '—';
  return LINK.test(f) ? `discord.gg/${rdzen(f)}` : f;
};
// brak vanity i własnego tekstu → bot sam robi stałe zaproszenie (raz)
async function zaproszenie(guild) {
  if (!guild || S().tekst || guild.vanityURLCode || D().kod) return;
  const chId = ids.channelId('welcome') || ids.channelId('verify') || ids.channelId('earn');
  const ch = chId && (await guild.channels.fetch(chId).catch(() => null));
  const inv = ch?.createInvite && (await ch.createInvite({ maxAge: 0, maxUses: 0, unique: true, reason: `${config.name} – link do statusu (Zarabiaj Na Statusie)` }).catch(() => null));
  if (!inv) return;
  D().kod = inv.code;
  zapisz();
}
// ktoś usunął zaproszenie do statusu → przy następnym panelu bot zrobi nowe
function onInviteDelete(inv) {
  if (!inv?.code || inv.code !== D().kod) return;
  D().kod = null;
  zapisz();
}

const widzi = (client) => Boolean(client?.options?.intents?.has?.(GatewayIntentBits.GuildPresences));
const maLink = (presence, f) => Boolean(f && presence && presence.status !== 'offline' && (presence.activities || []).some((a) => a.type === 4 && pasuje(a.state, f)));
// bez weryfikacji (gdy jest włączona) się nie liczy
const moze = (member) => {
  if (!member || member.user?.bot) return false;
  const zw = config.verify?.enabled && ids.roleId('member');
  return !zw || Boolean(member.roles?.cache?.has(zw));
};
const rolaId = () => (S().rola ? ids.roleId(S().rola) : '');
const user = (id) => (D().users[id] ||= { pkt: 0, wydane: 0, sek: 0, aktywny: false, od: null });
const punkty = (id) => Math.max(0, Math.floor((D().users[id]?.pkt || 0) - (D().users[id]?.wydane || 0)));
const nagrody = () => (S().rewards || []).filter((r) => r?.pkt > 0 && r?.proc > 0).sort((a, b) => a.pkt - b.pkt);
const ranking = () =>
  Object.entries(D().users)
    .filter(([, u]) => u.sek >= 60)
    .sort((a, b) => b[1].sek - a[1].sek)
    .map(([id, u]) => ({ id, sek: u.sek }));
const godziny = (sek) => {
  const h = Math.floor(sek / 3600);
  const m = Math.floor((sek % 3600) / 60);
  return h ? `${h} godz. ${m} min` : `${m} min`;
};

// ranga Promotor: jest link → jest ranga, nie ma linku → ranga znika
async function ranga(member, aktywny) {
  const r = rolaId();
  if (!r || !member?.roles?.cache) return;
  const ma = member.roles.cache.has(r);
  if (aktywny && !ma) await member.roles.add(r, `${config.name} – link w statusie`).catch(() => {});
  if (!aktywny && ma) await member.roles.remove(r, `${config.name} – brak linku w statusie`).catch(() => {});
}

// zmiana statusu → ranga od razu (punkty liczy tick co minutę)
async function onPresence(stara, nowa) {
  try {
    if (S().enabled === false || !nowa?.guild) return;
    const member = nowa.member || (await nowa.guild.members.fetch(nowa.userId).catch(() => null));
    if (!moze(member)) return;
    const akt = maLink(nowa, fraza(nowa.guild));
    const u = user(member.id);
    if (u.aktywny !== akt) {
      u.aktywny = akt;
      u.od = akt ? ui.now() : null;
      zapisz();
    }
    await ranga(member, akt);
  } catch (e) {
    console.error('⚠️ Zarabiaj na statusie (status):', e.message);
  }
}

// co minutę: punkty za czas od ostatniego razu (po restarcie max 5 min wstecz), rangi, licznik w panelu
async function tick(client) {
  if (S().enabled === false || !widzi(client)) return;
  const d = D();
  const teraz = ui.now();
  const sek = d.last ? Math.min(Math.max(teraz - d.last, 0), 300) : 60;
  d.last = teraz;
  const nadGodzine = (S().perHour || 0) / 3600;
  const aktywni = new Set();
  for (const guild of client.guilds.cache.values()) {
    const f = fraza(guild);
    if (!f) continue;
    for (const p of guild.presences?.cache?.values?.() || []) {
      const member = p.member || guild.members.cache.get(p.userId);
      if (!moze(member) || !maLink(p, f)) continue;
      aktywni.add(member.id);
      const u = user(member.id);
      u.pkt += sek * nadGodzine;
      u.sek += sek;
      if (!u.aktywny) Object.assign(u, { aktywny: true, od: teraz });
      await ranga(member, true);
    }
    // link zniknął (albo ktoś wyszedł offline) → ranga znika
    const r = rolaId() && guild.roles.cache.get(rolaId());
    for (const m of r?.members?.values?.() || []) if (!aktywni.has(m.id)) await ranga(m, false);
  }
  for (const [id, u] of Object.entries(d.users)) {
    if (!u.aktywny || aktywni.has(id)) continue;
    Object.assign(u, { aktywny: false, od: null });
    for (const guild of client.guilds.cache.values()) await ranga(guild.members.cache.get(id), false);
  }
  const zmiana = d.teraz !== aktywni.size;
  d.teraz = aktywni.size;
  zapisz();
  if (zmiana) await registry.refresh(client, 'earn').catch(() => {});
}

// ───────────── panel + widoki ─────────────
const OPCJE = () => [
  { label: T().opt.me, value: 'me', emoji: ce('user') },
  { label: T().opt.shop, value: 'shop', emoji: ce('gift') },
  { label: T().opt.top, value: 'top', emoji: ce('medal') },
];
const zakres = () => {
  const n = nagrody();
  if (!n.length) return '—';
  return n.length === 1 ? `-${n[0].proc}% za ${n[0].pkt} pkt` : `-${n[0].proc}% do -${n[n.length - 1].proc}%`;
};
async function buildPanel(guild) {
  await zaproszenie(guild);
  const s = S();
  const dane = [
    wiersz('Wpisz W Status', ui.code(frazaTxt(guild)), 'invite'),
    wiersz('Nagroda', ui.code(`${s.perHour} pkt / godz.`), 'gift'),
    wiersz('Kody Rabatowe', ui.code(zakres()), 'price'),
    wiersz('Promuje Teraz', ui.code(ui.odm(D().teraz || 0, 'osoba', 'osoby', 'osób')), 'users'),
  ];
  return ui.panel({
    title: T().title,
    blocks: [[linia('money', T().p1), '', ...dane, '', ui.cta(s.enabled === false ? T().off : T().cta)].join('\n')],
    rows: [ui.select('zs:menu', ph(T().placeholder), OPCJE(), { disabled: s.enabled === false })],
    banner: 'zarabiaj',
    footer: T().title,
  });
}
registry.register('earn', (guild) => buildPanel(guild));

function buildMe(member, client) {
  const u = D().users[member.id] || { pkt: 0, sek: 0 };
  const miejsce = ranking().findIndex((x) => x.id === member.id);
  const f = fraza(member.guild);
  const dane = [
    wiersz('Punkty', ui.code(`${punkty(member.id)} pkt`), 'gift'),
    wiersz('Status', ui.code(u.aktywny ? T().on : T().offStatus), u.aktywny ? 'ok' : 'no'),
    wiersz('Czas Z Linkiem', ui.code(godziny(u.sek || 0)), 'time'),
    wiersz('Zebrane Łącznie', ui.code(`${Math.floor(u.pkt || 0)} pkt`), 'chart'),
    wiersz('Miejsce W Topce', ui.code(miejsce >= 0 ? `#${miejsce + 1}` : '—'), 'medal'),
  ];
  const koniec = !widzi(client) ? szara('warn', T().noIntent) : f ? szara('arrow', ui.fill(T().meCta, { fraza: ui.code(frazaTxt(member.guild)) })) : null;
  const linie = [linia('user', ui.fill(T().meP1, { user: `<@${member.id}>` })), '', ...dane];
  if (koniec) linie.push('', koniec);
  return ui.panel({ title: T().meTitle, blocks: [linie.join('\n')], footer: T().title, ephemeral: true });
}
function buildShop(member) {
  const lista = nagrody();
  if (!lista.length) return ui.notice(T().noRewards, 'info');
  const opcje = lista.map((r, i) => ({ label: `-${r.proc}% Na Zamówienie - ${r.pkt} pkt`, value: String(i), emoji: ce('gift') }));
  return ui.panel({
    title: T().shopTitle,
    blocks: [[linia('gift', T().shopP1), '', wiersz('Twoje Punkty', ui.code(`${punkty(member.id)} pkt`), 'money'), wiersz('Kod Ważny', ui.code(ui.odm(S().dni || 14, 'dzień', 'dni', 'dni')), 'time')].join('\n')],
    rows: [ui.select('zs:buy', ph(T().shopPh), opcje)],
    footer: T().title,
    ephemeral: true,
  });
}
function buildTop(userId) {
  const r = ranking();
  if (!r.length) return ui.panel({ title: T().topTitle, blocks: [linia('medal', T().topEmpty)], footer: T().title, ephemeral: true });
  const lista = r.slice(0, S().top || 10).map((x, i) => `> ${ce(MEDALE[i] || 'arrow') ? `${ce(MEDALE[i] || 'arrow')}${ui.sep()}` : ''}**#${i + 1}** <@${x.id}> - ${ui.code(godziny(x.sek))}`);
  const ja = r.findIndex((x) => x.id === userId);
  const moje = ja >= 0 ? ['', wiersz('Twoje Miejsce', ui.code(`#${ja + 1}`), 'user')] : ['', szara('invite', T().topJoin)];
  return ui.panel({ title: T().topTitle, blocks: [[linia('medal', ui.fill(T().topP1, { marka: ui.marka() })), '', ...lista, ...moje].join('\n')], footer: T().title, ephemeral: true });
}

// wymiana: punkty → jednorazowy kod rabatowy tylko dla tej osoby (na PV)
async function kup(interaction) {
  const r = nagrody()[Number(interaction.values?.[0])];
  if (!r) return interaction.update(ui.forEdit(ui.notice(T().noRewards, 'info')));
  const id = interaction.user.id;
  const mam = punkty(id);
  if (mam < r.pkt) return interaction.update(ui.forEdit(ui.notice(ui.fill(T().noPoints, { brak: ui.code(`${r.pkt - mam} pkt`) }), 'err')));
  user(id).wydane += r.pkt;
  zapisz();
  const codes = require('./codes.js');
  const k = codes.generuj({ prefix: 'STATUS', proc: r.proc, godz: (S().dni || 14) * 24, owner: id, auto: 'status' });
  const rabat = codes.rabatTxt(k);
  const pv = codes.buildKodPv(k, { title: T().dmTitle, zdanie: ui.fill(T().dmP1, { marka: ui.marka(), rabat }), guildId: interaction.guildId });
  const dm = await interaction.user.send(pv).catch(() => null);
  await interaction.update(ui.forEdit(ui.notice(ui.fill(dm ? T().bought : T().boughtNoDm, { kod: ui.code(k.kod), rabat: ui.code(rabat) }), 'ok')));
  return log(interaction.guild, 'Wymiana Punktów', [
    ui.row(ui.e('user'), 'Kto', `<@${id}>`),
    ui.row(ui.e('gift'), 'Nagroda', ui.code(`${rabat} za ${r.pkt} pkt`)),
    ui.row(ui.e('ticket'), 'Kod', ui.code(k.kod)),
    ui.row(ui.e('money'), 'Zostało', ui.code(`${punkty(id)} pkt`)),
  ]);
}

async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (S().enabled === false) return interaction.reply(ui.notice(T().off, 'info'));
  if (akcja === 'buy') return kup(interaction);
  if (akcja !== 'menu') return null;
  const v = interaction.values?.[0];
  await registry.reset(interaction, 'earn'); // placeholder wraca – tę samą opcję można kliknąć znowu
  if (v === 'shop') return interaction.reply(buildShop(interaction.member || interaction.user));
  if (v === 'top') return interaction.reply(buildTop(interaction.user.id));
  const member = interaction.member?.guild ? interaction.member : { id: interaction.user.id, guild: interaction.guild };
  return interaction.reply(buildMe(member, interaction.client));
}

module.exports = { pasuje, rdzen, fraza, frazaTxt, maLink, punkty, nagrody, ranking, buildPanel, buildMe, buildShop, buildTop, onPresence, onInviteDelete, tick, widzi, handle };
