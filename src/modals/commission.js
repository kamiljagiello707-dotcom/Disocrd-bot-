const commission = require('../systems/commission');
const pricing = require('../systems/pricing');
const discounts = require('../systems/discounts');
const { field } = require('../utils/discord');
const { parseAmount } = require('../utils/format');
const { UserError } = require('../utils/reply');
const { EPHEMERAL } = require('../utils/embeds');

module.exports = {
  prefix: 'cc',
  async execute(interaction, { action, args, cfg }) {
    if (action !== 'form') return;
    const [platform, direction] = args;
    const offer = await pricing.getOffer(cfg, platform, direction);
    if (!offer) throw new UserError('Ta platforma lub kierunek nie jest już dostępny.');
    const amount = parseAmount(field(interaction, 'amount'));
    if (!amount) throw new UserError('Podaj poprawną kwotę, np. `100` albo `99,50`.');
    const code = field(interaction, 'code');
    const discount = code ? await discounts.findUsable(interaction.guildId, code, interaction.user.id, platform) : null;
    const calc = pricing.calculate(cfg, offer, amount, discount);
    return interaction.reply({ ...commission.renderCalcResult(cfg, offer, calc, discount?.code), flags: EPHEMERAL });
  },
};
