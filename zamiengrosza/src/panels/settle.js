// 🪙 ZamieńGrosza︲ROZLICZENIA – kto ile wymienił i ile prowizji oddaje. Liczy się samo od ostatniego rozliczenia:
// exchanger: zebrana prowizja − jego udział % = oddaje serwerowi • realizator: partnerstwa × stawka.
// „Rozlicz” = zapis w historii, PV z podsumowaniem do osoby, log – i liczenie od zera.
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const sales = require('../sales.js');
const partners = require('./partners.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.settle;
const ST = () => db.load('settle');
const r2 = sales.r2;

// stan jednej osoby od ostatniego rozliczenia
function stan(uid) {
  const od = ST().since[uid] || 0;
  const sp = sales.sprzedawca(uid, od);
  const zostaje = r2((sp.prowizje * (config.rozliczenia.udzial || 0)) / 100);
  const pa = partners.ilePartnerstw(uid, od);
  return { od, sprzedaz: sp.kasa, transakcje: sp.sprzedaz.length, prowizje: sp.prowizje, prowizja: zostaje, oddaje: r2(sp.prowizje - zostaje), partnerstwa: pa, zaPartnerstwa: r2(pa * (config.partners.stawka || 0)) };
}
// osoby, które mają coś do rozliczenia
function doRozliczenia() {
  const kto = new Set();
  for (const x of sales.lista()) if (x.sellerId) kto.add(x.sellerId);
  for (const x of db.load('partners').list) kto.add(x.by);
  return [...kto].map((id) => ({ id, ...stan(id) })).filter((s) => s.transakcje || s.partnerstwa).sort((a, b) => b.sprzedaz + b.zaPartnerstwa - (a.sprzedaz + a.zaPartnerstwa));
}

function buildSettlePanel(guild) {
  const lista = doRozliczenia();
  const suma = (k) => r2(lista.reduce((a, x) => a + x[k], 0));
  const nazwa = (id) => guild?.members?.cache?.get(id)?.displayName || id;
  return ui.panel({
    title: T().title,
    blocks: [
      ui.quote(ui.e('money'), T().p1),
      [
        ui.row(ui.e('users'), 'Do Rozliczenia', ui.code(`${ui.odm(lista.length, 'osoba', 'osoby', 'osób')}`)),
        ui.row(ui.e('exchange'), 'Wymienione', ui.code(ui.kwota(suma('sprzedaz')))),
        ui.row(ui.e('chart'), 'Zebrana Prowizja', ui.code(ui.kwota(suma('prowizje')))),
        ui.row(ui.e('wallet'), 'Oddają Serwerowi', ui.code(ui.kwota(suma('oddaje')))),
        ui.row(ui.e('handshake'), 'Za Partnerstwa', ui.code(ui.kwota(suma('zaPartnerstwa')))),
      ].join('\n'),
      ui.cta(lista.length ? T().cta : T().none),
    ],
    rows: lista.length
      ? [ui.select('st:pick', T().placeholder, lista.slice(0, 25).map((x) => ({ label: nazwa(x.id), value: x.id, plain: true, description: `${ui.kwota(x.sprzedaz)} . ${ui.odm(x.partnerstwa, 'partnerstwo', 'partnerstwa', 'partnerstw')}` })))]
      : [],
    banner: 'rozliczenia',
  });
}
registry.register('settle', (guild) => buildSettlePanel(guild));

function wiersze(uid, s) {
  return [
    ui.row(ui.e('user'), 'Osoba', `<@${uid}>`),
    ui.row(ui.e('calendar'), 'Od', s.od ? ui.ts(s.od, 'f') : ui.code('początku')),
    ui.row(ui.e('exchange'), 'Wymienione', ui.code(`${ui.kwota(s.sprzedaz)} . ${ui.odm(s.transakcje, 'wymiana', 'wymiany', 'wymian')}`)),
    ui.row(ui.e('chart'), 'Zebrana Prowizja', ui.code(ui.kwota(s.prowizje))),
    ui.row(ui.e('tag'), `Zostaje U Niego (${config.rozliczenia.udzial}%)`, ui.code(ui.kwota(s.prowizja))),
    ui.row(ui.e('wallet'), 'Oddaje Serwerowi', ui.code(ui.kwota(s.oddaje))),
    ui.row(ui.e('handshake'), 'Partnerstwa', ui.code(`${s.partnerstwa} x ${ui.kwota(config.partners.stawka)} = ${ui.kwota(s.zaPartnerstwa)}`)),
  ].join('\n');
}

function buildKarta(uid) {
  const s = stan(uid);
  return ui.panel({
    title: T().title,
    blocks: [wiersze(uid, s)],
    rows: [ui.buttons(ui.button(`st:do:${uid}`, 'Rozlicz', ui.e('ok'), 'green'), ui.button('st:hist', 'Historia', ui.e('scroll')))],
    ephemeral: true,
  });
}

function buildHistoria() {
  const h = ST().history.slice(-10).reverse();
  return ui.panel({
    title: 'Historia Rozliczeń',
    blocks: [h.length ? h.map((x, i) => `${i + 1}. <@${x.uid}> · ${ui.code(`oddał ${ui.kwota(x.oddaje)}`)} · ${ui.code(`${x.partnerstwa} partn.`)} · ${ui.ts(x.at, 'd')} · <@${x.by}>`).join('\n') : ui.quote(ui.e('info'), '**Jeszcze** nikt nie był __rozliczany__.')],
    ephemeral: true,
  });
}

async function rozlicz(interaction, uid) {
  const s = stan(uid);
  const st = ST();
  st.since[uid] = ui.now();
  st.history = [...st.history, { uid, by: interaction.user.id, at: ui.now(), sprzedaz: s.sprzedaz, prowizje: s.prowizje, oddaje: s.oddaje, prowizja: s.prowizja, partnerstwa: s.partnerstwa, zaPartnerstwa: s.zaPartnerstwa }].slice(-1000);
  db.save('settle');
  const user = await interaction.client.users.fetch(uid).catch(() => null);
  if (user) await user.send(ui.panel({ title: T().title, blocks: [ui.quote(ui.e('money'), T().dm), wiersze(uid, s)] })).catch(() => {});
  await interaction.update(ui.forEdit(ui.notice(ui.fill(T().done, { user: `<@${uid}>` }), 'ok')));
  registry.refreshSoon(interaction.client, 'settle', 1000);
  return log(interaction.guild, 'Rozliczenie', [wiersze(uid, s), ui.row(ui.e('hammer'), 'Rozliczył', `<@${interaction.user.id}>`)]);
}

async function handle(interaction) {
  if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
  const [, akcja, uid] = interaction.customId.split(':');
  if (akcja === 'pick') {
    await interaction.reply(buildKarta(interaction.values[0]));
    return registry.reset(interaction, 'settle');
  }
  if (akcja === 'do') return rozlicz(interaction, uid);
  if (akcja === 'hist') return interaction.reply(buildHistoria());
  return null;
}

module.exports = { stan, doRozliczenia, buildSettlePanel, buildKarta, handle };
