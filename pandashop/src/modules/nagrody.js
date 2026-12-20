// 🐼 PandaShop︲NAGRODY: przycisk „Odbierz Nagrodę” (z dropa, zapro, konkursu) → gotowy formularz ticketu z wybraną nagrodą,
// widok „Moje Nagrody” (panel klienta) i wygaszanie przeterminowanych co minutę.
const ui = require('../style/ui.js');
const kasa = require('../services/kasa.js');
const nagrody = require('../services/nagrody.js');
const { Nagroda } = require('../db/models');

const { e } = ui;
const STATUS = { czeka: 'Do Odebrania', w_tickecie: 'W Tickecie', wydana: 'Wydana', wygasla: 'Wygasła' };

async function widokMoje(guild, user) {
  const lista = await Nagroda.find({ guildId: guild.id, userId: user.id }).sort({ createdAt: -1 }).limit(10).lean();
  const czeka = lista.filter((n) => n.status === 'czeka');
  const linie = lista.map((n) => ui.li(`**${n.label}** ${ui.code(STATUS[n.status])} ${ui.code(n.code)}${n.status === 'czeka' && n.expiresAt ? ` do ${ui.ts(n.expiresAt)}` : ''}`));
  return ui.panel({
    title: 'Moje Nagrody',
    blocks: [
      linie.length ? linie.join('\n') : ui.quote('**Nie masz** jeszcze nagród - **zgarnij** je z __dropa__, __zaproszeń__ albo __konkursu__!', e('gift')),
      czeka.length ? ui.cta(`**Kliknij** __**poniżej**__ i odbierz ${czeka.length > 1 ? 'nagrodę' : 'ją'} na **tickecie**!`) : null,
    ],
    rows: czeka.length ? [ui.buttons(...czeka.slice(0, 4).map((n) => ui.button(`ng:odbierz:${n.code}`, `${n.label}`.slice(0, 70), e('gift'))))] : [],
    ephemeral: true,
    footer: 'Moje Nagrody',
  });
}

async function handle(i) {
  const [, akcja, code] = i.customId.split(':');
  if (akcja === 'moje') return i.reply(await widokMoje(i.guild, i.user));
  if (akcja !== 'odbierz') return null;
  if (!i.guild) return i.reply(ui.notice('Nagrodę **odbierzesz** na serwerze - wejdź na __#tickety__ i wybierz **Odbierz Nagrodę**!', 'info', 'Nagroda'));
  const n = await Nagroda.findOne({ guildId: i.guildId, code }).lean();
  if (!n || n.userId !== i.user.id) return i.reply(ui.notice('To **nie jest** Twoja nagroda!', 'err'));
  if (n.status !== 'czeka') return i.reply(ui.notice(`Ta nagroda jest już ${ui.code(STATUS[n.status])}.`, 'err'));
  return require('./tickets.js').pokazFormularz(i, 'nagroda', { nagroda: code });
}

async function tick(guild) {
  await nagrody.wygas(guild);
}

module.exports = { name: 'nagrody', prefix: 'ng', handle, tick, widokMoje, opis: (n) => `${n.label} (${kasa.pelna(n.kasa)})` };
