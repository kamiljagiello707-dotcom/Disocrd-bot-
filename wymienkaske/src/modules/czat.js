// 🌊 Wymień Kaskę︲CZAT: automod (linki i @everyone od osób spoza ekipy znikają, a upomnienie samo się kasuje) i „Czat to nie rynek” co config.rynek.everyMin min.
// Przypomnienie leci tylko wtedy, gdy ktoś od poprzedniego coś napisał, a poprzednie znika – na czacie wisi najwyżej jedno. Czas siedzi w bazie, więc restart nic nie psuje.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');

const TX = config.texts;
const A = config.automod;
const CO_MS = config.rynek.everyMin * 60 * 1000;
const ZAPAS = 30 * 1000; // automat bota leci co minutę
// pilnujemy tylko kanałów, na których pisze każdy (na ticketach link do PayPala jest w porządku, a #legit-checki sprawdza lc.js)
const PILNOWANE = config.categories.flatMap((k) => k.channels).filter((c) => c.type === 'write' && c.key !== 'lc').map((c) => c.key);
const LINK = /https?:\/\/[^\s<>]+|(?:www\.|discord(?:app)?\.(?:gg|com\/invite)\/)[^\s<>]+/gi;

const dozwolony = (link) => {
  const host = link.replace(/^https?:\/\//i, '').split(/[/?#]/)[0].toLowerCase().replace(/^www\./, '');
  return A.allow.some((d) => host === d || host.endsWith(`.${d}`));
};
const powod = (tresc) => (A.everyone && /@(everyone|here)\b/.test(tresc) ? 'everyone' : A.links && (tresc.match(LINK) || []).some((l) => !dozwolony(l)) ? 'links' : null);

async function sprawdz(msg) {
  if (!msg.guild || msg.author?.bot || !msg.content) return;
  if (!PILNOWANE.some((k) => ids.channelId(msg.guild.id, k) === msg.channelId) || ids.isTeam(msg.member)) return;
  const co = powod(msg.content);
  if (!co) return;
  await msg.delete().catch(() => {});
  const upomnienie = await msg.channel.send(ui.info([ui.quote(ui.fill(TX.automod[co], { user: `<@${msg.author.id}>` }), ui.e('zakaz'))], { title: 'Uwaga', color: ui.KOLORY.err, footer: 'Czat', mentions: { users: [msg.author.id] } })).catch(() => null);
  if (upomnienie) setTimeout(() => upomnienie.delete().catch(() => {}), A.noticeSec * 1000).unref?.();
}
// dopisany później link też znika
const messageUpdate = (stara, nowa) => (nowa.partial || stara.content === nowa.content ? null : sprawdz(nowa));

async function tick(guild) {
  const ost = state.get(guild.id).settings.rynek; // { messageId, at }
  if (!CO_MS || (ost && Date.now() - ost.at < CO_MS - ZAPAS)) return;
  const id = ids.channelId(guild.id, 'chat');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) return;
  const [ostatnia] = [...((await ch.messages.fetch({ limit: 1 }).catch(() => null))?.values() || [])];
  if (!ostatnia || ostatnia.id === ost?.messageId) return; // cisza – nie ma komu przypominać
  const tx = TX.rynek;
  const msg = await ch.send(ui.panel({ title: tx.title, blocks: [ui.zaczepka({ body: tx.body, cta: ui.fill(tx.cta, { channel: ids.channelMention(guild.id, 'tickets', '#stwórz-ticket') }) }, 'zakaz')], footer: 'Informacja' }));
  await state.ustaw(guild.id, 'settings', 'rynek', { messageId: msg.id, at: Date.now() });
  const stara = ost && (await ch.messages.fetch(ost.messageId).catch(() => null));
  if (stara) await stara.delete().catch(() => {});
}

module.exports = { name: 'czat', tick, events: { messageCreate: sprawdz, messageUpdate }, powod };
