const exchange = require('../systems/exchange');
const pricing = require('../systems/pricing');
const customerData = require('../systems/customerData');
const { readDefaults } = require('../utils/selectState');
const { notice, embed, line, quote, theme, EPHEMERAL } = require('../utils/embeds');
const { btn, row, modal } = require('../utils/discord');
const { isStaff, isAdmin } = require('../utils/permissions');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');
const { buildTranscript } = require('../utils/transcript');
const { num, money } = require('../utils/format');

module.exports = {
  prefix: 'ex',
  async execute(interaction, { action, args, cfg }) {
    const guild = interaction.guild;
    const user = interaction.user;

    switch (action) {
      case 'start': {
        await exchange.assertCanStart(guild, cfg, user.id);
        return interaction.reply({ ...(await exchange.renderStart(cfg)), flags: EPHEMERAL });
      }
      case 'next': {
        const state = readDefaults(interaction.message, 'ex:sel:');
        if (!state.platform || !state.direction || !state.pay || !state.recv) throw new UserError('Wybierz wszystkie opcje z listy.');
        const offer = await pricing.getOffer(cfg, state.platform, state.direction);
        if (!offer) throw new UserError('Ta platforma nie obsługuje obecnie wybranego kierunku wymiany.');
        return interaction.showModal(exchange.amountModal(cfg, state, offer));
      }
      case 'abort':
        return interaction.update({ ...notice('Anulowano tworzenie wymiany.', 'info', { ephemeral: false }), components: [] });
    }

    // akcje na istniejącej wymianie
    const ex = await exchange.load(args[0]);
    if (ex.guildId !== guild.id) throw new UserError('Ta wymiana należy do innego serwera.');
    const staff = isStaff(interaction.member, cfg, 'exchange');
    const owner = ex.userId === user.id;
    const assignedOrAdmin = !ex.assignedTo || ex.assignedTo === user.id || isAdmin(interaction.member, cfg);

    switch (action) {
      case 'claim': {
        if (!staff) throw new UserError('Tylko obsługa wymian może przejąć zgłoszenie.');
        await exchange.claim(guild, cfg, ex._id, user.id);
        return interaction.reply(notice(`Przejąłeś wymianę **${num(ex.number)}** ➜ <#${ex.channelId}>`, 'success'));
      }
      case 'await': {
        if (!staff || !assignedOrAdmin) throw new UserError('Tę akcję może wykonać tylko pracownik obsługujący wymianę.');
        await exchange.markAwaiting(guild, cfg, ex._id, user.id);
        return interaction.reply(notice('Oznaczono: oczekuje na potwierdzenie klienta.', 'success'));
      }
      case 'clientok': {
        if (!owner) throw new UserError('Tylko klient tej wymiany może potwierdzić odbiór środków.');
        await exchange.clientConfirm(guild, cfg, ex._id, user.id);
        return interaction.reply(notice('Dziękujemy! Pracownik zaraz zakończy wymianę.', 'success'));
      }
      case 'complete': {
        if (!staff || !assignedOrAdmin) throw new UserError('Zrealizować wymianę może tylko pracownik, który ją obsługuje (lub administrator).');
        if (!['in_progress', 'awaiting_confirmation'].includes(ex.status)) throw new UserError('Tej wymiany nie można teraz zrealizować.');
        return interaction.reply({
          embeds: [
            embed(cfg, {
              emoji: '✅',
              section: `POTWIERDŹ REALIZACJĘ ${num(ex.number)}`,
              color: theme.colors.warning,
              lines: [
                line('💸', 'Klient wysłał', money(ex.amount, ex.currency)),
                line('💰', 'Klient otrzymuje', money(ex.receiveAmount, ex.receiveCurrency)),
                ex.clientConfirmedAt ? quote('🙌', 'Klient **potwierdził** otrzymanie środków.') : quote('⚠️', 'Klient **nie potwierdził** jeszcze odbioru środków.'),
                quote('🔐', 'Potwierdzasz, że płatność została zweryfikowana, a środki wysłane.'),
              ],
            }),
          ],
          components: [row(btn(`ex:completeok:${ex._id}`, 'Tak, zrealizuj', '✅', 'success'))],
          flags: EPHEMERAL,
        });
      }
      case 'completeok': {
        if (!staff || !assignedOrAdmin) throw new UserError('Brak uprawnień.');
        await interaction.deferUpdate();
        const done = await exchange.complete(guild, cfg, ex._id, user.id);
        return interaction.editReply({ ...notice(`Wymiana **${num(done.number)}** zrealizowana. Klient otrzymał prośbę o legit check.`, 'success', { ephemeral: false }), components: [] });
      }
      case 'cancel': {
        if (!staff && !(owner && ex.status === 'pending')) throw new UserError('Możesz anulować tylko swoją wymianę, zanim obsługa ją przejmie.');
        if (!exchange.OPEN.includes(ex.status)) throw new UserError('Ta wymiana jest już zakończona.');
        return interaction.showModal(
          modal(`ex:cancelform:${ex._id}`, `Anuluj wymianę ${num(ex.number)}`, [{ id: 'reason', label: 'Powód anulowania', style: 'paragraph', max: 300, placeholder: 'np. zmiana decyzji' }]),
        );
      }
      case 'close': {
        if (!['completed', 'cancelled'].includes(ex.status)) throw new UserError('Kanał można zamknąć po zakończeniu lub anulowaniu wymiany.');
        if (!staff && !owner) throw new UserError('Brak uprawnień.');
        await interaction.reply(notice(`Zamykam kanał za ${cfg.settings?.closeDelaySeconds ?? 5} s – transkrypt trafi do logów i do klienta.`, 'info', { ephemeral: false }));
        return exchange.close(guild, cfg, ex, user.id, interaction.channel);
      }
      case 'transcript': {
        if (!staff) throw new UserError('Transkrypt może pobrać tylko obsługa.');
        await interaction.deferReply({ flags: EPHEMERAL });
        const t = await buildTranscript({ channel: interaction.channel, cfg, title: `Wymiana ${num(ex.number)}` });
        return interaction.editReply({ ...notice('Transkrypt kanału:', 'success', { ephemeral: false }), files: [t.attachment()] });
      }
      case 'data': {
        if (!staff) throw new UserError('Dane klienta widzi tylko obsługa wymian.');
        const data = await customerData.read(guild.id, ex.userId);
        await audit(guild, user.id, `Podgląd danych klienta (wymiana ${num(ex.number)})`, '', { target: `<@${ex.userId}>` });
        return interaction.reply(customerData.view(cfg, data, { full: true, userId: ex.userId }));
      }
      default:
        throw new UserError('Nieznana akcja.');
    }
  },
};
