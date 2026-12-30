// 🍂 LeafCode︲PORTFOLIO (#portfolio): zespół dodaje realizację z Panelu developera → karta ze zdjęciami, przyciskiem do projektu i „Zamów podobny projekt”
// (otwiera wycenę z wybranym rodzajem) oraz ping dla chętnych. Panel na dole kanału filtruje realizacje według rodzaju.
// Usunięta karta znika też z bazy, więc lista i licznik w nazwie kanału zawsze się zgadzają.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const pingi = require('./pings.js');
const liczniki = require('../services/liczniki.js');
const proofy = require('../services/proofy.js');
const { Project } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const TX = config.texts.portfolio;
const P = config.portfolio;
const NA_LISCIE = 10;
const OBRAZ = /\.(png|jpe?g|gif|webp)$/i;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const rodzaj = (id) => P.kinds.find((k) => k.id === id) || P.kinds.at(-1);

registry.register('portfolio', async () =>
  ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'folder')],
    rows: [ui.select('pf:sel', TX.placeholder, P.kinds.map((k) => ({ label: k.name, value: k.id, emoji: e(k.icon) })))],
    banner: 'portfolio',
    footer: TX.title,
  }),
);

// ───────────── LISTA (po wyborze rodzaju) ─────────────
async function lista(guildId, kind) {
  const k = rodzaj(kind);
  const projekty = await Project.find({ guildId, kind: k.id, messageId: { $ne: null } }).sort({ createdAt: -1 }).limit(NA_LISCIE).lean();
  const zamow = ui.buttons(ui.button(`pf:podobny:${k.id}`, 'Poproś o wycenę', e('kalkulator')));
  if (!projekty.length) return ui.notice(TX.none, 'info', k.name, [zamow]);
  return ui.panel({
    title: k.name,
    icon: k.icon,
    blocks: [ui.numery(TX.list, projekty.map((p) => `[${ui.doslownie(ui.clean(p.title))}](https://discord.com/channels/${guildId}/${p.channelId}/${p.messageId}) . <@${p.userId}> . ${ui.ts(p.createdAt)}`))],
    rows: [zamow],
    ephemeral: true,
  });
}

// ───────────── NOWA REALIZACJA ─────────────
const okienko = () =>
  ui.modal('pf:nowaM', 'Dodaj realizację', [
    { id: 'title', label: 'Nazwa projektu', placeholder: 'np. PixelShop', min: 2, max: 80 },
    { id: 'kind', label: TX.kind, type: 'select', placeholder: 'Wybierz rodzaj', options: P.kinds.map((k) => ({ label: k.name, value: k.id, emoji: e(k.icon) })) },
    { id: 'desc', label: 'Krótki opis (opcjonalnie)', style: 'paragraph', placeholder: 'np. bot do obsługi zamówień z panelem webowym', required: false, max: 600 },
    { id: 'url', label: 'Link do projektu (opcjonalnie)', placeholder: 'np. https://pixelshop.pl', required: false, max: 300 },
    { id: 'photos', label: 'Zdjęcia (opcjonalnie)', type: 'file', required: false, maxValues: P.photos },
  ]);
