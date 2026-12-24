// 🛡️ SecurityMm™︲NASI MIDDLEMANI (#nasi-middlemani): oficjalna lista osób, które prowadzą transakcje – rangami, z liczbą zakończonych transakcji
// i dyżurem. Bot bierze ją z ról, więc po awansie, odejściu albo wyjściu z serwera panel poprawia się sam. „Sprawdź Osobę” jest w check.js.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { ranga, nazwa } = require('./team.js');
const { Deal } = require('../db/models');

const { e } = ui;
const TX = config.texts.kadra;
const POKAZ = config.team.shown;
const MAX_ZNAKOW = 2800; // reszta miejsca jest na nagłówek, zaczepkę i stopkę

// { id osoby: liczba zakończonych transakcji }
async function zakonczone(guildId) {
  const lista = await Deal.aggregate([{ $match: { guildId, stage: 'done', mmId: { $ne: null } } }, { $group: { _id: '$mmId', ile: { $sum: 1 } } }]);
  return Object.fromEntries(lista.map((x) => [x._id, x.ile]));
}

registry.register('kadra', async (guild) => {
  const ile = await zakonczone(guild.id);
  const osoby = [...guild.members.cache.values()].filter((m) => !m.user.bot);
  const linie = [];
  let znaki = 0;
  let reszta = 0;
  for (const klucz of POKAZ) {
    const grupa = osoby.filter((m) => ranga(m) === klucz).sort((a, b) => (ile[b.id] || 0) - (ile[a.id] || 0) || a.id.localeCompare(b.id));
    if (!grupa.length) continue;
    const naglowek = `${linie.length ? '\n' : ''}${ui.sekcja(e(config.team.mm.includes(klucz) ? 'middleman' : 'korona'), nazwa(klucz))}`;
    linie.push(naglowek);
    znaki += naglowek.length;
    for (const m of grupa) {
      const dopiski = [ile[m.id] ? ui.code(ui.odm(ile[m.id], 'transakcja', 'transakcje', 'transakcji')) : null, ids.maRole(m, ['duty']) ? `${ui.S(e('dyzur'))}**na dyżurze**` : null].filter(Boolean);
      const l = `> - ${[`<@${m.id}>`, ...dopiski].join(' - ')}`;
      if (znaki + l.length > MAX_ZNAKOW) {
        reszta += 1;
        continue;
      }
      linie.push(l);
      znaki += l.length + 1;
    }
  }
  if (reszta) linie.push(ui.li(`oraz ${ui.code(ui.odm(reszta, 'osoba', 'osoby', 'osób'))}`));
  return ui.panel({
    title: TX.title,
    blocks: [ui.quote(TX.body, e('tarcza')), 'sep', linie.length ? linie.join('\n') : ui.quote(TX.empty, e('kadra')), 'sep', ui.cta(TX.cta)],
    rows: [ui.buttons(ui.button('sp:start', TX.button, e('lupa')))],
    banner: 'kadra',
  });
});

// zmiana składu albo dyżuru → świeża lista
const klucze = [...POKAZ, 'duty'];
async function guildMemberUpdate(stary, nowy) {
  if (stary.partial || klucze.some((k) => ids.maRole(stary, [k]) !== ids.maRole(nowy, [k]))) registry.refreshSoon(nowy.guild, 'kadra');
}
async function guildMemberRemove(member) {
  if (ranga(member)) registry.refreshSoon(member.guild, 'kadra');
}

module.exports = { name: 'nasi middlemani', events: { guildMemberUpdate, guildMemberRemove } };
