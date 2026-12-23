// 💧 Anatrade™︲KODY RABATOWE (Panel Admina → Kody Rabatowe i /kod): lista działających kodów, nowy kod i wyłączanie.
// Samo liczenie i używanie kodów siedzi w services/kody.js, a pole na kod jest w formularzu zakupu.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const kody = require('../services/kody.js');
const { log } = require('../logs.js');

const { e } = ui;
const C = config.codes;
const MAX_UZYC = 10000;
const MAX_DNI = 365;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const uzycia = (d) => (d.maxUses ? `${d.uses}/${d.maxUses}` : `${d.uses}`);

async function widok(guildId) {
  const lista = await kody.lista(guildId);
  return ui.panel({
    title: 'Kody Rabatowe',
    blocks: [lista.length ? lista.map((d) => ui.li(`${ui.code(d.code)} **-${d.pct}%** - użyte ${ui.code(uzycia(d))}${d.expiresAt ? `, koniec ${ui.ts(d.expiresAt)}` : ''}`, e('procent'))).join('\n') : ui.quote('**Nie ma** teraz żadnego __kodu__.', e('info'))],
    rows: [lista.length ? ui.select('rb:del', 'Wybierz kod do wyłączenia...', lista.map((d) => ({ label: `${d.code} -${d.pct}%`, value: d.code, emoji: e('procent') }))) : null, ui.buttons(ui.button('rb:new', 'Nowy Kod', e('plus')))],
    ephemeral: true,
    footer: 'Kody Rabatowe',
  });
}
const okienko = () =>
  ui.modal('rb:newM', 'Nowy Kod', [
    { id: 'code', label: 'Kod', placeholder: 'np. KASKA10', min: 2, max: 20 },
    { id: 'pct', label: 'Ile % Taniej?', placeholder: 'np. 10', max: 3 },
    { id: 'uses', label: 'Ile Osób Może Go Użyć? (Opcjonalnie)', description: 'Puste = bez limitu, każda osoba i tak raz', placeholder: 'np. 20', required: false, max: 5 },
    { id: 'czas', label: 'Jak Długo Działa? (Opcjonalnie)', description: 'Puste = do wyłączenia', placeholder: 'np. 24h albo 7d', required: false, max: 12 },
  ]);
// wspólne dla okienka i komendy: teksty → liczby → kod → gotowa odpowiedź
async function zWpisu(guild, { code: wpis, pct: proc, uses, czas }, byId) {
  const code = kody.zapis(wpis);
  const pct = Number(String(proc).replace('%', '').trim());
  const maxUses = Number(uses || 0);
  const ms = czas ? ui.czas(czas) : 0;
  if (!kody.WZOR.test(code)) return ODP(`**Kod** to od ${ui.code(2)} do ${ui.code(20)} liter i cyfr, np. __KASKA10__.`, 'err');
  if (!Number.isInteger(pct) || pct < 1 || pct > C.maxPct) return ODP(`**Procent** wpisz jako liczbę od ${ui.code(1)} do ${ui.code(C.maxPct)}.`, 'err');
  if (!Number.isInteger(maxUses) || maxUses < 0 || maxUses > MAX_UZYC) return ODP('**Liczbę osób** wpisz jako liczbę, np. __20__.', 'err');
  if (czas && !ms) return ODP(`**Czas** wpisz tak: ${ui.code('24h')} albo ${ui.code('7d')}.`, 'err');
  if (ms > MAX_DNI * 24 * 60 * 60 * 1000) return ODP(`**Kod** może działać najdłużej ${ui.code(ui.odm(MAX_DNI, 'dzień', 'dni', 'dni'))}.`, 'err');
  const d = await kody.dodaj(guild.id, { code, pct, maxUses, expiresAt: ms ? new Date(Date.now() + ms) : null }, byId);
  if (!d) return ODP(`**Kod** ${ui.code(code)} już __działa__.`, 'err');
  await log(guild, 'ogolne', 'Nowy Kod Rabatowy', [ui.row('Kod', ui.code(code), e('procent')), ui.row('Taniej O', ui.code(`${pct}%`), e('cena')), maxUses ? ui.row('Dla Ilu Osób', ui.code(maxUses), e('osoby')) : null, d.expiresAt ? ui.row('Koniec', ui.ts(d.expiresAt, 'f'), e('zegar')) : null, ui.row('Dodaje', `<@${byId}>`, e('korona'))]);
  return ODP(`**Kod** ${ui.code(code)} na __-${pct}%__ już działa!`);
}
// → gotowa odpowiedź
async function wylacz(guild, wpis, byId) {
  const d = await kody.usun(guild.id, kody.zapis(wpis));
  if (!d) return ODP('**Nie ma** takiego __kodu__.', 'err');
  await log(guild, 'ogolne', 'Kod Wyłączony', [ui.row('Kod', ui.code(d.code), e('procent')), ui.row('Użyte', ui.code(uzycia(d)), e('koszyk')), ui.row('Wyłącza', `<@${byId}>`, e('korona'))]);
  return ODP(`**Kod** ${ui.code(d.code)} już __nie działa__.`);
}

async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  if (akcja === 'new') return i.showModal(okienko());
  if (akcja === 'newM') {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forEdit(await zWpisu(i.guild, { code: ui.wartosc(i, 'code'), pct: ui.wartosc(i, 'pct'), uses: ui.wartosc(i, 'uses'), czas: ui.wartosc(i, 'czas') }, i.user.id)));
  }
  if (akcja === 'del') {
    await i.deferUpdate();
    const odp = await wylacz(i.guild, i.values[0], i.user.id);
    await i.editReply(ui.forEdit(await widok(i.guildId)));
    return i.followUp(odp);
  }
  return null;
}

module.exports = { name: 'kody rabatowe', prefix: 'rb', handle, widok, zWpisu, wylacz };
