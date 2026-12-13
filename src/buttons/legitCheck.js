const { Exchange } = require('../models');
const legitCheck = require('../systems/legitCheck');
const { getConfig } = require('../database/guildConfig');
const { modal } = require('../utils/discord');
const { notice } = require('../utils/embeds');
const { UserError } = require('../utils/reply');
const { num } = require('../utils/format');

// Działa także w wiadomościach prywatnych (prośba o LC wysyłana na DM)
module.exports = {
  prefix: 'lc',
  allowDM: true,
  async execute(interaction, { action, args }) {
    const ex = /^[a-f0-9]{24}$/.test(args[0] || '') ? await Exchange.findById(args[0]).lean() : null;
    if (!ex) throw new UserError('Nie znaleziono wymiany.');
    if (ex.userId !== interaction.user.id) throw new UserError('Ta prośba dotyczy innej osoby.');

    if (action === 'give') {
      if (ex.lcStatus === 'done') throw new UserError('Legit check dla tej wymiany został już wystawiony.');
      return interaction.showModal(
        modal(`lc:form:${ex._id}`, `Legit check – wymiana ${num(ex.number)}`, [
          { id: 'comment', label: 'Kilka słów o wymianie (opcjonalnie)', style: 'paragraph', required: false, max: 300, placeholder: 'np. Szybko i bezproblemowo, polecam!' },
        ]),
      );
    }
    if (action === 'skip') {
      await legitCheck.skip(ex._id, interaction.user.id);
      const cfg = await getConfig(ex.guildId);
      return interaction.update({ ...notice(`Pominięto. Dziękujemy za skorzystanie z ${cfg.branding.name}! ❄️`, 'info', { ephemeral: false }), components: [] });
    }
  },
};