const poprawnyLink = (s) => {
  try {
    return new URL(s).protocol === 'https:' ? new URL(s).href : null;
  } catch {
    return null;
  }
};
const zlyObraz = (guild, x) => (!/^image\/(png|jpe?g|gif|webp)$/.test(x.contentType || '') && !OBRAZ.test(x.name || '')) || x.size > P.photoMb * 1024 * 1024 || proofy.zaDuzy(guild, x);
async function dodaj(i) {
  if (!ids.isTeam(i.member)) return i.reply(ODP(config.texts.errors.noTeam, 'err'));
  const title = ui.clean(ui.wartosc(i, 'title')).slice(0, 80);
  const k = rodzaj(ui.wartosc(i, 'kind'));
  const desc = ui.clean(ui.wartosc(i, 'desc')).slice(0, 600);
  const wpis = String(ui.wartosc(i, 'url') || '').trim();
  const url = wpis ? poprawnyLink(wpis) : '';
  const zdjecia = ui.pliki(i, 'photos').slice(0, P.photos);
  const id = ids.channelId(i.guildId, 'portfolio');
  const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
  const stop = !ch ? config.texts.errors.notSetup
    : !/[\p{L}\d]/u.test(title) ? TX.noTitle
    : url === null ? TX.badLink
    : zdjecia.some((x) => zlyObraz(i.guild, x)) ? ui.fill(TX.badImage, { mb: P.photoMb }) : null;
  if (stop) return i.reply(ODP(stop, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const files = zdjecia.map((x, n) => ({ attachment: x.url, name: `realizacja-${n + 1}.${(OBRAZ.exec(x.name || '')?.[1] || 'png').toLowerCase()}` }));
  const projekt = await Project.create({ guildId: i.guildId, userId: i.user.id, title, kind: k.id, desc, url, photos: files.length });
  const { top, mentions } = pingi.naGore(i.guildId, 'pingPortfolio');
  const p = ui.panel({
    title,
    icon: k.icon,
    blocks: [
      { text: [desc ? `${desc}\n` : null, ui.row(TX.kind, ui.code(k.name), e(k.icon)), ui.row(TX.by, `<@${i.user.id}>`, e('osoba'))].filter(Boolean).join('\n'), thumbnail: i.user.displayAvatarURL({ size: 256 }) },
      ...(files.length ? ['sep', { gallery: files.map((x) => `attachment://${x.name}`) }] : []),
    ],
    rows: [ui.buttons(url ? ui.linkButton(url, TX.open, e('link')) : null, ui.button(`pf:podobny:${k.id}:${projekt._id}`, TX.similar, e('kalkulator')))],
    top,
    mentions,
  });
  const msg = await ch.send({ ...p, files: [...p.files, ...files] }).catch(async (err) => {
    await Project.deleteOne({ _id: projekt._id }); // karta nie poszła → realizacji nie ma też w bazie
    throw err;
  });
  await Project.updateOne({ _id: projekt._id }, { channelId: ch.id, messageId: msg.id });
  sticky.poWiadomosci(ch, 'portfolio', 1500);
  await liczniki.odswiez(i.guild, 'portfolio');
  await log(i.guild, 'team', TX.card, [ui.row('Projekt', ui.code(title), e('folder')), ui.row(TX.kind, ui.code(k.name), e(k.icon)), ui.row(TX.by, kto(i.user), e('osoba')), ui.row('Wiadomość', msg.url, e('link'))], { user: i.user });
  return i.editReply(ui.forReply(ODP(ui.fill(TX.sent, { channel: `<#${ch.id}>` }))));
}

async function handle(i) {
  const [, akcja, a1, a2] = i.customId.split(':');
  if (akcja === 'sel') {
    await i.reply(await lista(i.guildId, i.values[0]));
    return registry.reset(i, 'portfolio');
  }
  if (akcja === 'podobny') {
    const p = /^[a-f0-9]{24}$/.test(a2 || '') ? await Project.findOne({ _id: a2, guildId: i.guildId }).lean() : null;
    return require('./tickets.js').pokazFormularz(i, 'wycena', { kind: rodzaj(a1).id, links: p ? `Podobny do: ${p.title}${p.url ? ` (${p.url})` : ''}`.slice(0, 300) : '' });
  }
  if (akcja === 'nowaM') return dodaj(i);
  return null;
}
async function messageCreate(msg) {
  if (msg.guild && !msg.author?.bot && msg.channelId === ids.channelId(msg.guild.id, 'portfolio')) sticky.poWiadomosci(msg.channel, 'portfolio');
}
async function messageDelete(msg) {
  if (!msg.guild || msg.channelId !== ids.channelId(msg.guild.id, 'portfolio')) return;
  const r = await Project.deleteOne({ guildId: msg.guild.id, messageId: msg.id });
  if (r.deletedCount) await liczniki.odswiez(msg.guild, 'portfolio');
}

module.exports = { name: 'portfolio', prefix: 'pf', handle, okienko, events: { messageCreate, messageDelete } };
