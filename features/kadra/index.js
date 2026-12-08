// Funkcja: Nasza kadra – lista sprzedawców i ich statystyki z legit checków.
const config = require('../../config');
const builder = require('../../utils/messageBuilder');
const ui = require('../../utils/components');
const f = require('../../utils/format');
const shop = require('../../database/shop');
const { ensurePanel } = require('../../utils/panels');
const { replies, page } = require('../../utils/feature');

const TITLE = 'Nasza kadra';
const { err } = replies(TITLE);
const cfg = () => config.staffPanel;
const PER_PAGE = 25;

function panel(guild) {
  return builder.build({
    guild, title: TITLE,
    blocks: [[
      f.line(':osoby:', 'Kto **realizuje** Twoje zamówienia? Poznaj nasz **zespół**!'),
      f.line(':strzalka_prawo:', '__Sprawdź__ legit checki i statystyki każdego sprzedawcy.'),
    ].join('\n')],
    image: cfg().banner,
    rows: ui.buttonRows(ui.button({ id: 'kadra:open', text: 'Zobacz sprzedawców', icon: 'osoby' })),
  });
}

// Sprzedawcy = członkowie z rolą sprzedawcy, posortowani po liczbie legit checków.
function sellers(guild) {
  const map = new Map();
  for (const roleId of config.roles.seller) {
    for (const m of guild.roles.cache.get(roleId)?.members?.values?.() ?? []) map.set(m.id, m);
  }
  if (!map.size) for (const m of guild.members.cache.values()) if (config.roles.seller.some((r) => m.roles.cache.has(r))) map.set(m.id, m);
  return [...map.values()].map((m) => ({ member: m, stats: shop.sellerStats(m.id) })).sort((a, b) => b.stats.count - a.stats.count);
}

function selectRows(guild, pageIndex) {
  const { items, page: p, pages } = page(sellers(guild), pageIndex, PER_PAGE);
  const rows = [ui.selectRow({
    id: `kadra:pick:${p}`,
    options: items.map(({ member, stats }) => ({
      value: member.id, text: member.displayName.slice(0, 90), icon: 'osoba',
      description: `@${member.user.username} · ${stats.count} LC · ${f.money(stats.total)}`,
    })),
  })];
  if (pages > 1) {
    rows.push(...ui.buttonRows(
      ui.button({ id: `kadra:list:${p - 1}`, text: 'Poprzednia', icon: 'strzalka_lewo', disabled: p === 0 }),
      ui.button({ id: `kadra:list:${p + 1}`, text: 'Następna', icon: 'strzalka_prawo', disabled: p >= pages - 1 }),
    ));
  }
  return { rows, count: items.length };
}

function listView(guild, pageIndex, ephemeral) {
  const { rows, count } = selectRows(guild, pageIndex);
  if (!count) return builder.error(guild, 'Nie mamy jeszcze sprzedawców do pokazania.', TITLE);
  return builder.build({ guild, title: TITLE, ephemeral, blocks: [f.line(':strzalka_prawo:', '__Wybierz__ sprzedawcę z listy poniżej.')], rows });
}

function sellerView(guild, member, pageIndex) {
  const s = shop.sellerStats(member.id);
  const info = [
    f.title(':osoba:', f.esc(member.displayName)),
    f.fieldRaw(':support:', 'Sprzedawca', `<@${member.id}>`),
    f.field(':legit_check:', 'Legit checki', f.number(s.count)),
    f.field(':pieniadze:', 'Przyjęta kwota', f.money(s.total)),
  ].join('\n');
  const last = [f.title(':paragon:', 'Ostatnie legit checki')];
  if (s.last.length) s.last.forEach((l) => last.push(f.line(':legit_check:', `**${l.qty}x ${f.esc(f.truncate(l.product, 40))}** · __${f.money(l.amount)}__ · ${f.ts(l.createdAt, 'd')}`)));
  else last.push(f.line(':info:', 'Ten sprzedawca nie ma jeszcze legit checków.'));
  const avatar = member.user.displayAvatarURL?.({ size: 128, extension: 'png' });
  return builder.build({
    guild, title: TITLE,
    blocks: [avatar ? { text: info, thumbnail: avatar } : info, last.join('\n')],
    rows: selectRows(guild, pageIndex).rows,
  });
}

async function pick(interaction, [p]) {
  const member = interaction.guild.members.cache.get(interaction.values[0]);
  if (!member) return err(interaction, 'Ta osoba nie jest już na serwerze.');
  return interaction.update(sellerView(interaction.guild, member, Number(p) || 0));
}

module.exports = {
  name: 'kadra',
  title: TITLE,
  views: { panel, listView, sellerView },
  commands: [],
  interactions: {
    open: (i) => i.reply(listView(i.guild, 0, true)),                          // z panelu: nowa odpowiedź ephemeral
    list: (i, [p]) => i.update(listView(i.guild, Number(p) || 0, false)),     // strony listy: edycja tej odpowiedzi
    pick,
  },
  events: {
    botReady: async (client) => {
      const guild = client.guilds.cache.get(config.guildId);
      await guild?.members.fetch().catch(() => {}); // lista sprzedawców potrzebuje członków w pamięci
      return ensurePanel(client, { key: 'kadra', channelId: cfg().panelChannelId, payload: panel });
    },
  },
};
