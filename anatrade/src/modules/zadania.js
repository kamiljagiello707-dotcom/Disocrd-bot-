// 💧 Anatrade™︲ZADANIA (#zadania): administracja dodaje zadanie dla wybranych osób albo całego zespołu (Panel Admina → Zadania i /zadanie),
// ekipa klika „Zrobione”. Przed terminem bot przypomina na PV. „Moje Zadania” pokazuje, co jest do zrobienia.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const { Task } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const H = 60 * 60 * 1000;
const PRZYPOMNIJ = 12 * H; // tyle przed terminem leci przypomnienie (przy krótszych zadaniach – w połowie czasu)
const MAX_DNI = 60;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const dlaKogo = (z) => (z.userIds.length ? z.userIds.map((id) => `<@${id}>`).join(' ') : ui.code('Cały Zespół'));
const moje = (guildId, userId) => Task.find({ guildId, status: 'open', $or: [{ userIds: userId }, { userIds: { $size: 0 } }] }).sort({ dueAt: 1, createdAt: 1 }).limit(25).lean();

registry.register('tasks', async () => {
  const tx = config.texts.tasks;
  return ui.staly({ title: tx.title, blocks: [ui.zaczepka(tx, 'zadanie')], rows: [ui.buttons(ui.button('zd:moje', 'Moje Zadania', e('zadanie')))], banner: 'tasks', footer: 'Zadania' });
});

// ───────────── KARTA ─────────────
const STAN = { open: 'Zadanie', done: 'Zadanie Zrobione', cancelled: 'Zadanie Anulowane' };
const linie = (txt, ikona) => txt.split('\n').filter((l) => l.trim()).map((l) => ui.quote(l, ikona)).join('\n');
function karta(guild, z) {
  const otwarte = z.status === 'open';
  const role = z.userIds.length ? [] : config.team.kadra.map((k) => ids.roleId(guild.id, k)).filter(Boolean);
  return ui.panel({
    title: STAN[z.status],
    blocks: [[ui.linia(e('zadanie'), `**${z.title}**`), z.text ? `${linie(z.text, e('strzalki'))}\n` : '', ui.row('Dla', dlaKogo(z), e('osoby')), otwarte && z.dueAt ? ui.row('Termin', ui.ts(z.dueAt), e('zegar')) : null, z.doneBy ? ui.row('Zrobione Przez', `<@${z.doneBy}>`, e('tak')) : null].filter((x) => x !== null).join('\n')],
    rows: otwarte ? [ui.buttons(ui.button(`zd:done:${z.code}`, 'Zrobione', e('tak')))] : [],
    footer: `Zadanie ${z.code}`,
    ...(otwarte ? { top: [...role.map((r) => `<@&${r}>`), ...z.userIds.map((u) => `<@${u}>`)].join(' ') || undefined, mentions: { users: z.userIds, roles: role } } : {}),
  });
}
async function odswiez(guild, z) {
  const ch = z.channelId && (await guild.channels.fetch(z.channelId).catch(() => null));
  const msg = ch && z.messageId && (await ch.messages.fetch(z.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(karta(guild, z))).catch((err) => console.error('⚠️ Karta zadania:', err.message));
}

// → { z } albo { stop }
async function dodaj(guild, { title, text = '', userIds = [], czas = '' }, byId) {
  const ms = czas ? ui.czas(czas) : 0;
  if (czas && !ms) return { stop: `**Czas** wpisz tak: ${ui.code('24h')} albo ${ui.code('3d')}.` };
  if (ms > MAX_DNI * 24 * H) return { stop: `**Termin** może być najdalej za ${ui.code(ui.odm(MAX_DNI, 'dzień', 'dni', 'dni'))}.` };
  const id = ids.channelId(guild.id, 'tasks');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) return { stop: config.texts.errors.notSetup };
  for (const uid of userIds) if (!ids.isTeam(await guild.members.fetch(uid).catch(() => null))) return { stop: `<@${uid}> **nie jest** w naszym __zespole__.` };
  const z = await Task.create({ guildId: guild.id, code: ui.kodDuzy(6), title: ui.clean(title).slice(0, 100), text: String(text).trim().slice(0, 1000), userIds, dueAt: ms ? new Date(Date.now() + ms) : null, createdBy: byId, channelId: ch.id });
  try {
    z.messageId = (await ch.send(karta(guild, z))).id;
    await z.save();
  } catch (err) {
    await Task.deleteOne({ _id: z._id });
    throw err;
  }
  sticky.poWiadomosci(ch, 'tasks');
  await log(guild, 'team', 'Nowe Zadanie', [ui.row('Zadanie', ui.code(z.title), e('zadanie')), ui.row('Dla', dlaKogo(z), e('osoby')), z.dueAt ? ui.row('Termin', ui.ts(z.dueAt, 'f'), e('zegar')) : null, ui.row('Dodaje', `<@${byId}>`, e('korona'))]);
  return { z };
}
// zrobione albo anulowane (atomowo – dwie osoby naraz nie skończą go dwa razy)
async function zamknij(guild, code, dane) {
  const z = await Task.findOneAndUpdate({ guildId: guild.id, code, status: 'open' }, dane, { new: true }).lean();
  if (!z) return null;
  await odswiez(guild, z);
  await log(guild, 'team', STAN[z.status], [ui.row('Zadanie', ui.code(z.title), e('zadanie')), ui.row('Dla', dlaKogo(z), e('osoby')), z.doneBy ? ui.row('Zrobione Przez', `<@${z.doneBy}>`, e('tak')) : null]);
  return z;
}
async function zrobione(i, code) {
  const z = await Task.findOne({ guildId: i.guildId, code }).lean();
  if (!z || z.status !== 'open') return ODP('To zadanie jest już **zamknięte**.', 'info');
  if (!ids.isAdmin(i.member) && !(z.userIds.length ? z.userIds.includes(i.user.id) : ids.isTeam(i.member))) return ODP('To zadanie jest dla **kogoś** __innego__.', 'err');
  const po = await zamknij(i.guild, code, { status: 'done', doneBy: i.user.id, doneAt: new Date() });
  if (!po) return ODP('To zadanie jest już **zamknięte**.', 'info');
  if (po.createdBy !== i.user.id) {
    const szef = await i.client.users.fetch(po.createdBy).catch(() => null);
    await szef?.send(ui.panel({ title: 'Zadanie Zrobione', small: true, blocks: [[ui.row('Zadanie', ui.code(po.title), e('zadanie')), ui.row('Zrobione Przez', `<@${i.user.id}>`, e('tak'))].join('\n')], footer: 'Zadania' })).catch(() => {});
  }
  return ODP('**Dobra robota!** Zadanie jest __zrobione__.');
}

