// 🐼 PandaShop︲DROP i DROP INFO: raz na X godzin losujesz nagrodę (pusto / rabat % / kasa na dowolny tryb).
// Rabat = osobisty kod PD-XXXXXX do wpisania w formularzu zakupu • kasa = nagroda do odebrania na tickecie.
// Cooldown liczony z bazy (działa po restarcie), młode konta nie losują, wygrane lecą na #drop-staty, a o północy – podsumowanie dnia.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const kasa = require('../services/kasa.js');
const nagrody = require('../services/nagrody.js');
const rabaty = require('./rabaty.js');
const { DropRoll, Counter } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const D = config.drop;
const T = () => config.texts.drop;
const TI = () => config.texts.dropInfo;
const H = 60 * 60 * 1000;
const DZIEN = 24 * H;
const wTrakcie = new Set(); // klik-klik w tej samej sekundzie nie da dwóch losowań

const szansa = (n) => `${String(n).replace('.', ',')}%`;
const suma = () => D.rewards.reduce((s, r) => s + r.chance, 0);

function losuj() {
  let x = Math.random() * suma();
  for (const r of D.rewards) {
    x -= r.chance;
    if (x < 0) return r;
  }
  return D.rewards[0];
}

// ───────────── PANELE ─────────────
function panelDropa() {
  return ui.panel({
    title: T().title,
    blocks: [[ui.quote(ui.fill(T().body, { h: D.cooldownH }), e('gift')), '', ui.cta(T().cta)].join('\n')],
    rows: [ui.buttons(ui.button('dr:los', T().button, e('gift')))],
    banner: 'drop',
    footer: 'Drop',
  });
}
registry.register('drop', panelDropa);

function panelDropInfo() {
  const lista = [...D.rewards].sort((a, b) => b.chance - a.chance);
  return ui.panel({
    title: TI().title,
    blocks: [
      [
        ui.quote(TI().body, e('info')),
        '',
        ...lista.map((r) => ui.row(r.label, ui.code(szansa(r.chance)))),
        '',
        ui.row('Drop Co', ui.code(`${D.cooldownH} h`)),
        D.minAccountDays ? ui.row('Konto Starsze Niż', ui.code(ui.odm(D.minAccountDays, 'dzień', 'dni', 'dni'))) : null,
        ui.row('Kod Rabatowy Ważny', ui.code(`${D.codeValidH} h`)),
        ui.row('Kasę Odbierzesz Do', ui.code(`${config.rewards.validDays} dni`)),
        '',
        ui.cta(TI().cta),
      ]
        .filter((x) => x !== null)
        .join('\n'),
    ],
    rows: [ui.buttons(ui.button('dr:moje', 'Moje Dropy', e('chart')), ui.button('ng:moje', 'Moje Nagrody', e('gift')))],
    banner: 'dropInfo',
    footer: 'Drop Info',
  });
}
registry.register('dropInfo', panelDropInfo);

// ───────────── LOSOWANIE ─────────────
async function sprawdz(i) {
  if (!D.enabled) return 'Drop jest **chwilowo wyłączony** - wpadnij __później__!';
  if (await require('./blacklist.js').czyNaLiscie(i.guildId, i.user.id)) return config.texts.errors.blacklisted;
  if (D.minAccountDays && Date.now() - i.user.createdTimestamp < D.minAccountDays * DZIEN) return `Twoje konto jest **za młode** - drop od ${ui.code(ui.odm(D.minAccountDays, 'dnia', 'dni', 'dni'))} na Discordzie.`;
  if (D.clientsOnly && !ids.maRole(i.member, ['client'])) return `Drop jest **tylko dla klientów** - zrób __pierwszy zakup__ i wbijaj!`;
  const ost = await DropRoll.findOne({ guildId: i.guildId, userId: i.user.id }).sort({ createdAt: -1 }).lean();
  const kiedy = ost && ost.createdAt.getTime() + D.cooldownH * H;
  if (kiedy && kiedy > Date.now()) return `Wolniej, wolniej! **Następny drop** ${ui.ts(kiedy / 1000)}.`;
  return null;
}

