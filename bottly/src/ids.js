// Skróty: ids.kanal(guild, 'tickety') → kanał albo null.
const { PermissionFlagsBits } = require('discord.js');
const state = require('./state');

const kanalId = (guild, klucz) => state.get(guild.id).kanaly[klucz] || null;
const kanal = (guild, klucz) => {
  const id = kanalId(guild, klucz);
  return id ? guild.channels.cache.get(id) || null : null;
};
const rolaId = (guild, klucz) => state.get(guild.id).role[klucz] || null;
const rola = (guild, klucz) => {
  const id = rolaId(guild, klucz);
  return id ? guild.roles.cache.get(id) || null : null;
};
const kategoriaId = (guild, klucz) => state.get(guild.id).kategorie[klucz] || null;

/** Obsługa = rola Obsługa albo Administrator. */
function czyObsluga(member) {
  if (!member) return false;
  if (member.permissions?.has?.(PermissionFlagsBits.Administrator)) return true;
  const id = rolaId(member.guild, 'obsluga');
  return !!(id && member.roles?.cache?.has(id));
}

const czyAdmin = (member) => !!member?.permissions?.has?.(PermissionFlagsBits.Administrator);

module.exports = { kanal, kanalId, rola, rolaId, kategoriaId, czyObsluga, czyAdmin };
