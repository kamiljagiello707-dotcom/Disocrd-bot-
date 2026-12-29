// 🌴 BeachShop︲FAQ (#faq): menu z pytaniami → prywatnie krótka odpowiedź z przyciskiem do kanału. Nie ma odpowiedzi? „Mam Inne Pytanie” otwiera ticket „Pomoc”.
// Pytania na start są w config.js (faq), a dodaje, zmienia i usuwa je Panel Ownera → FAQ (wtedy siedzą w bazie). Panel odświeża się sam.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const tickets = require('./tickets.js');
const ustawienia = require('../services/ustawienia.js');
const liczby = require('../services/liczby.js');
const { log } = require('../logs.js');

const { e } = ui;
const TX = config.texts.faq;
const MAX = 25; // tyle opcji mieści menu
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const od = (key) => ui.code(ui.kwota(config.clientRanks.find((r) => r.key === key)?.min));
const WSTAWKI = {
  confirmH: ui.code(ui.trwanie(config.lc.confirmH * 3600 * 1000)),
  dropH: ui.code(`${config.drop.cooldownH}h`),
  dropMax: ui.code(`${Math.max(...config.drop.rewards.map((r) => r.pct))}%`),
  regular: od('regular'),
  vip: od('vip'),
};
// kanały, do których może prowadzić przycisk pod odpowiedzią
const KANALY = ['tickets', 'products', 'search', 'payments', 'rules', 'lc', 'reviews', 'trust', 'restock', 'clientPanel', 'drop', 'invites', 'inviteTop', 'news', 'giveaways', 'pings', 'kadra', 'recruit', 'partners', 'donate', 'films', 'proposals', 'backup', 'chat'];
const nazwaKanalu = (klucz) => config.categories.flatMap((k) => k.channels).find((c) => c.key === klucz)?.name || klucz;

const lista = (guildId) => ustawienia.wez(guildId, 'faq') || config.faq;
const znajdz = (guildId, id) => lista(guildId).find((p) => p.id === id);
const menu = (guildId, customId, placeholder) => ui.select(customId, placeholder, lista(guildId).map((p) => ({ label: p.q, value: p.id, emoji: e(p.icon || 'pytajnik') })));

registry.register('faq', async (guild) => {
  const odpis = await liczby.odpisujemy(guild.id);
  return ui.panel({
    title: TX.title,
    blocks: ui.uklad(TX, 'pytajnik', { tytul: TX.info, znak: 'support', wiersze: odpis ? [ui.row('Gotowe Odpowiedzi', ui.code(lista(guild.id).length), e('pytajnik')), ui.row('Na Ticketach Odpisujemy Po', ui.code(odpis), e('zegar'))] : [ui.row('Gotowe Odpowiedzi', ui.code(lista(guild.id).length), e('pytajnik'))] }),
    rows: [menu(guild.id, 'fq:sel', TX.placeholder), ui.buttons(ui.button('fq:other', TX.other, e('support')))],
    banner: 'faq',
    footer: TX.title,
  });
});

// pytanie, odpowiedź i przycisk do kanału; rows = przyciski właściciela pod podglądem
function odpowiedz(guildId, p, rows) {
  const url = p.channel && ids.channelUrl(guildId, p.channel);
  return ui.panel({
    title: TX.title,
    blocks: [[ui.linia(e(p.icon || 'pytajnik'), `**${ui.clean(p.q)}**`), '', ui.quote(ui.fill(p.a, WSTAWKI))].join('\n')],
    rows: [url ? ui.buttons(ui.linkButton(url, TX.open, e('link'))) : null, ...(rows || [])],
    ephemeral: true,
    footer: rows ? config.texts.owner.title : TX.title,
  });
}