async function los(i) {
  if (wTrakcie.has(i.user.id)) return i.reply(ui.notice('Spokojnie, **już losujemy**...', 'info'));
  wTrakcie.add(i.user.id);
  try {
    const blok = await sprawdz(i);
    if (blok) return i.reply(ui.notice(blok, 'err', 'Drop'));
    await i.deferReply({ flags: ui.EPH });
    const r = losuj();
    let ref = '';
    let wynik;
    const nastepny = ui.ts((Date.now() + D.cooldownH * H) / 1000);
    if (r.type === 'rabat') {
      ref = await rabaty.kodOsobisty(i.guildId, i.user.id, r.pct, D.codeValidH, 'drop');
      wynik = ui.panel({
        title: 'Drop',
        blocks: [[ui.quote(`**Trafiłeś!** Wypadł Ci __${r.label}__ na kolejny zakup!`, e('gift')), '', ui.row('Twój Kod', ui.code(ref)), ui.row('Rabat', ui.code(`${r.pct}%`)), ui.row('Ważny Do', ui.ts((Date.now() + D.codeValidH * H) / 1000, 'f')), '', ui.cta(`**Wpisz** kod w __formularzu zakupu__ na ${ids.channelMention(i.guildId, 'tickets', '#tickety')}. Następny drop ${nastepny}.`)].join('\n')],
        ephemeral: true,
        footer: 'Drop',
      });
    } else if (r.type === 'kasa') {
      const n = await nagrody.daj(i.guild, { userId: i.user.id, source: 'drop', label: r.label, kasa: r.kasa });
      ref = n.code;
      wynik = ui.panel({
        title: 'Drop',
        blocks: [[ui.quote(`**Grubo!** Wypadło Ci __${kasa.pelna(r.kasa)}__ na **dowolny tryb**!`, e('gift')), '', nagrody.jakOdebrac(i.guildId, n), '', ui.cta(`**Kliknij** __**poniżej**__ i odbierz kaskę na tickecie. Następny drop ${nastepny}.`)].join('\n')],
        rows: [ui.buttons(nagrody.przycisk(n))],
        ephemeral: true,
        footer: 'Drop',
      });
    } else {
      wynik = ui.panel({ title: 'Drop', blocks: [[ui.quote('**Pusto** tym razem... Nie poddawaj się - **następnym razem** może wpaść __grubo__!', e('gift')), '', ui.cta(`**Następny drop** ${nastepny}.`)].join('\n')], ephemeral: true, footer: 'Drop' });
    }
    await DropRoll.create({ guildId: i.guildId, userId: i.user.id, rewardId: r.id, label: r.label, type: r.type, ref, day: ui.dzien() });
    await i.editReply(ui.forEdit(wynik));
    if (r.type !== 'nic') {
      await log(i.guild, 'drop', 'Wygrana Z Dropa', [ui.row('Osoba', kto(i.user)), ui.row('Nagroda', ui.code(r.label)), ui.row('Szansa', ui.code(szansa(r.chance))), ui.row(r.type === 'rabat' ? 'Kod Rabatowy' : 'Kod Nagrody', ui.code(ref))], { user: i.user });
      // rzadkie wygrane (≤ 5%) bot ogłasza na kanale dropa – panel wraca na dół
      if (r.chance <= 5 && i.channel) {
        await i.channel.send(ui.info([ui.quote(`**Ale farta!** <@${i.user.id}> wylosował __${r.label}__ z dropa!`, e('party'))], { mentions: { users: [i.user.id] }, footer: 'Drop' })).catch(() => {});
        sticky.poWiadomosci(i.channel, 'drop', 1500);
      }
    }
    return null;
  } finally {
    wTrakcie.delete(i.user.id);
  }
}

async function moje(i) {
  const lista = await DropRoll.find({ guildId: i.guildId, userId: i.user.id }).sort({ createdAt: -1 }).limit(10).lean();
  const wszystkie = await DropRoll.countDocuments({ guildId: i.guildId, userId: i.user.id });
  const wygrane = await DropRoll.countDocuments({ guildId: i.guildId, userId: i.user.id, type: { $ne: 'nic' } });
  const kiedy = lista[0] && lista[0].createdAt.getTime() + D.cooldownH * H;
  return i.reply(
    ui.panel({
      title: 'Moje Dropy',
      blocks: [
        [ui.row('Losowań', ui.code(wszystkie)), ui.row('Wygranych', ui.code(wygrane)), ui.row('Następny Drop', kiedy && kiedy > Date.now() ? ui.ts(kiedy / 1000) : ui.code('Teraz!'))].join('\n'),
        lista.length ? lista.map((d) => ui.li(`${ui.code(d.label)} ${ui.ts(d.createdAt)}`)).join('\n') : null,
      ],
      ephemeral: true,
      footer: 'Drop',
    }),
  );
}

async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (akcja === 'los') return los(i);
  if (akcja === 'moje') return moje(i);
  return null;
}

// ───────────── PODSUMOWANIE DNIA na #drop-staty (raz dziennie, po północy – liczy wczorajsze losowania) ─────────────
async function tick(guild) {
  const teraz = new Date();
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: config.timezone, hour: '2-digit', hour12: false }).format(teraz));
  if (h !== 0) return;
  const wczoraj = ui.dzien(new Date(teraz.getTime() - 2 * H));
  if (wczoraj === ui.dzien(teraz)) return;
  if ((await Counter.nastepny(`${guild.id}:dropDzien:${wczoraj}`)) !== 1) return; // już wysłane (atomowo, także po restarcie)
  const lista = await DropRoll.aggregate([{ $match: { guildId: guild.id, day: wczoraj } }, { $group: { _id: '$rewardId', label: { $first: '$label' }, n: { $sum: 1 } } }, { $sort: { n: -1 } }]);
  if (!lista.length) return;
  const razem = lista.reduce((s, x) => s + x.n, 0);
  const osob = (await DropRoll.distinct('userId', { guildId: guild.id, day: wczoraj })).length;
  await log(guild, 'drop', `Drop - Podsumowanie ${wczoraj}`, [ui.row('Losowań', ui.code(razem)), ui.row('Osób', ui.code(osob)), '', ...lista.map((x) => ui.row(x.label, ui.code(x.n)))]);
}

module.exports = { name: 'drop', prefix: 'dr', handle, tick };
