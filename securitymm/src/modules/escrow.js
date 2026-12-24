// 🛡️ SecurityMm™︲DEPOZYT (#depozyt i /depozyt): kto ile teraz trzyma, każda transakcja ze środkami i spory do rozstrzygnięcia. Odświeża się samo.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const T = require('../services/transakcje.js');
const { Deal } = require('../db/models');

const { e } = ui;
const TX = config.texts.escrow;
const NA_LISCIE = 20;
const zl = (gr) => ui.code(ui.zl(gr));

async function bloki(guild) {
  const [lista, spory] = await Promise.all([T.wDepozycie(guild.id), Deal.find({ guildId: guild.id, stage: { $in: Deal.AKTYWNE }, 'dispute.at': { $ne: null } }).sort({ 'dispute.at': 1 }).lean()]);
  if (!lista.length && !spory.length) return [ui.quote(TX.empty, e('tak'))];
  const osoby = new Map();
  for (const d of lista) osoby.set(d.mmId, [...(osoby.get(d.mmId) || []), d]);
  const kto = [...osoby.entries()].sort((a, b) => T.suma(b[1], 'amountGr') - T.suma(a[1], 'amountGr')).map(([id, jego]) => `> - ${id ? `<@${id}>` : '**Bez middlemana**'} - ${zl(T.suma(jego, 'amountGr'))}`);
  const wiersz = (d, od, ikona) => ui.wpis(`<#${d.channelId}>`, `${zl(d.amountGr)} - ${ui.ts(od)}`, e(ikona));
  const skrot = (x) => (x.length > NA_LISCIE ? [ui.li(`oraz ${ui.code(x.length - NA_LISCIE)}`)] : []);
  const zwykle = lista.filter((d) => !d.dispute?.at); // sporne są niżej, we własnym bloku
  return [
    lista.length ? [ui.row('Łącznie', zl(T.suma(lista, 'amountGr')), e('depozyt')), '', ...kto.slice(0, NA_LISCIE), ...skrot(kto)].join('\n') : null,
    zwykle.length ? 'sep' : null,
    zwykle.length ? [ui.sekcja(e('umowa'), 'Transakcje Ze Środkami'), ...zwykle.slice(0, NA_LISCIE).map((d) => wiersz(d, d.depositAt || d.stageAt, d.kind === 'swap' ? 'wymiana' : 'klodka')), ...skrot(zwykle)].join('\n') : null,
    spory.length && lista.length ? 'sep' : null,
    spory.length ? [ui.sekcja(e('waga'), 'Spory'), ...spory.slice(0, NA_LISCIE).map((d) => wiersz(d, d.dispute.at, 'uwaga')), ...skrot(spory)].join('\n') : null,
  ].filter(Boolean);
}
registry.register('escrow', async (guild) => ui.panel({ title: TX.title, blocks: [ui.quote(TX.body, e('klodka')), 'sep', ...(await bloki(guild))], banner: 'escrow' }));
const widok = async (guild) => ui.panel({ title: TX.title, blocks: await bloki(guild), ephemeral: true });

const ostatnio = new Map();
async function tick(guild) {
  if (Date.now() - (ostatnio.get(guild.id) || 0) < 10 * 60 * 1000) return;
  ostatnio.set(guild.id, Date.now());
  await registry.refresh(guild, 'escrow');
}

module.exports = { name: 'depozyt', tick, widok };
