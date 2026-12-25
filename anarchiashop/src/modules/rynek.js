// ⚔️ AnarchiaShop︲CZAT TO NIE RYNEK: co config.rynek.everyMin min przypomnienie na #czat – tylko gdy ktoś coś napisał od poprzedniego.
// Poprzednie przypomnienie znika, więc na czacie zawsze wisi najwyżej jedno. Wszystko z bazy, więc działa też po restarcie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');

const TX = config.texts.rynek;
const CO_MS = config.rynek.everyMin * 60 * 1000;

async function tick(guild) {
  const ost = state.get(guild.id).settings.rynek; // { messageId, at }
  if (!CO_MS || (ost && Date.now() - ost.at < CO_MS)) return;
  const id = ids.channelId(guild.id, 'chat');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch?.lastMessageId || ch.lastMessageId === ost?.messageId) return; // od ostatniego przypomnienia nikt nic nie napisał
  const msg = await ch.send(ui.panel({ title: TX.title, blocks: [ui.zaczepka({ body: TX.body, cta: ui.fill(TX.cta, { channel: ids.channelMention(guild.id, 'tickets', '#stwórz-ticketa') }) }, 'zakaz')], banner: 'rynek', footer: TX.title }));
  await state.ustaw(guild.id, 'settings', 'rynek', { messageId: msg.id, at: Date.now() });
  const stara = ost && (await ch.messages.fetch(ost.messageId).catch(() => null));
  if (stara) await stara.delete().catch(() => {});
}

module.exports = { name: 'czat to nie rynek', tick };
