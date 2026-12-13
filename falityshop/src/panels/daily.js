// 💎 FalityShop︲DZIENNE LC – na #dzienne-lc wisi licznik dzisiejszego dnia (odświeża się po każdym LC),
// a po północy bot sam wrzuca podsumowanie wczorajszego dnia („W tym dniu zrealizowaliśmy X transakcji”, łączna kwota, podziękowanie)
// i przesuwa licznik pod spód. Data ostatniego raportu jest w data/legit.json → po restarcie nic się nie dubluje.
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const S = require('../settings.js');
const sales = require('../sales.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.daily;
const dzienKlucz = (offsetDni = 0) => new Date(Date.now() + offsetDni * 86400000).toLocaleDateString('sv-SE', { timeZone: config.timezone });
const ladnaData = (klucz) => {
  const [r, m, d] = klucz.split('-').map(Number);
  return new Date(Date.UTC(r, m - 1, d, 12)).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
};

const transakcje = (n) => ui.code(ui.odm(n, 'transakcję', 'transakcje', 'transakcji'));
function wiersze(st) {
  return [
    ui.row(ui.e('cart'), 'Transakcje', ui.code(st.transakcje)),
    ui.row(ui.e('money'), 'Łączna Kwota', ui.code(ui.kwota(st.obrot))),
    ui.row(ui.e('legit'), 'Legit Checki', ui.code(st.lc)),
    ui.row(ui.e('crown'), 'Najlepszy Sprzedawca', st.najlepszy ? `<@${st.najlepszy[0]}> ${ui.code(`${st.najlepszy[1]} LC`)}` : ui.code('brak')),
  ].join('\n');
}

// licznik na żywo
function buildDailyPanel() {
  const st = sales.dzienStat(dzienKlucz());
  const l = db.load('legit');
  return ui.panel({
    title: T().title,
    blocks: [ui.quote(ui.e('calendar'), T().live), wiersze(st), [ui.row(ui.e('medal'), 'Rekord Dnia', ui.code(`${l.record?.n || 0} LC`)), ui.cta(T().liveCta, ui.e('time'))].join('\n')],
    banner: 'dzienne',
  });
}
registry.register('daily', () => buildDailyPanel());

// raport z jednego dnia
function buildRaport(klucz) {
  const st = sales.dzienStat(klucz);
  const l = db.load('legit');
  const rekord = st.lc > 0 && l.record?.day === klucz;
  const blocks = [ui.row(ui.e('calendar'), 'Dzień', ui.code(ladnaData(klucz)))];
  if (st.lc || st.transakcje) {
    blocks.push(ui.quote(ui.e('cart'), `${ui.fill(T().p1, { transakcje: transakcje(st.transakcje) })}\n${ui.fill(T().p2, { obrot: ui.code(ui.kwota(st.obrot)) })}`));
    blocks.push([ui.row(ui.e('legit'), 'Legit Checki', ui.code(st.lc)), ui.row(ui.e('crown'), 'Najlepszy Sprzedawca', st.najlepszy ? `<@${st.najlepszy[0]}> ${ui.code(`${st.najlepszy[1]} LC`)}` : ui.code('brak'))].join('\n'));
  } else blocks.push(ui.quote(ui.e('info'), T().none));
  if (rekord) blocks.push(ui.quote(ui.e('fire'), T().record));
  blocks.push(ui.quote(ui.e('heart'), T().thanks));
  return ui.panel({ title: T().title, blocks, footer: T().title });
}

async function wyslijRaport(client, klucz) {
  const id = ids.channelId('daily');
  const ch = id && (await client.channels.fetch(id).catch(() => null));
  if (!ch) return false;
  await ch.send(buildRaport(klucz));
  // licznik na żywo wraca pod raport
  const panele = db.load('panels');
  const stary = panele.daily?.channelId === ch.id && (await ch.messages.fetch(panele.daily.messageId).catch(() => null));
  if (stary) await stary.delete().catch(() => {});
  delete panele.daily;
  db.save('panels');
  await registry.sendPanel(ch, 'daily').catch(() => {});
  const g = ch.guild;
  const st = sales.dzienStat(klucz);
  await log(g, 'Dzienne LC', [ui.row(ui.e('calendar'), 'Dzień', ui.code(klucz)), ui.row(ui.e('legit'), 'Legit Checki', ui.code(st.lc)), ui.row(ui.e('cart'), 'Transakcje', ui.code(st.transakcje)), ui.row(ui.e('money'), 'Łączna Kwota', ui.code(ui.kwota(st.obrot)))]);
  return true;
}

// co minutę: po północy raport za wczoraj (raz) • pierwszy start = tylko zapamiętaj dzień
let trwa = false;
async function tick(client) {
  if (trwa) return;
  trwa = true;
  try {
    const l = db.load('legit');
    const wczoraj = dzienKlucz(-1);
    if (!l.reported) {
      l.reported = wczoraj;
      db.save('legit');
      return;
    }
    if (l.reported >= wczoraj) return;
    if (S.daily()) await wyslijRaport(client, wczoraj);
    l.reported = wczoraj;
    db.save('legit');
  } catch (e) {
    console.error('⚠️ Dzienne LC:', e.message);
  } finally {
    trwa = false;
  }
}

module.exports = { buildDailyPanel, buildRaport, wyslijRaport, tick, dzienKlucz, ladnaData };
