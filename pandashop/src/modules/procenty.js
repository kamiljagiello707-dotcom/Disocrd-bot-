// 🐼 PandaShop︲PROCENTY (#procenty) i REGULAMIN SPRZEDAWCY (#regulamin-sprzedawca).
// Procenty: ile % zarobku sprzedawcy idzie dla sklepu – osobno dla każdej rangi sprzedawcy. Pod panelem „Zmień Procenty”
// (tylko administracja) → zapis w bazie, log na #zmiany (Było / Jest), panel i rozliczenia odświeżają się same.
// Własny procent pojedynczej osoby ustawiasz w Panelu Admina → Sprzedawcy.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const { Guild, Seller } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const RANGI = () => config.team.sellerRanks;
const nazwa = (key) => config.roles.find((r) => r.key === key)?.name || key;

// ───────────── PANEL #procenty ─────────────
async function panelProcentow(guild) {
  const tx = config.texts.percents;
  const mapa = await sellers.procentyMapa(guild.id);
  const wlasne = await Seller.countDocuments({ guildId: guild.id, active: true, commission: { $ne: null } });
  return ui.panel({
    title: tx.title,
    blocks: [
      [
        ui.quote(tx.body, e('percent')),
        '',
        ...RANGI().map((r) => ui.row(nazwa(r), ui.code(`${mapa[r]}% dla sklepu`))),
        wlasne ? ui.row('Własny Procent Ma', ui.code(ui.odm(wlasne, 'osoba', 'osoby', 'osób'))) : null,
        '',
        ui.cta(tx.cta),
      ]
        .filter((x) => x !== null)
        .join('\n'),
    ],
    rows: [ui.buttons(ui.button('pr:zmien', tx.button, e('pencil')), ui.button('pr:moj', 'Mój Procent', e('search')))],
    banner: 'procenty',
    footer: 'Procenty',
  });
}
registry.register('percents', panelProcentow);

// ───────────── PANEL #regulamin-sprzedawca ─────────────
function panelRegulaminu() {
  const tx = config.texts.sellerRules;
  return ui.panel({
    title: tx.title,
    blocks: [tx.lines.map((l) => ui.quote(l, e('scroll'))).join('\n')],
    rows: ui.stack(ui.button('pr:regulamin', tx.read, e('info'))),
    banner: 'regSprzedawcy',
    footer: 'Regulamin Sprzedawcy',
  });
}
registry.register('sellerRules', panelRegulaminu);

const IKONY = ['ticket', 'ok', 'card', 'shield', 'info'];
function pelnyRegulamin() {
  const bloki = [];
  config.sellers.rules.forEach((r, n) => {
    if (n) bloki.push('sep');
    bloki.push([ui.sekcja(e(IKONY[n] || 'info'), `${n + 1}. ${r.title}:`), ...r.lines.map((l) => ui.li(l))].join('\n'));
  });
  bloki.push('sep', ui.cta(`**Sprzedając** u nas, akceptujesz __regulamin sprzedawcy__ ${ui.marka()}!`));
  return ui.panel({ title: 'Regulamin Sprzedawcy', blocks: bloki, ephemeral: true, footer: 'Regulamin Sprzedawcy' });
}

// ───────────── PRZYCISKI ─────────────
async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (akcja === 'regulamin') return i.reply(pelnyRegulamin());
  if (akcja === 'moj') {
    if (!ids.isStaff(i.member)) return i.reply(ui.notice(config.texts.errors.noStaff, 'err'));
    const pct = await sellers.procentDla(i.guild, i.user.id);
    const s = await Seller.findOne({ guildId: i.guildId, userId: i.user.id }).lean();
    return i.reply(ui.notice(`Od Twojego zarobku **${ui.code(`${pct}%`)}** idzie dla sklepu${s?.commission !== null && s?.commission !== undefined ? ' (Twój __własny__ procent)' : ''}. Przy zarobku ${ui.code('10.00 PLN')} oddajesz ${ui.code(ui.zl(sellers.prowizja(1000, pct)))}.`, 'info', 'Mój Procent'));
  }
  if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'zmien') {
    const mapa = await sellers.procentyMapa(i.guildId);
    return i.showModal(ui.modal('pr:zapisz', 'Zmień Procenty', RANGI().slice(0, 5).map((r) => ({ id: r, label: `${nazwa(r)} - % dla sklepu`.slice(0, 45), value: String(mapa[r]), placeholder: 'od 0 do 100', max: 5 }))));
  }
  if (akcja === 'zapisz') {
    const stare = await sellers.procentyMapa(i.guildId);
    const nowe = {};
    for (const r of RANGI().slice(0, 5)) {
      const v = Number(String(ui.wartosc(i, r)).replace(',', '.').replace('%', '').trim());
      if (!Number.isFinite(v) || v < 0 || v > 100) return i.reply(ui.notice(`Ups, zły procent dla **${nazwa(r)}** - wpisz liczbę __od 0 do 100__.`, 'err'));
      nowe[r] = Math.round(v * 10) / 10;
    }
    await Guild.updateOne({ guildId: i.guildId }, { $set: Object.fromEntries(Object.entries(nowe).map(([k, v]) => [`commission.${k}`, v])) }, { upsert: true });
    const zmiany = RANGI().filter((r) => stare[r] !== nowe[r]);
    registry.refreshSoon(i.guild, 'percents', 500);
    registry.refreshSoon(i.guild, 'settlements', 1000);
    if (zmiany.length) await log(i.guild, 'zmiany', 'Zmiana Procentów', [...zmiany.map((r) => ui.row(nazwa(r), `${ui.code(`${stare[r]}%`)} ➜ ${ui.code(`${nowe[r]}%`)}`)), ui.row('Zmienił', `<@${i.user.id}>`)], { user: i.user });
    return i.reply(ui.notice(zmiany.length ? `**Zapisane!** Nowe procenty liczą się od __następnej__ sprzedaży.` : 'Nic się **nie zmieniło**.', 'ok', 'Procenty'));
  }
  return null;
}

module.exports = { name: 'procenty', prefix: 'pr', handle };