// ───────────── WIDOKI ─────────────
const wiersz = (z, zKim) => ui.li(`**${z.title}**${zKim ? ` - ${dlaKogo(z)}` : ''}${z.dueAt ? ` - ${ui.ts(z.dueAt)}` : ''}`, e('zadanie'));
const opcje = (lista) => lista.map((z) => ({ label: ui.tnij(z.title, 90), value: z.code, emoji: e('zadanie') }));
async function widokMoje(i) {
  const lista = await moje(i.guildId, i.user.id);
  return ui.panel({
    title: 'Moje Zadania',
    blocks: [lista.length ? lista.map((z) => wiersz(z)).join('\n') : ui.quote('**Wszystko** jest już __zrobione__!', e('tak'))],
    rows: lista.length ? [ui.select('zd:doneS', 'Wybierz zadanie, które jest zrobione...', opcje(lista))] : [],
    ephemeral: true,
    footer: 'Zadania',
  });
}
// Panel Admina → Zadania
async function widok(guild) {
  const lista = await Task.find({ guildId: guild.id, status: 'open' }).sort({ dueAt: 1, createdAt: 1 }).limit(25).lean();
  return ui.panel({
    title: 'Zadania',
    blocks: [lista.length ? lista.map((z) => wiersz(z, true)).join('\n') : ui.quote('**Nie ma** teraz żadnego __zadania__.', e('info'))],
    rows: [lista.length ? ui.select('zd:del', 'Wybierz zadanie do anulowania...', opcje(lista)) : null, ui.buttons(ui.button('zd:new', 'Nowe Zadanie', e('plus')))],
    ephemeral: true,
    footer: 'Zadania',
  });
}
const okienko = () =>
  ui.modal('zd:newM', 'Nowe Zadanie', [
    { id: 'title', label: 'Co Jest Do Zrobienia?', placeholder: 'np. Wrzucić nowy regulamin', max: 100 },
    { id: 'text', label: 'Szczegóły (Opcjonalnie)', placeholder: 'np. co dokładnie zrobić i gdzie', style: 'paragraph', required: false, max: 1000 },
    { id: 'kto', label: 'Dla Kogo?', description: 'Puste = cały zespół', type: 'user', required: false, maxValues: 10 },
    { id: 'czas', label: 'Ile Czasu? (Opcjonalnie)', placeholder: 'np. 24h albo 3d', required: false, max: 12 },
  ]);
