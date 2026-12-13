// Opis bota (emotki logo WinterCode + nazwa + link) i status „Ogląda X osób na serwerze!”
const path = require('path');
const { ActivityType } = require('discord.js');
const { profile, activity } = require('../config/bot');

async function setupProfile(client) {
  if (!profile?.enabled) return;
  const guild = client.guilds.cache.get(process.env.GUILD_ID) || client.guilds.cache.first();
  if (!guild) return console.warn('Opis bota: bot nie jest na żadnym serwerze, nie mam gdzie wgrać emotek');

  const tags = [];
  try {
    const existing = await guild.emojis.fetch();
    for (const e of profile.emojis) {
      let emoji = existing.find((x) => x.name === e.name);
      if (!emoji) {
        emoji = await guild.emojis.create({ attachment: path.join(__dirname, '..', '..', e.file), name: e.name, reason: `Logo do opisu bota ${profile.name}` });
        console.log(`Opis bota: wgrano emotkę :${e.name}: na serwer ${guild.name}`);
      }
      tags.push(`<:${emoji.name}:${emoji.id}>`);
    }
  } catch (e) {
    if (e.code === 50013) console.error('Opis bota: brak uprawnienia „Zarządzanie wyrażeniami” – nadaj je roli bota, żeby wgrał emotki');
    else if (e.code === 30008) console.error('Opis bota: serwer ma pełny limit emotek – zwolnij miejsce na emotki');
    else console.error('Opis bota: nie udało się wgrać emotek:', e.message);
    return;
  }

  const description = `${tags[0]} **${profile.name}**\n${tags[1]} **${profile.link}**`;
  console.log(`──── Opis bota (do wklejenia) ────\n${description}\n──────────────────────────────────`);
  if (tags.length > 2) console.log(`Pozostałe emotki: ${tags.slice(2).join(' ')}`);
  try {
    await client.application.fetch();
    if (client.application.description !== description) {
      await client.application.edit({ description });
      console.log('Opis bota ustawiony');
    }
  } catch (e) {
    console.error('Opis bota: nie udało się ustawić opisu (wklej go ręcznie w Developer Portal → General Information → Description):', e.message);
  }
}

function updateActivity(client) {
  const guild = client.guilds.cache.get(process.env.GUILD_ID) || client.guilds.cache.first();
  const members = guild?.memberCount ?? client.guilds.cache.reduce((s, g) => s + g.memberCount, 0);
  const text = activity.replace('{members}', members);
  client.user.setActivity(text, { type: ActivityType.Watching });
}

module.exports = { setupProfile, updateActivity };
