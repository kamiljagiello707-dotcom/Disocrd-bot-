// 🦀 CrabCommunity︲PANELE Z INFORMACJAMI: Social Media (linki wpisuje właściciel w Panelu Ownera), Strefa VIP, Komendy i Nasza Ekipa.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const ustawienia = require('../services/ustawienia.js');

const { e } = ui;
const T = config.texts;
const przycisk = (guild, klucz, napis, ikona) => {
  const url = ids.channelUrl(guild.id, klucz);
  return url ? ui.linkButton(url, napis, e(ikona)) : null;
};
const rzad = (...lista) => (lista.filter(Boolean).length ? [ui.buttons(...lista)] : []);

// ───────────── SOCIAL MEDIA ─────────────
const IKONY = [[/(?:^|\.)youtu(?:be\.com|\.be)$/, 'yt'], [/(?:^|\.)tiktok\.com$/, 'tiktok'], [/(?:^|\.)instagram\.com$/, 'insta'], [/(?:^|\.)twitch\.tv$/, 'twitch'], [/(?:^|\.)discord\.(?:gg|com)$/, 'discord']];
const ikona = (url) => IKONY.find(([re]) => re.test(new URL(url).hostname))?.[1] || 'globus';
const linki = (guildId) => ustawienia.wez(guildId, 'social') || config.social;
registry.register('social', async (guild) => {
  const lista = linki(guild.id);
  const przyciski = lista.map((l) => ui.linkButton(l.url, l.name, e(ikona(l.url))));
  const rzedy = [];
  for (let n = 0; n < przyciski.length; n += 3) rzedy.push(ui.buttons(...przyciski.slice(n, n + 3)));
  return ui.panel({ title: T.social.title, blocks: [ui.zaczepka(lista.length ? T.social : { ...T.social, body: T.social.empty, cta: null }, 'social')], rows: rzedy, banner: 'social' });
});
const okienkoLinkow = (guildId) =>
  ui.modal('if:socialM', T.social.title, [
    { id: 'linki', label: 'Nasze Profile', description: 'Każdy w nowej linii: Nazwa - link. Puste = brak linków', style: 'paragraph', placeholder: 'TikTok - https://tiktok.com/@nick\nYouTube - https://youtube.com/@nick', value: linki(guildId).map((l) => `${l.name} - ${l.url}`).join('\n'), required: false, max: 1500 },
  ]);
// → [{ name, url }] albo null, gdy któraś linia jest zła
function czytaj(txt) {
  const out = [];
  for (const l of String(txt || '').split('\n').map((x) => x.trim()).filter(Boolean)) {
    const m = /^(.{1,40}?)\s*[-–—:|]\s*(https?:\/\/\S+)$/.exec(l);
    if (!m || !URL.canParse(m[2]) || m[2].length > 500) return null;
    out.push({ name: ui.clean(m[1]), url: m[2] });
  }
  return out.length <= 9 ? out : null;
}

// ───────────── VIP, KOMENDY ─────────────
registry.register('vip', async (guild) => ui.panel({ title: T.vip.title, blocks: [ui.zaczepka(T.vip, 'gwiazda')], rows: rzad(przycisk(guild, 'shells', T.vip.shop, 'sklepik'), przycisk(guild, 'boosts', T.vip.boost, 'rakieta')), banner: 'vip' }));
const KOMENDY = [['/poziom', 'Twój poziom i ranga', 'poziom'], ['/muszelki', 'Stan konta, połów i nagroda dnia', 'muszelka'], ['/zaproszenia', 'Kogo już do nas zapraszasz', 'zaproszenie'], ['/pomoc', 'Cała reszta komend', 'pytajnik']];
registry.register('commands', async () => ui.panel({ title: T.commands.title, blocks: [ui.zaczepka(T.commands, 'robot', KOMENDY.map(([nazwa, opis, ik]) => ui.li(`${ui.code(nazwa)} - ${opis}`, e(ik))).join('\n'))], banner: 'commands' }));

// ───────────── NASZA EKIPA ─────────────
// każda osoba tylko pod swoją najwyższą rangą; ranga bez nikogo nie jest pokazywana
registry.register('kadra', async (guild) => {
  const juz = new Set();
  const wiersze = [];
  for (const k of config.team.shown) {
    const rola = ids.roleId(guild.id, k);
    const osoby = [...(guild.roles.cache.get(rola)?.members?.values() || [])].filter((m) => !m.user.bot).map((m) => m.id);
    if (k === 'owner' && !osoby.includes(guild.ownerId)) osoby.unshift(guild.ownerId);
    const nowe = osoby.filter((id) => !juz.has(id));
    nowe.forEach((id) => juz.add(id));
    const r = config.roles.find((x) => x.key === k);
    if (nowe.length) wiersze.push(ui.row(r.name, nowe.slice(0, 25).map((id) => `<@${id}>`).join(' '), e(IKONA_RANGI[k] || 'medal')));
  }
  return ui.panel({ title: T.kadra.title, blocks: [ui.zaczepka(T.kadra, 'kadra', wiersze.join('\n'))], rows: rzad(przycisk(guild, 'recruit', T.kadra.button, 'kadra')), banner: 'kadra' });
});
const IKONA_RANGI = { owner: 'korona', coowner: 'korona', admin: 'tarcza', mod: 'mlotek', helper: 'support', trial: 'zegar', partner: 'wspolpraca', media: 'film' };
// ktoś dostał albo stracił rangę z ekipy → lista zmienia się sama
function guildMemberUpdate(stary, nowy) {
  const role = config.team.shown.map((k) => ids.roleId(nowy.guild.id, k)).filter(Boolean);
  if (stary.partial || role.some((r) => stary.roles.cache.has(r) !== nowy.roles.cache.has(r))) registry.refreshSoon(nowy.guild, 'kadra');
}
const guildMemberRemove = (m) => (config.team.shown.some((k) => ids.maRole(m, [k])) ? registry.refreshSoon(m.guild, 'kadra') : null);

async function handle(i) {
  if (i.customId !== 'if:socialM') return null;
  if (!ids.isBoss(i.member)) return i.reply(ui.notice(T.errors.noOwner, 'err'));
  const lista = czytaj(ui.wartosc(i, 'linki'));
  if (!lista) return i.reply(ui.notice(T.social.badLink, 'err'));
  await i.deferReply({ flags: ui.EPH });
  await ustawienia.ustaw(i.guildId, 'social', lista);
  await registry.refresh(i.guild, 'social');
  return i.editReply(ui.forReply(ui.notice(lista.length ? `**Zapisane!** Linki: ${lista.map((l) => ui.code(l.name)).join(' ')}` : '**Zapisane!** Panel jest teraz __bez linków__.')));
}

module.exports = { name: 'informacje', prefix: 'if', handle, events: { guildMemberUpdate, guildMemberRemove }, okienkoLinkow };
