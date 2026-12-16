// Zapas – główna obsługa ticketów jest z przycisków na karcie.
const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const config = require('../config');
const ui = require('../style/ui');
const ids = require('../ids');
const { odp } = require('../util');
const { log } = require('../logs');
const { Ticket } = require('../db/models');
const tickety = require('../modules/tickety');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Zarządzanie ticketem (w kanale ticketu)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .setDMPermission(false)
    .addSubcommand((s) => s.setName('zamknij').setDescription('Zamyka ticket').addStringOption((o) => o.setName('powod').setDescription('Powód').setMaxLength(200)))
    .addSubcommand((s) => s.setName('dodaj').setDescription('Dodaje osobę').addUserOption((o) => o.setName('osoba').setDescription('Kogo').setRequired(true)))
    .addSubcommand((s) => s.setName('usun').setDescription('Usuwa osobę').addUserOption((o) => o.setName('osoba').setDescription('Kogo').setRequired(true)))
    .addSubcommand((s) =>
      s.setName('cena').setDescription('Ustawia cenę').addNumberOption((o) => o.setName('kwota').setDescription('np. 49.99').setRequired(true).setMinValue(0.01)),
    ),
  async execute(i) {
    if (!ids.czyObsluga(i.member)) return odp(i, ui.notice(config.teksty.odp.brakUprawnien, 'err'));
    const t = await Ticket.findOne({ channelId: i.channelId, status: 'otwarty' });
    if (!t) return odp(i, ui.notice('To **nie jest** kanał ticketu.', 'err'));
    const sub = i.options.getSubcommand();
    if (sub === 'zamknij') {
      await odp(i, ui.notice('**Zamykam** ticket...', 'info'));
      return tickety.zamknij(i.guild, t, { kto: i.member, powod: i.options.getString('powod') || 'Zamknięty przez obsługę' });
    }
    if (sub === 'cena') {
      const grosze = Math.round(i.options.getNumber('kwota') * 100);
      await odp(i, ui.notice(`Cena **ustawiona**: ${ui.code(ui.zl(grosze))}`, 'ok'));
      return tickety.ustawCene(i.guild, t, grosze, null, i.user);
    }
    const osoba = i.options.getUser('osoba');
    if (osoba.id === t.ownerId || osoba.bot) return odp(i, ui.notice('Tej osoby **nie ruszamy**.', 'err'));
    if (sub === 'dodaj') {
      await i.channel.permissionOverwrites.edit(osoba.id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true });
      await Ticket.updateOne({ _id: t._id }, { $addToSet: { dodani: osoba.id } });
      await odp(i, ui.notice(`Dodano ${osoba} do __ticketa__!`, 'ok'));
    } else {
      await i.channel.permissionOverwrites.delete(osoba.id).catch(() => {});
      await Ticket.updateOne({ _id: t._id }, { $pull: { dodani: osoba.id } });
      await odp(i, ui.notice(`Usunięto ${osoba} z __ticketa__!`, 'ok'));
    }
    return log(i.guild, 'tickety', sub === 'dodaj' ? 'Osoba Dodana' : 'Osoba Usunięta', [['Kto', `${i.user}`], ['Kogo', `${osoba}`], ['Ticket', ui.code(tickety.nr(t.num))]]);
  },
};