// ───────────── PANEL OWNERA → FAQ ─────────────
function widokOwnera(guildId) {
  const n = lista(guildId).length;
  return ui.panel({
    title: TX.title,
    blocks: [n ? ui.zaczepka({ body: `**Na liście** masz teraz ${ui.code(ui.odm(n, 'pytanie', 'pytania', 'pytań'))}.`, cta: '**Wybierz** pytanie **__poniżej__**, żeby je __zmienić__ albo **usunąć**!' }, 'pytajnik') : ui.quote(TX.empty, e('info'))],
    rows: [n ? menu(guildId, 'fq:pick', TX.placeholder) : null, ui.buttons(ui.button('fq:add', 'Dodaj Pytanie', e('plus'), 'gray', n >= MAX))],
    ephemeral: true,
    footer: config.texts.owner.title,
  });
}
const okienko = (p) =>
  ui.modal(p ? `fq:editM:${p.id}` : 'fq:addM', p ? 'Zmień Pytanie' : 'Dodaj Pytanie', [
    { id: 'q', label: 'Pytanie', placeholder: 'np. Ile czeka się na produkt?', value: p?.q || '', max: 80 },
    { id: 'a', label: 'Odpowiedź', style: 'paragraph', placeholder: 'np. Zwykle kilka minut od wpłaty.', value: p ? ui.fill(p.a, WSTAWKI) : '', max: 900 },
    { id: 'channel', label: 'Przycisk Do Kanału (Opcjonalnie)', type: 'select', required: false, maxValues: 1, placeholder: 'Bez przycisku', options: KANALY.map((k) => ({ label: nazwaKanalu(k), value: k, default: p?.channel === k })) },
  ]);
async function zapisz(i, id) {
  const stare = lista(i.guildId);
  const p = id && znajdz(i.guildId, id);
  const [q, a] = [ui.clean(ui.wartosc(i, 'q')), ui.wartosc(i, 'a')];
  const stop = id && !p ? TX.gone : !id && stare.length >= MAX ? TX.full : !q || !a ? '**Wpisz** pytanie i __odpowiedź__.' : null;
  if (stop) return i.reply(ODP(stop, 'err'));
  await i.deferUpdate();
  const nowe = { id: p?.id || ui.losowyKod(6), q, a, channel: ui.wartosc(i, 'channel') || '', icon: p?.icon || '' };
  await ustawienia.ustaw(i.guildId, 'faq', p ? stare.map((x) => (x.id === p.id ? nowe : x)) : [...stare, nowe]);
  return poZmianie(i, p ? 'Zmienione Pytanie W FAQ' : 'Nowe Pytanie W FAQ', q);
}
async function poZmianie(i, tytul, q) {
  await i.editReply(ui.forEdit(widokOwnera(i.guildId)));
  registry.refreshSoon(i.guild, 'faq', 1000);
  return log(i.guild, 'serwer', tytul, [ui.row('Pytanie', ui.code(q), e('pytajnik')), ui.row('Zmienia', `<@${i.user.id}>`, e('korona'))], { user: i.user });
}

// ───────────── OBSŁUGA ─────────────
async function handle(i) {
  const [, akcja, id] = i.customId.split(':');
  if (akcja === 'sel') {
    const p = znajdz(i.guildId, i.values[0]);
    await i.reply(p ? odpowiedz(i.guildId, p) : ODP(TX.gone, 'info'));
    return registry.reset(i, 'faq');
  }
  if (akcja === 'other') {
    // #faq widać też przed weryfikacją, a tickety są dopiero po niej (osoba z blacklisty dostaje swój komunikat od ticketów)
    if (!ids.maRole(i.member, ['member', 'blacklisted', 'scammer']) && !ids.isTeam(i.member)) return i.reply(ODP(`**Najpierw** szybka __weryfikacja__ na ${ids.channelMention(i.guildId, 'verify')}!`, 'info'));
    return tickets.pokazFormularz(i, 'pomoc');
  }

  if (!ids.isBoss(i.member)) return i.reply(ODP(config.texts.errors.noOwner, 'err'));
  if (akcja === 'back') return i.update(ui.forEdit(widokOwnera(i.guildId)));
  if (akcja === 'add') return i.showModal(okienko());
  if (akcja === 'addM') return zapisz(i);
  if (akcja === 'editM') return zapisz(i, id);
  const p = znajdz(i.guildId, akcja === 'pick' ? i.values[0] : id);
  if (!p) return i.reply(ODP(TX.gone, 'info'));
  if (akcja === 'pick') return i.update(ui.forEdit(odpowiedz(i.guildId, p, [ui.buttons(ui.button(`fq:edit:${p.id}`, 'Zmień', e('olowek')), ui.button(`fq:del:${p.id}`, 'Usuń', e('kosz')), ui.button('fq:back', 'Powrót', e('powrot')))])));
  if (akcja === 'edit') return i.showModal(okienko(p));
  if (akcja !== 'del') return null;
  await i.deferUpdate();
  await ustawienia.ustaw(i.guildId, 'faq', lista(i.guildId).filter((x) => x.id !== p.id));
  return poZmianie(i, 'Usunięte Pytanie Z FAQ', p.q);
}

module.exports = { name: 'faq', prefix: 'fq', handle, widokOwnera };
