// 🍂 LeafCode︲ZAWIESZENIA SPRZEDAWCÓW: zawieszona osoba nie weźmie nowego ticketa (te, które już prowadzi, dokończy).
// Zawiesza i odwiesza administracja: /zawieszenie, Panel ownera albo Panel Rozliczeń (za brak wpłaty). Każda zmiana = karta na #zmiany + PV + log.
// Zawieszenie za rozliczenia zdejmuje się samo, gdy developer zapłaci wszystko (woła to modules/settlements.js).
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const sellers = require('../services/sellers.js');
const { Seller } = require('../db/models');
const { log, kto } = require('../logs.js');
const team = require('./team.js');

const { e } = ui;
const ROZLICZENIA = 'rozliczenia'; // powód, przy którym zawieszenie znika samo po wpłacie
const TYTUL = { true: 'Zawieszenie', false: 'Koniec zawieszenia' };

async function ogloszenie(guild, userId, { nowe, byId, powod }) {
  const osoba = await guild.client.users.fetch(userId).catch(() => null);
  const dalej = [powod ? ui.row('Powód', ui.code(powod), e('olowek')) : null, ui.row('Zatwierdza', `<@${byId}>`, e('korona'))].filter(Boolean);
  await team.karta(guild, 'changes', { tytul: TYTUL[nowe], osoba, wiersze: dalej });
  const url = nowe && powod === ROZLICZENIA && ids.channelUrl(guild.id, 'settlements');
  await osoba?.send(
    ui.panel({
      title: TYTUL[nowe],
      blocks: [[ui.quote(nowe ? '**Twoje konto** developera jest __zawieszone__. Na razie nie przejmiesz **nowych ticketów**.' : '**Gotowe!** Znowu możesz __przejmować tickety__.', e('info')), nowe && powod ? ui.row('Powód', ui.code(powod), e('olowek')) : null].filter(Boolean).join('\n')],
      rows: url ? [ui.buttons(ui.linkButton(url, 'Opłać rozliczenie', e('ltc')))] : [],
      footer: 'Zespół',
    }),
  ).catch(() => {});
  await log(guild, 'team', TYTUL[nowe], [ui.row('Osoba', osoba ? kto(osoba) : `<@${userId}>`, e('osoba')), ...dalej], { user: osoba, color: nowe ? ui.KOLORY.err : ui.KOLORY.ok });
}
// → { tekst } albo { blad }; atomowo – dwa kliknięcia naraz dadzą jedną kartę
async function ustaw(guild, userId, { byId, powod = '' }) {
  const r = await Seller.updateOne({ guildId: guild.id, userId, active: true, suspendedAt: null }, { suspendedAt: new Date(), suspendedBy: byId, suspendReason: powod });
  if (!r.modifiedCount) return { blad: (await sellers.aktywny(guild.id, userId)) ? `<@${userId}> **ma już** __zawieszenie__.` : `<@${userId}> **nie jest** __developerem__.` };
  await ogloszenie(guild, userId, { nowe: true, byId, powod });
  return { tekst: `**Gotowe!** <@${userId}> ma __zawieszenie__.` };
}
async function zdejmij(guild, userId, { byId, filtr = {} }) {
  const stary = await Seller.findOneAndUpdate({ guildId: guild.id, userId, active: true, suspendedAt: { $ne: null }, ...filtr }, { suspendedAt: null, suspendedBy: null, suspendReason: '' }).lean();
  if (!stary) return { blad: `<@${userId}> **nie ma** __zawieszenia__.` };
  await ogloszenie(guild, userId, { nowe: false, byId, powod: stary.suspendReason });
  return { tekst: `**Gotowe!** <@${userId}> nie ma już __zawieszenia__.` };
}
// wszystko zapłacone → zawieszenie za rozliczenia znika samo
const poWplacie = (guild, userId) => zdejmij(guild, userId, { byId: guild.client.user.id, filtr: { suspendReason: ROZLICZENIA } });

// ───────────── /zawieszenie ─────────────
const komenda = {
  dostep: 'admin',
  data: new SlashCommandBuilder()
    .setName('zawieszenie')
    .setDescription('Zarządza zawieszeniami developerów')
    .addSubcommand((s) =>
      s.setName('ustaw').setDescription('Zawiesza developera (blokada nowych ticketów)')
        .addUserOption((o) => o.setName('osoba').setDescription('Osoba').setRequired(true))
        .addStringOption((o) => o.setName('powod').setDescription('Powód').setRequired(true).setMaxLength(200)))
    .addSubcommand((s) => s.setName('zdejmij').setDescription('Kończy zawieszenie developera').addUserOption((o) => o.setName('osoba').setDescription('Osoba').setRequired(true))),
  async execute(i) {
    const user = i.options.getUser('osoba');
    if (ids.swojeKonto(i.member, user.id)) return i.reply(ui.notice(config.texts.errors.self, 'err'));
    await i.deferReply({ flags: ui.EPH });
    const w = i.options.getSubcommand() === 'ustaw' ? await ustaw(i.guild, user.id, { byId: i.user.id, powod: ui.clean(i.options.getString('powod')) }) : await zdejmij(i.guild, user.id, { byId: i.user.id });
    return i.editReply(ui.forReply(ui.notice(w.blad || w.tekst, w.blad ? 'err' : 'ok')));
  },
};

module.exports = { name: 'zawieszenia', ROZLICZENIA, ustaw, zdejmij, poWplacie, komenda };
