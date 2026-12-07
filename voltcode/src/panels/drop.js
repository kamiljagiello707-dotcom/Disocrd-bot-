// ⚡ VoltCode ▸ DROP – kto pierwszy kliknie „Odbierz”, ten zgarnia kod rabatowy (albo własną nagrodę).
// Kończy się sam po czasie albo gdy nagrody się skończą (też po restarcie). Opcjonalnie auto-drop co X–Y h.
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const S = require('../settings.js');
const codes = require('../codes.js');
const { log } = require('../logs.js');

const T = () => config.texts.drop;
const D = () => db.load('drops');
const zapisz = () => db.save('drops');
const koniec = (d) => d.ended || d.winners.length >= d.amount || ui.now() >= d.endAt;

function buildDrop(d) {
  const ok = koniec(d);
  const lead = !ok ? T().lead : d.winners.length ? ui.fill(T().ended, { lista: d.winners.map((w) => `<@${w.u}>`).join(', ') }) : T().nobody;
  return ui.panel({
    title: `Drop #${d.id}`,
    section: 'Drop',
    lead,
    blocks: [
      [
        ui.row(ui.e('gift'), 'Nagroda', ui.code(d.prize)),
        ui.row(ui.e('box'), 'Zostało', ui.code(`${Math.max(0, d.amount - d.winners.length)}/${d.amount}`)),
        ui.row(ui.e('clock'), ok ? 'Zakończony' : 'Koniec', ui.ts(ok ? d.endedAt || d.endAt : d.endAt, 'R')),
      ].join('\n'),
    ],
    rows: [ui.buttons(ui.button(`dr:claim:${d.id}`, ok ? 'Drop zakończony' : 'Odbierz!', ui.e('gift'), 'green', ok))],
    banner: 'drop',
    footer: 'Drop',
  });
}

async function startDrop(guild, { proc = 10, nagroda = '', ilosc = 1, minut = 30, kanal = null, auto = false, by = null } = {}) {
  const ch = kanal || (await guild.channels.fetch(ids.channelId('drops') || '0').catch(() => null));
  if (!ch) return null;
  const s = D();
  s.counter += 1;
  const d = {
    id: s.counter,
    guildId: guild.id,
    channelId: ch.id,
    type: nagroda ? 'tekst' : 'kod',
    prize: nagroda ? String(nagroda).slice(0, 80) : `Kod −${proc}% na zakupy`,
    proc,
    amount: Math.max(1, Math.min(20, ilosc)),
    endAt: ui.now() + Math.max(1, Math.min(1440, minut)) * 60,
    winners: [],
    auto,
    by,
  };
  const msg = await ch.send(buildDrop(d)).catch((e) => console.error('⚠️ Drop:', e.message));
  if (!msg) return null;
  d.messageId = msg.id;
  s.active[d.id] = d;
  zapisz();
  await log(guild, 'Nowy Drop', [ui.row(ui.e('gift'), 'Nagroda', ui.code(d.prize)), ui.row(ui.e('box'), 'Sztuk', ui.code(d.amount)), ui.row(ui.e('user'), 'Kto', by ? `<@${by}>` : ui.code('auto-drop'))]);
  return d;
}

async function odswiez(client, d) {
  const ch = await client.channels.fetch(d.channelId).catch(() => null);
  const msg = ch && (await ch.messages.fetch(d.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(buildDrop(d))).catch(() => {});
}
async function zakoncz(client, d) {
  if (d.ended) return;
  Object.assign(d, { ended: true, endedAt: ui.now() });
  zapisz();
  await odswiez(client, d);
}

async function handle(interaction) {
  const [, akcja, id] = interaction.customId.split(':');
  if (akcja !== 'claim') return null;
  const d = D().active[id];
  if (!d || koniec(d)) return interaction.reply(ui.notice(T().over, 'warn'));
  if (d.winners.some((w) => w.u === interaction.user.id)) return interaction.reply(ui.notice(T().already, 'info'));
  const wpis = { u: interaction.user.id, at: ui.now() };
  if (d.type === 'kod') wpis.kod = codes.generuj({ prefix: 'DROP', proc: d.proc, dni: config.drop.codeDays, owner: interaction.user.id, opis: `drop #${d.id}` }).kod;
  d.winners.push(wpis);
  if (d.winners.length >= d.amount) Object.assign(d, { ended: true, endedAt: ui.now() });
  zapisz();
  const nagroda = wpis.kod ? `Twój kod: ${ui.code(wpis.kod)} (${ui.code(`−${d.proc}%`)}, ważny ${ui.code(`${config.drop.codeDays} dni`)}) – wpisz go w formularzu zakupu.` : `Wygrałeś: ${ui.code(d.prize)} – odbierz na tickecie.`;
  await interaction.reply(ui.notice(ui.fill(T().won, { nagroda }), 'ok'));
  interaction.user.send(ui.panel({ title: `Drop #${d.id}`, section: 'Drop', lead: ui.fill(T().won, { nagroda }), footer: 'Drop' })).catch(() => {});
  await odswiez(interaction.client, d);
  return log(interaction.guild, 'Drop Odebrany', [ui.row(ui.e('user'), 'Kto', `<@${interaction.user.id}>`), ui.row(ui.e('gift'), 'Nagroda', ui.code(wpis.kod || d.prize))]);
}

// co minutę: koniec dropów po czasie, sprzątanie po tygodniu, auto-drop
async function tick(client) {
  const s = D();
  for (const d of Object.values(s.active)) {
    if (!d.ended && koniec(d)) await zakoncz(client, d);
    if (d.ended && ui.now() - (d.endedAt || d.endAt) > 7 * 86400) delete s.active[d.id];
  }
  const a = config.drop.auto;
  if (!S.autoDrop()) return zapisz();
  const losuj = () => ui.now() + Math.round((a.everyHours[0] + Math.random() * (a.everyHours[1] - a.everyHours[0])) * 3600);
  if (!s.next) s.next = losuj();
  if (ui.now() >= s.next) {
    s.next = losuj();
    const g = client.guilds.cache.get(config.guildId) || client.guilds.cache.first();
    if (g) await startDrop(g, { proc: a.percent, ilosc: a.amount, minut: a.minutes, auto: true });
  }
  zapisz();
}

const aktywne = () => Object.values(D().active).filter((d) => !koniec(d));

module.exports = { buildDrop, startDrop, zakoncz, handle, tick, aktywne };