const poDodaniu = (w) => (w.stop ? ODP(w.stop, 'err') : ODP(`**Zadanie** jest już na <#${w.z.channelId}>.`));

async function handle(i) {
  const [, akcja, code] = i.customId.split(':');
  if (akcja === 'moje' || akcja === 'done' || akcja === 'doneS') {
    if (!ids.isTeam(i.member)) return i.reply(ODP(config.texts.errors.noTeam, 'err'));
    if (akcja === 'moje') return i.reply(await widokMoje(i));
    if (akcja === 'done') {
      await i.deferReply({ flags: ui.EPH });
      return i.editReply(ui.forEdit(await zrobione(i, code)));
    }
    await i.deferUpdate();
    const odp = await zrobione(i, i.values[0]);
    await i.editReply(ui.forEdit(await widokMoje(i)));
    return i.followUp(odp);
  }
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'new') return i.showModal(okienko());
  if (akcja === 'newM') {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forEdit(poDodaniu(await dodaj(i.guild, { title: ui.wartosc(i, 'title'), text: ui.wartosc(i, 'text'), userIds: ui.osoby(i, 'kto'), czas: ui.wartosc(i, 'czas') }, i.user.id))));
  }
  if (akcja === 'del') {
    await i.deferUpdate();
    const z = await zamknij(i.guild, i.values[0], { status: 'cancelled' });
    await i.editReply(ui.forEdit(await widok(i.guild)));
    return i.followUp(z ? ODP('**Zadanie** jest już __anulowane__.') : ODP('To zadanie jest już **zamknięte**.', 'info'));
  }
  return null;
}

// raz przed terminem: przypomnienie na PV (zadanie dla całego zespołu – na kanale)
async function tick(guild) {
  const teraz = Date.now();
  for (const z of await Task.find({ guildId: guild.id, status: 'open', remindedAt: null, dueAt: { $ne: null, $lte: new Date(teraz + PRZYPOMNIJ) } }).lean()) {
    if (teraz < z.dueAt - Math.min(PRZYPOMNIJ, (z.dueAt - z.createdAt) / 2)) continue;
    const r = await Task.updateOne({ _id: z._id, remindedAt: null }, { remindedAt: new Date() });
    if (!r.modifiedCount) continue;
    const tresc = [ui.row('Zadanie', ui.code(z.title), e('zadanie')), ui.row('Termin', ui.ts(z.dueAt), e('zegar'))].join('\n');
    for (const uid of z.userIds) await (await guild.client.users.fetch(uid).catch(() => null))?.send(ui.panel({ title: 'Przypomnienie', small: true, blocks: [tresc], footer: 'Zadania' })).catch(() => {});
    if (z.userIds.length) continue;
    const ch = await guild.channels.fetch(z.channelId).catch(() => null);
    if (!ch) continue;
    await ch.send(ui.info([tresc], { title: 'Przypomnienie', footer: 'Zadania' })).catch(() => {});
    sticky.poWiadomosci(ch, 'tasks');
  }
}
async function messageCreate(msg) {
  if (msg.guild && !msg.author.bot && msg.channelId === ids.channelId(msg.guild.id, 'tasks')) sticky.poWiadomosci(msg.channel, 'tasks');
}

module.exports = { name: 'zadania', prefix: 'zd', handle, tick, events: { messageCreate }, dodaj, poDodaniu, widok };
