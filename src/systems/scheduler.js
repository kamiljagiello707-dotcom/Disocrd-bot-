// Zadania cykliczne (co 30 s): Happy Hour, raport dzienny, eventy, polowanie, terminy zadań, status bota
const { getConfig } = require('../database/guildConfig');
const { updateActivity } = require('./profile');

let running = false;
let ticks = 0;

async function runGuild(guild) {
  const cfg = await getConfig(guild.id, { fresh: true });
  const jobs = [
    ['happyHour', () => require('./happyHour').tick(guild, cfg)],
    ['dailyReport', () => require('./dailyReport').tick(guild, cfg)],
    ['events', () => require('./events').tick(guild, cfg)],
    ['hunt', () => require('./hunt').tick(guild, cfg)],
    ['tasks', () => require('./tasks').tick(guild, cfg)],
  ];
  for (const [name, job] of jobs) {
    try {
      await job();
    } catch (e) {
      console.error(`Harmonogram ${name} (${guild.name}):`, e.message);
    }
  }
}

async function tick(client) {
  if (running) return; // poprzedni przebieg jeszcze trwa
  running = true;
  try {
    for (const guild of client.guilds.cache.values()) await runGuild(guild);
    if (ticks++ % 20 === 0) updateActivity(client); // co ~10 min
  } finally {
    running = false;
  }
}

function startScheduler(client, intervalMs = 30_000) {
  tick(client).catch((e) => console.error('Harmonogram:', e));
  return setInterval(() => tick(client).catch((e) => console.error('Harmonogram:', e)), intervalMs);
}

module.exports = { startScheduler, tick, runGuild };
