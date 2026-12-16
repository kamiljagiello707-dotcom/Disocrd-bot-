// Oceny po zamknięciu ticketu: gwiazdki w PV → opcjonalna opinia → log.
const { MessageFlags } = require('discord.js');
const ui = require('../style/ui');
const { log } = require('../logs');
const { odp } = require('../util');
const { Ticket } = require('../db/models');

const nr = (n) => `#${String(n).padStart(4, '0')}`;

async function handle(i) {
  const [, akcja, ticketId, n] = i.customId.split(':');
  const ocena = Math.max(1, Math.min(5, Number(n) || 5));

  if (akcja === 'ocena') {
    const t = await Ticket.findById(ticketId).lean().catch(() => null);
    if (!t) return odp(i, ui.notice('Nie ma już **tego ticketa**.', 'err'));
    if (t.ocena) return odp(i, ui.notice('Ten ticket **już oceniłeś**!', 'err'));
    return i.showModal(
      ui.modal(`oc:opinia:${ticketId}:${ocena}`, `Ocena ${ui.stars(ocena)}`, [
        { id: 'opinia', label: 'Coś dodasz? (opcjonalnie)', placeholder: 'np. szybko i bez problemu', styl: 'dlugi', max: 500, wymagane: false },
      ]),
    );
  }

  if (akcja === 'opinia') {
    const opinia = (i.fields.getTextInputValue('opinia') || '').trim();
    const t = await Ticket.findOneAndUpdate({ _id: ticketId, ocena: null }, { $set: { ocena, opinia } }, { new: true }).catch(() => null);
    if (!t) return odp(i, ui.notice('Ten ticket **już oceniłeś**!', 'err'));
    const dzieki = ui.notice('**Dzięki** za __opinię__!', 'ok');
    if (i.isFromMessage?.() && i.message) {
      // w PV zamieniamy gwiazdki na podziękowanie – transkrypt (załącznik) zostaje
      const json = i.message.components.map((c) => (c.toJSON ? c.toJSON() : c));
      const kontener = json.find((c) => c.type === 17);
      if (kontener) {
        kontener.components = kontener.components
          .filter((c) => !(c.type === 1 && c.components.some((b) => b.custom_id?.startsWith('oc:'))))
          .map((c) => (c.type === 10 && c.content.includes('Oceń') ? { ...c, content: ui.obrob(ui.quote(`**Dzięki** za __opinię__! ${ui.code(ui.stars(ocena))}`, 'ok')) } : c));
      }
      await i.update({ components: json, flags: MessageFlags.IsComponentsV2 }).catch(() => odp(i, dzieki));
    } else await odp(i, dzieki);
    const guild = i.client.guilds.cache.get(t.guildId);
    if (guild)
      await log(guild, 'oceny', 'Nowa Ocena', [
        ['Klient', `<@${t.ownerId}>`],
        ['Ticket', ui.code(nr(t.num))],
        ['Ocena', ui.code(ui.stars(ocena))],
        ['Opinia', ui.code(opinia || '-')],
        ['Obsługa', t.przejal ? `<@${t.przejal}>` : ui.code('Nikt')],
      ]);
    return null;
  }
  return null;
}

module.exports = { name: 'oceny', prefix: 'oc', handle };
