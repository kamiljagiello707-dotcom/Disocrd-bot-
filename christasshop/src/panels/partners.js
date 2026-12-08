// 🎄 ChristasShop ˈ PARTNERSTWA – panel na #partnerstwa (wymagania + przycisk → ticket Partnerstwo), zawsze na dole kanału.
// Każda reklama z linkiem discord.gg wrzucona przez realizatora = 1 partnerstwo (liczy się samo do rozliczeń).
// Ten sam serwer liczy się raz na X dni • usunięta reklama znika z licznika.
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.partners;
const PA = () => db.load('partners');
const zapisz = () => db.save('partners');
const LINK = /(?:discord\.gg|discord(?:app)?\.com\/invite)\/([\w-]{2,32})/i;

function buildPartnersPanel() {
  const dzis = PA().list.filter((x) => ui.now() - x.at < 86400).length;
  return ui.panel({
    title: T().title,
    blocks: [
      ui.quote(ui.e('handshake'), T().p1),
      [
        ui.row(ui.e('users'), 'Wymagane Osoby', ui.code(`min. ${config.partners.minMembers}`)),
        ui.row(ui.e('time'), 'Ten Sam Serwer', ui.code(`raz na ${ui.odm(config.partners.cooldownDays, 'dzień', 'dni', 'dni')}`)),
        ui.row(ui.e('chart'), 'Partnerstwa', ui.code(`${PA().list.length} . dziś ${dzis}`)),
      ].join('\n'),
      ui.cta(T().cta),
    ],
    rows: [ui.buttons(ui.button('pa:start', T().button, ui.e('handshake')))],
    banner: 'partnerstwa',
  });
}
registry.register('partners', () => buildPartnersPanel());

// panel zawsze na dole kanału
let stickyTimer = null;
function przyklej(channel) {
  clearTimeout(stickyTimer);
  stickyTimer = setTimeout(async () => {
    const panele = db.load('panels');
    const stary = panele.partners?.channelId === channel.id && (await channel.messages.fetch(panele.partners.messageId).catch(() => null));
    const nowy = await channel.send(buildPartnersPanel()).catch(() => null);
    if (!nowy) return;
    if (stary) await stary.delete().catch(() => {});
    panele.partners = { channelId: channel.id, messageId: nowy.id };
    db.save('panels');
  }, (config.legit.stickyDelay || 3) * 1000);
  stickyTimer.unref?.();
}

async function onMessage(message) {
  if (!message.guild || message.author.bot || message.channelId !== ids.channelId('partners')) return;
  if (!ids.isPartnerStaff(message.member)) return;
  const m = LINK.exec(message.content || '');
  if (!m) return;
  const kod = m[1].toLowerCase();
  const pa = PA();
  const ostatnie = [...pa.list].reverse().find((x) => x.code === kod);
  const za = config.partners.cooldownDays * 86400;
  if (ostatnie && ui.now() - ostatnie.at < za) {
    const odp = await message.reply(ui.info(ui.quote(ui.e('warn'), ui.fill(T().dup, { kiedy: ui.ts(ostatnie.at), dni: config.partners.cooldownDays })), { footer: 'Partnerstwa' })).catch(() => null);
    if (odp) setTimeout(() => odp.delete().catch(() => {}), 15000).unref?.();
    return;
  }
  pa.list = [...pa.list, { by: message.author.id, code: kod, at: ui.now(), messageId: message.id }].slice(-5000);
  zapisz();
  await message.react(ui.e('ok').startsWith('<') ? ui.e('ok') : '✅').catch(() => message.react('✅').catch(() => {}));
  przyklej(message.channel);
  registry.refreshSoon(message.client, 'settle');
  registry.refreshSoon(message.client, 'admin');
  await log(message.guild, 'Partnerstwo', [ui.row(ui.e('user'), 'Realizator', `<@${message.author.id}>`), ui.row(ui.e('link'), 'Serwer', ui.code(`discord.gg/${kod}`)), ui.row(ui.e('money'), 'Stawka', ui.code(ui.kwota(config.partners.stawka)))]);
}

function onDelete(message) {
  if (message.channelId !== ids.channelId('partners')) return;
  const pa = PA();
  const przed = pa.list.length;
  pa.list = pa.list.filter((x) => x.messageId !== message.id);
  if (pa.list.length !== przed) zapisz();
}

// ile partnerstw ma realizator od daty (rozliczenia)
const ilePartnerstw = (uid, od = 0) => PA().list.filter((x) => x.by === uid && x.at > od).length;

async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (akcja === 'start') return require('./tickets.js').openTicketModal(interaction, 'partnerstwo');
  return null;
}

module.exports = { buildPartnersPanel, onMessage, onDelete, ilePartnerstw, handle };
