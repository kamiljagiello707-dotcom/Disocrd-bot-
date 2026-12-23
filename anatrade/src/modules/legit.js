// 🧨 Anatrade™︲CZY LEGIT (#czy-legit): dwa przyciski z licznikami. „Legit” to jeden klik, „Nie Legit” wymaga powodu i dowodu
// (administracja dostaje go w logach i może usunąć głos bez pokrycia). Jedna osoba = jeden głos, można go zmienić.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const liczniki = require('../services/liczniki.js');
const proofy = require('../services/proofy.js');
const { LegitVote } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj, 'Czy Legit');
const ile = (guildId, vote) => LegitVote.countDocuments({ guildId, vote });

registry.register('legit', async (guild) => {
  const tx = config.texts.legit;
  const [tak, nie] = await Promise.all([ile(guild.id, 'tak'), ile(guild.id, 'nie')]);
  return ui.panel({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'legit')],
    rows: [ui.buttons(ui.button('lg:tak', `Legit (${tak})`, e('tak')), ui.button('lg:nie', `Nie Legit (${nie})`, e('nie')))],
    banner: 'legit',
    footer: 'Czy Legit',
  });
});
async function odswiez(guild) {
  registry.refreshSoon(guild, 'legit', 2000);
  await liczniki.odswiez(guild, 'legit');
}
// → poprzedni głos tej osoby (null = głosuje pierwszy raz)
const glosuj = (guildId, userId, dane) => LegitVote.findOneAndUpdate({ guildId, userId }, dane, { upsert: true, runValidators: true }).lean();

async function handle(i) {
  const [, akcja, userId] = i.customId.split(':');
  const moj = { guildId: i.guildId, userId: i.user.id };
  if (akcja === 'tak') {
    const stary = await glosuj(i.guildId, i.user.id, { vote: 'tak', reason: '', proofs: [] });
    if (stary?.vote === 'tak') return i.reply(ODP('**Twój głos** już jest __policzony__. Dzięki!', 'info'));
    await i.reply(ODP('**Dzięki!** Twój głos to dla nas __mega wsparcie__!'));
    return odswiez(i.guild);
  }
  if (akcja === 'nie') {
    if (ids.maRole(i.member, ['blacklisted', 'scammer'])) return i.reply(ODP(config.texts.errors.blacklisted, 'err'));
    if (await LegitVote.exists({ ...moj, vote: 'nie' })) return i.reply(ODP('**Twój głos** już jest __policzony__.', 'info'));
    return i.showModal(
      ui.modal('lg:nieM', 'Nie Legit', [
        { id: 'powod', label: 'Co Się Stało?', style: 'paragraph', placeholder: 'np. nie doszła mi kaska z zamówienia', min: 10, max: 500 },
        { id: 'dowody', label: 'Dowód', type: 'file', maxValues: 5 },
      ]),
    );
  }
  if (akcja === 'nieM') {
    const powod = ui.clean(ui.wartosc(i, 'powod'));
    const pliki = ui.pliki(i, 'dowody');
    if (!powod || !pliki.length) return i.reply(ODP('**Dodaj** powód i __dowód__.', 'err'));
    await i.deferReply({ flags: ui.EPH });
    const wiersze = [ui.row('Osoba', kto(i.user), e('osoba')), ui.row('Co Się Stało', ui.code(powod), e('info'))];
    const proofs = await proofy.zapisz(i.guild, 'Głos „Nie Legit”', wiersze, pliki, { user: i.user });
    await glosuj(i.guildId, i.user.id, { vote: 'nie', reason: powod, proofs });
    await log(i.guild, 'ogolne', 'Głos „Nie Legit”', [...wiersze, ui.row('Dowód', proofy.linki(proofs), e('obraz'))], { user: i.user, color: ui.KOLORY.err, rows: [ui.buttons(ui.button(`lg:del:${i.user.id}`, 'Usuń Głos', e('kosz')))] });
    await i.editReply(ui.forEdit(ODP('**Zapisane.** Administracja __sprawdzi__ Twój dowód.')));
    return odswiez(i.guild);
  }
  // administracja: głos bez pokrycia znika
  if (akcja === 'del') {
    if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
    const r = await LegitVote.deleteOne({ guildId: i.guildId, userId });
    if (!r.deletedCount) return i.reply(ODP('Tego głosu **już nie ma**.', 'info'));
    await i.reply(ODP(`**Głos** <@${userId}> jest już __usunięty__.`));
    await log(i.guild, 'ogolne', 'Usunięty Głos', [ui.row('Osoba', `<@${userId}>`, e('osoba')), ui.row('Usuwa', `<@${i.user.id}>`, e('korona'))], { user: i.user });
    return odswiez(i.guild);
  }
  return null;
}

module.exports = { name: 'czy legit', prefix: 'lg', handle };
