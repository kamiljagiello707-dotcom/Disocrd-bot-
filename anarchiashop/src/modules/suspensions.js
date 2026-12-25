// ⚔️ AnarchiaShop︲ZAWIESZENIA SPRZEDAWCÓW: zawieszona osoba nie weźmie nowego ticketa (te, które już prowadzi, dokończy).
// Zawiesza i odwiesza administracja: /zawieszenie, Panel Ownera albo Panel Rozliczeń (za brak wpłaty). Każda zmiana = karta na #zmiany + PV + log.
// Zawieszenie za rozliczenia zdejmuje się samo, gdy sprzedawca zapłaci wszystko (woła to modules/settlements.js).
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const sellers = require('../services/sellers.js');
const { Seller } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const ROZLICZENIA = 'rozliczenia'; // powód, przy którym zawieszenie znika samo po wpłacie
const TYTUL = { true: 'Zawieszenie', false: 'Zdjęte Zawieszenie' };

async function ogloszenie(guild, userId, { nowe, byId, powod }) {
  const wiersze = [
    ui.row('Staff', `<@${byId}>`, e('osoba')),
    ui.row('Sprzedawca', `<@${userId}>`, e('osoba')),
    powod ? ui.row('Powód', ui.code(powod), e('olowek')) : null,
    ui.row('Akcja', nowe ? 'ustawiono zawieszenie' : 'zdjęto zawieszenie', e('uwaga')),
  ].filter(Boolean);
  const id = ids.channelId(guild.id, 'changes');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  await ch?.send(ui.panel({ title: TYTUL[nowe], blocks: [wiersze.join('\n')], strip: false, footer: ui.MARKA, mentions: { users: [userId] } })).catch((err) => console.error('⚠️ Karta na #zmiany:', err.message));
  const osoba = await guild.client.users.fetch(userId).catch(() => null);
  const url = nowe && powod === ROZLICZENIA && ids.channelUrl(guild.id, 'settlements');
  await osoba?.send(
    ui.panel({
      title: TYTUL[nowe],
      small: true,
      blocks: [[ui.quote(nowe ? '**Masz** teraz __zawieszenie__ - nie weźmiesz nowych **ticketów**.' : '**Zawieszenie** jest już __zdjęte__!', e(nowe ? 'uwaga' : 'tak')), nowe && powod ? ui.row('Powód', ui.code(powod), e('olowek')) : null].filter(Boolean).join('\n')],
      rows: url ? [ui.buttons(ui.linkButton(url, 'Zapłać Rozliczenie', e('ltc')))] : [],
      footer: 'Ekipa',
    }),
  ).catch(() => {});
  await log(guild, 'team', TYTUL[nowe], wiersze, { user: osoba, color: nowe ? ui.KOLORY.err : ui.KOLORY.ok });
}
// → { tekst } albo { blad }; atomowo – dwa kliknięcia naraz dadzą jedną kartę
async function ustaw(guild, userId, { byId, powod = '' }) {
  const r = await Seller.updateOne({ guildId: guild.id, userId, active: true, suspendedAt: null }, { suspendedAt: new Date(), suspendedBy: byId, suspendReason: powod });
  if (!r.modifiedCount) return { blad: (await sellers.aktywny(guild.id, userId)) ? `<@${userId}> **ma już** __zawieszenie__.` : `<@${userId}> **nie jest** u nas __sprzedawcą__.` };
  await ogloszenie(guild, userId, { nowe: true, byId, powod });
  return { tekst: `<@${userId}> ma teraz **__zawieszenie__**.` };
}
async function zdejmij(guild, userId, { byId, filtr = {} }) {
  const stary = await Seller.findOneAndUpdate({ guildId: guild.id, userId, active: true, suspendedAt: { $ne: null }, ...filtr }, { suspendedAt: null, suspendedBy: null, suspendReason: '' }).lean();
  if (!stary) return { blad: `<@${userId}> **nie ma** teraz __zawieszenia__.` };
  await ogloszenie(guild, userId, { nowe: false, byId, powod: stary.suspendReason });
  return { tekst: `<@${userId}> **nie ma** już __zawieszenia__.` };
}
// wszystko zapłacone → zawieszenie za rozliczenia znika samo
const poWplacie = (guild, userId) => zdejmij(guild, userId, { byId: guild.client.user.id, filtr: { suspendReason: ROZLICZENIA } });

// ───────────── /zawieszenie ─────────────
const komenda = {
  dostep: 'admin',
  data: new SlashCommandBuilder()
    .setName('zawieszenie')
    .setDescription('Zawiesza sprzedawcę albo zdejmuje zawieszenie')
    .addSubcommand((s) =>
      s.setName('ustaw').setDescription('Sprzedawca nie weźmie nowych ticketów')
        .addUserOption((o) => o.setName('osoba').setDescription('Kto?').setRequired(true))
        .addStringOption((o) => o.setName('powod').setDescription('Dlaczego?').setRequired(true).setMaxLength(200)))
    .addSubcommand((s) => s.setName('zdejmij').setDescription('Sprzedawca znowu bierze tickety').addUserOption((o) => o.setName('osoba').setDescription('Kto?').setRequired(true))),
  async execute(i) {
    const user = i.options.getUser('osoba');
    if (ids.swojeKonto(i.member, user.id)) return i.reply(ui.notice(config.texts.errors.self, 'err'));
    await i.deferReply({ flags: ui.EPH });
    const w = i.options.getSubcommand() === 'ustaw' ? await ustaw(i.guild, user.id, { byId: i.user.id, powod: ui.clean(i.options.getString('powod')) }) : await zdejmij(i.guild, user.id, { byId: i.user.id });
    return i.editReply(ui.forReply(ui.notice(w.blad || w.tekst, w.blad ? 'err' : 'ok')));
  },
};

module.exports = { name: 'zawieszenia', ROZLICZENIA, ustaw, zdejmij, poWplacie, komenda };
