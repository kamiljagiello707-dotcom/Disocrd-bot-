// 💧 Anatrade™︲OGŁOSZENIA (Panel Admina → Dodaj Ogłoszenie i /ogloszenie): jedno okienko, cztery kanały (klienci, zespół, administracja,
// sprzedawcy), ping do wyboru i do 4 zdjęć. Zdjęcia bot wgrywa od nowa, więc nie znikną.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const { log } = require('../logs.js');

const { e } = ui;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
// role = kogo woła „Ping Kanału” na tym kanale
const CELE = [
  { key: 'news', label: 'Ogłoszenia', emoji: 'megafon', role: ['pingNews'] },
  { key: 'teamNews', label: 'Ogłoszenia Zespołu', emoji: 'osoby', role: config.team.kadra },
  { key: 'admNews', label: 'Ogłoszenia ADM', emoji: 'tarcza', role: ['owner', 'coowner', 'admin', 'mod', 'support'] },
  { key: 'sellerNews', label: 'Ogłoszenia Sprzedawców', emoji: 'kadra', role: ['seller'] },
];
const OBRAZ = /\.(png|jpe?g|gif|webp)$/i;

const okienko = (cel = 'news') =>
  ui.modal('og:newM', 'Dodaj Ogłoszenie', [
    { id: 'where', label: 'Kanał', type: 'select', options: CELE.map((c) => ({ label: c.label, value: c.key, emoji: e(c.emoji), default: c.key === cel })) },
    { id: 'title', label: 'Tytuł', placeholder: 'np. Nowy Tryb', max: 60 },
    { id: 'text', label: 'Treść', style: 'paragraph', placeholder: 'np. **Od dzisiaj** mamy też kaskę na __DonutSMP__!', max: 2000 },
    { id: 'ping', label: 'Ping', type: 'select', options: [{ label: 'Bez Pingu', value: 'none', emoji: e('nie'), default: true }, { label: 'Ping Kanału', value: 'role', emoji: e('dzwonek') }, { label: 'Everyone', value: 'everyone', emoji: e('osoby') }, { label: 'Here', value: 'here', emoji: e('osoba') }] },
    { id: 'images', label: 'Zdjęcia (Opcjonalnie)', type: 'file', required: false, maxValues: 4 },
  ]);
// akapity zostają akapitami; ikonka megafonu tylko przy pierwszej linii, dalej strzałki
const akapity = (txt) => txt.split(/\n\s*\n/).filter((p) => p.trim()).map((p, a) => p.split('\n').filter((l) => l.trim()).map((l, n) => ui.quote(l, e(a || n ? 'strzalki' : 'megafon'))).join('\n')).join('\n\n');

async function wyslij(i) {
  const cel = CELE.find((c) => c.key === ui.wartosc(i, 'where')) || CELE[0];
  const ping = ui.wartosc(i, 'ping') || 'none';
  const tytul = ui.clean(ui.wartosc(i, 'title'));
  const tresc = String(ui.wartosc(i, 'text') || '').trim();
  if (!tytul || !tresc) return i.reply(ODP('**Wpisz** tytuł i __treść__.', 'err'));
  const id = ids.channelId(i.guildId, cel.key);
  const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
  if (!ch) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const zdjecia = ui.pliki(i, 'images').filter((f) => /^image\//.test(f.contentType || '') || OBRAZ.test(f.name || '')).map((f, n) => ({ attachment: f.url, name: `ogloszenie-${n + 1}.${(OBRAZ.exec(f.name || '')?.[1] || 'png').toLowerCase()}` }));
  const wszyscy = ping === 'everyone' || ping === 'here';
  const role = ping === 'role' ? cel.role.map((k) => ids.roleId(i.guildId, k)).filter(Boolean) : [];
  const p = ui.panel({
    title: tytul,
    zapas: '📢',
    blocks: [akapity(tresc), zdjecia.length ? { gallery: zdjecia.map((f) => `attachment://${f.name}`) } : null],
    banner: zdjecia.length ? null : 'news',
    footer: cel.label,
    top: wszyscy ? `@${ping}` : role.map((r) => `<@&${r}>`).join(' ') || undefined,
    mentions: wszyscy ? { parse: ['everyone'] } : { roles: role },
  });
  const msg = await ch.send({ ...p, files: [...p.files, ...zdjecia] });
  await log(i.guild, 'ogolne', 'Nowe Ogłoszenie', [ui.row('Tytuł', ui.code(tytul), e('gazeta')), ui.row('Kanał', `<#${ch.id}>`, e('hashtag')), ui.row('Dodaje', `<@${i.user.id}>`, e('korona')), ui.row('Wiadomość', msg.url, e('link'))], { user: i.user });
  return i.editReply(ui.forEdit(ODP(`**Ogłoszenie** jest już na <#${ch.id}>.`)));
}
async function handle(i) {
  if (i.customId !== 'og:newM') return null;
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  return wyslij(i);
}

module.exports = { name: 'ogłoszenia', prefix: 'og', handle, okienko, CELE };
