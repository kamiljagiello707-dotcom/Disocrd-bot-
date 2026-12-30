const fs = require('fs');
const path = require('path');
const { createHash } = require('crypto');
const config = require('../config.js');
const state = require('../state.js');
const ui = require('../style/ui.js');

const builders = {};
const poWyslaniu = {};
function register(klucz, build, po) {
  builders[klucz] = build;
  if (po) poWyslaniu[klucz] = po;
}
const dokoncz = async (klucz, msg) => {
  await poWyslaniu[klucz]?.(msg).catch((e) => console.error(`⚠️ Panel ${klucz}:`, e.message));
  return msg;
};
const builder = (klucz) => builders[klucz] || null;

const BANERY = path.join(__dirname, '..', '..', 'assets', 'banery');
function odciskBanerow() {
  const h = createHash('sha1').update(JSON.stringify(config.banners));
  for (const f of fs.existsSync(BANERY) ? fs.readdirSync(BANERY).sort() : []) h.update(f).update(fs.readFileSync(path.join(BANERY, f)));
  return h.digest('hex').slice(0, 12);
}
const zapamietajBanery = (guildId) => state.ustaw(guildId, 'settings', 'banners', odciskBanerow());

async function sendPanel(channel, klucz) {
  const guildId = channel.guild.id;
  const zapis = state.get(guildId).panels[klucz];
  const payload = await builder(klucz)(channel.guild);
  if (zapis?.channelId === channel.id) {
    const stara = await channel.messages.fetch(zapis.messageId).catch(() => null);
    if (stara) {
      const ok = await stara.edit({ ...payload, attachments: [] }).then(() => true, (e) => (e.code === 10008 ? false : Promise.reject(e)));
      if (ok) return dokoncz(klucz, stara);
    }
  } else if (zapis) {
    const ch = await channel.guild.channels.fetch(zapis.channelId).catch(() => null);
    const msg = ch && (await ch.messages.fetch(zapis.messageId).catch(() => null));
    if (msg) await msg.delete().catch(() => {});
  }
  const msg = await channel.send(payload);
  await state.ustaw(guildId, 'panels', klucz, { channelId: channel.id, messageId: msg.id });
  return dokoncz(klucz, msg);
}

async function sprzatnij(guild) {
  for (const [klucz, zapis] of Object.entries(state.get(guild.id).panels)) {
    if (builder(klucz)) continue;
    const ch = await guild.channels.fetch(zapis.channelId).catch(() => null);
    const msg = ch && (await ch.messages.fetch(zapis.messageId).catch(() => null));
    if (msg) await msg.delete().catch(() => {});
    await state.usun(guild.id, 'panels', klucz);
  }
}

async function refresh(guild, klucz, zPlikami = false) {
  const zapis = guild && state.get(guild.id).panels[klucz];
  if (!zapis || !builder(klucz)) return false;
  const ch = await guild.channels.fetch(zapis.channelId).catch((e) => (e.status === 404 || e.code === 10003 ? 'brak' : null));
  const msg = ch && ch !== 'brak' ? await ch.messages.fetch(zapis.messageId).catch((e) => (e.status === 404 || e.code === 10008 ? 'brak' : null)) : null;
  if (ch === 'brak' || msg === 'brak') {
    await state.usun(guild.id, 'panels', klucz);
    console.log(`🧹 Panel ${klucz}: kanał albo wiadomość usunięte – wpis wyczyszczony (wyślij go znowu przez /setup).`);
    return false;
  }
  if (!msg) return null;
  const payload = await builder(klucz)(guild);
  return (zPlikami ? msg.edit({ ...payload, attachments: [] }) : ui.edytuj(msg, payload)).then(() => true, async (e) => {
    if (e.code === 10008) {
      await state.usun(guild.id, 'panels', klucz);
      return false;
    }
    console.error(`⚠️ Panel ${klucz}:`, e.message);
    return null;
  });
}

async function refreshAll(client, tylko) {
  let n = 0;
  const odcisk = tylko ? null : odciskBanerow();
  for (const gid of state.guildIds()) {
    const guild = client.guilds.cache.get(gid) || (await client.guilds.fetch(gid).catch(() => null));
    if (!guild) continue;
    const klucze = Object.keys(state.get(gid).panels).filter((k) => !tylko || tylko === k);
    const noweBanery = Boolean(odcisk && klucze.length && state.get(gid).settings.banners !== odcisk);
    let wszystkie = true;
    for (const klucz of klucze) {
      const r = await refresh(guild, klucz, noweBanery).catch(() => null);
      if (r) n += 1;
      if (r === null) wszystkie = false;
    }
    if (noweBanery && wszystkie) await state.ustaw(gid, 'settings', 'banners', odcisk);
  }
  return n;
}

async function reset(interaction, klucz) {
  if (!builder(klucz) || !interaction.message || interaction.message.flags?.has?.(64)) return;
  await ui.edytuj(interaction.message, await builder(klucz)(interaction.guild)).catch(() => {});
}

const czeka = new Map();
function refreshSoon(guild, klucz, ms = 5000) {
  const id = `${guild?.id}:${klucz}`;
  if (!guild || czeka.has(id)) return;
  const t = setTimeout(() => {
    czeka.delete(id);
    refresh(guild, klucz).catch(() => {});
  }, ms);
  t.unref?.();
  czeka.set(id, t);
}

module.exports = { register, builder, sendPanel, sprzatnij, refresh, refreshAll, refreshSoon, reset, zapamietajBanery };
