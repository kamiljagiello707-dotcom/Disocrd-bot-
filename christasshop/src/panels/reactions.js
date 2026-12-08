// 🎄 ChristasShop ˈ ZAZNACZ ROLE – panel z listą ról, bot sam dodaje pod nim reakcje (czerwone emotki z aplikacji).
// Klikasz reakcję = dostajesz rolę • odznaczasz = rola znika. Działa też po restarcie (reakcje z partials).
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');

const T = () => config.texts.reactions;
const RR = () => config.reactionRoles || [];

function buildReactionsPanel() {
  const lista = RR()
    .map((r) => `- ${ui.e(r.emoji)} ${ui.sep()} **${r.name}** - ${r.opis}`)
    .join('\n');
  return ui.panel({
    title: T().title,
    blocks: [ui.quote(ui.e('bell'), T().p1), lista, ui.cta(T().cta)],
    banner: 'reakcje',
  });
}
registry.register('reactions', () => buildReactionsPanel());

// emotka reakcji: czerwona z aplikacji („<:cs_paczka:123>”) albo zapasowa zwykła
const emotka = (r) => ui.e(r.emoji);
const zapas = (r) => ui.raw(r.emoji);

// pod panelem: dodaj brakujące reakcje (po /setup i po starcie)
async function dodajReakcje(msg) {
  if (!msg) return;
  for (const r of RR()) {
    const ok = await msg.react(emotka(r)).then(() => true).catch(() => false);
    if (!ok) await msg.react(zapas(r)).catch(() => {});
  }
}
async function napraw(client) {
  const p = db.load('panels').reactions;
  if (!p) return;
  const ch = await client.channels.fetch(p.channelId).catch(() => null);
  const msg = ch && (await ch.messages.fetch(p.messageId).catch(() => null));
  if (msg && msg.reactions.cache.size < RR().length) await dodajReakcje(msg);
}

// która rola pasuje do klikniętej reakcji
function rolaZReakcji(reaction) {
  const em = reaction.emoji;
  for (const r of RR()) {
    const c = ui.parseEmoji(emotka(r));
    const z = ui.parseEmoji(zapas(r));
    if ((c?.id && em.id === c.id) || (!em.id && (em.name === c?.name || em.name === z?.name))) return r;
  }
  return null;
}

async function onReaction(reaction, user, dodano) {
  if (user.bot) return;
  if (reaction.partial) await reaction.fetch().catch(() => null);
  const p = db.load('panels').reactions;
  if (!p || reaction.message.id !== p.messageId) return;
  const r = rolaZReakcji(reaction);
  const rola = r && ids.roleId(r.key);
  if (!rola) return;
  const member = await reaction.message.guild?.members.fetch(user.id).catch(() => null);
  if (!member) return;
  if (dodano) await member.roles.add(rola, 'Zaznacz role').catch((e) => console.error('⚠️ Zaznacz role:', e.message));
  else await member.roles.remove(rola, 'Zaznacz role').catch(() => {});
}

module.exports = { buildReactionsPanel, dodajReakcje, napraw, onReaction, rolaZReakcji };
