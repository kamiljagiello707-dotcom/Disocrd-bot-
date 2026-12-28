// 🦀 CrabCommunity︲OGŁOSZENIA (/ogloszenie): jedno okienko, trzy kanały (ogłoszenia, co nowego i ekipa), ping do wyboru i do 4 zdjęć.
// Zdjęcia bot wgrywa od nowa, więc nie znikną.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const { log } = require('../logs.js');
const { pingnij } = require('../services/ping.js');

const { e } = ui;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
// role = kogo woła „Ping Kanału” na tym kanale, znika = ping leci osobną wiadomością, która zaraz znika (cała ekipa to za dużo ról nad ramką)
const CELE = [
  { key: 'news', label: 'Ogłoszenia', emoji: 'megafon', role: ['pingNews'] },
  { key: 'whatsNew', label: 'Co Nowego', emoji: 'gwiazda', role: ['pingNews'] },
  { key: 'teamNews', label: 'Ogłoszenia Ekipy', emoji: 'osoby', role: config.roles.filter((r) => r.team).map((r) => r.key), znika: true },
];
const OBRAZ = /\.(png|jpe?g|gif|webp)$/i;

const okienko = () =>
  ui.modal('og:newM', 'Dodaj Ogłoszenie', [
    { id: 'where', label: 'Kanał', type: 'select', options: CELE.map((c) => ({ label: c.label, value: c.key, emoji: e(c.emoji), default: c === CELE[0] })) },
    { id: 'title', label: 'Tytuł', placeholder: 'np. Wieczór Filmowy', max: 60 },
    { id: 'text', label: 'Treść', style: 'paragraph', placeholder: 'np. **Wbijajcie** w piątek o 20:00 na __wspólny seans__!', max: 2000 },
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
    blocks: [akapity(tresc), zdjecia.length ? { gallery: zdjecia.map((f) => `attachment://${f.name}`) } : null],
    banner: zdjecia.length ? null : cel.key === 'whatsNew' ? 'whatsNew' : 'news',
    top: wszyscy ? `@${ping}` : (!cel.znika && role.map((r) => `<@&${r}>`).join(' ')) || undefined,
    mentions: wszyscy ? { parse: ['everyone'] } : { roles: cel.znika ? [] : role },
  });
  const msg = await ch.send({ ...p, files: [...p.files, ...zdjecia] });
  if (cel.znika) await pingnij(ch, { roles: role });
  await log(i.guild, 'serwer', 'Nowe Ogłoszenie', [ui.row('Tytuł', ui.code(tytul), e('megafon')), ui.row('Kanał', `<#${ch.id}>`, e('hashtag')), ui.row('Dodaje', `<@${i.user.id}>`, e('korona')), ui.row('Wiadomość', msg.url, e('link'))], { user: i.user });
  return i.editReply(ui.forReply(ODP(`**Ogłoszenie** jest już na <#${ch.id}>.`)));
}
async function handle(i) {
  if (i.customId !== 'og:newM') return null;
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  return wyslij(i);
}

module.exports = { name: 'ogłoszenia', prefix: 'og', handle, okienko };
