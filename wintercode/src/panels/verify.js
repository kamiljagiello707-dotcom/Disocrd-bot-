// ❄️ WinterCode︲WERYFIKACJA (jak w AquaCode) – 1 zdanie + szare „pssst!” + przycisk → rola Zweryfikowany
// (z nią widać resztę serwera). Opcjonalnie (verify.captcha: true) kod z obrazka z limitem prób. Wiek konta, logi.
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');
const captcha = require('../captcha.js');
const { log } = require('../logs.js');

const T = () => config.texts.verify;
const V = () => db.load('verify');
const zapisz = () => db.save('verify');
const VC = () => config.verify;

// ───────────── panel ─────────────
function buildVerifyPanel() {
  return ui.panel({
    title: T().title,
    blocks: [[ui.quote(ui.e('ok'), T().p1), '', ui.cta(T().cta)].join('\n')],
    rows: [ui.buttons(ui.button('wr:start', T().button, ui.e('ok')))],
    banner: 'weryfikacja',
    footer: T().footer,
  });
}
registry.register('verify', () => buildVerifyPanel());


// ───────────── captcha ─────────────
function nowyKod(uid) {
  const v = V();
  // stare, porzucone kody (ponad dobę) wylatują z bazy
  for (const [id, p] of Object.entries(v.pending)) if (ui.now() - (p.at || 0) > 86400 && !(p.lockUntil > ui.now())) delete v.pending[id];
  const p = (v.pending[uid] ||= { proby: 0 });
  p.kod = captcha.losujKod(VC().codeLength);
  p.at = ui.now();
  zapisz();
  return p;
}

function buildCaptcha(p, dopisek) {
  const obraz = captcha.rysuj(p.kod);
  const linie = [
    dopisek ? ui.quote(ui.e('warn'), dopisek) : ui.quote(ui.e('search'), T().captcha),
    obraz ? null : `\`\`\`\n${[...p.kod].join(' ')}\n\`\`\``, // bez canvas – kod tekstem
  ].filter((x) => x !== null);
  return ui.panel({
    title: T().title,
    blocks: [linie.join('\n')],
    media: obraz ? { name: 'captcha.png', buffer: obraz } : null,
    rows: [ui.buttons(ui.button('wr:code', 'Wpisz Kod', ui.e('pencil')), ui.button('wr:new', 'Nowy Kod', ui.e('refresh')))],
    footer: T().footer,
    ephemeral: true,
  });
}

// po weryfikacji: 1 zdanie z linkiem do cennika
const buildUdane = () => ui.notice(ui.fill(T().ok, { cennik: ids.channelMention('pricing') }), 'ok');

// edycja prywatnej wiadomości (podmiana obrazka captcha) – stare załączniki znikają
const doEdycji = ui.naNowo;
// odpowiedź z okienka: jak przyszło z wiadomości captcha – podmieniamy ją, jak nie – nowa prywatna wiadomość
const odpowiedz = (interaction, p) => (interaction.isFromMessage?.() ? interaction.update(doEdycji(p)) : interaction.reply(p));

function okienko() {
  const n = VC().codeLength;
  const pole = new TextInputBuilder().setCustomId('kod').setStyle(TextInputStyle.Short).setRequired(true).setMinLength(n).setMaxLength(n + 4).setPlaceholder('np. K7MP2');
  return new ModalBuilder().setCustomId('wr:modal').setTitle('Weryfikacja').addLabelComponents(new LabelBuilder().setLabel('Kod z obrazka').setTextInputComponent(pole));
}

// rola Zweryfikowany + log (wspólne dla kliknięcia i captchy)
async function zweryfikuj(interaction, proby) {
  const uid = interaction.user.id;
  try {
    await interaction.member.roles.add(ids.roleId('member'), 'Weryfikacja');
  } catch (e) {
    console.error('⚠️ Rola weryfikacji:', e.message);
    return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
  }
  const v = V();
  delete v.pending[uid];
  v.count += 1;
  zapisz();
  await odpowiedz(interaction, buildUdane());
  require('./codes.js').powitalny(interaction.member).catch((e) => console.error('⚠️ Kod powitalny:', e.message)); // kod na start na PV (jak włączony)
  return log(interaction.guild, 'Weryfikacja', [
    ui.row(ui.e('user'), 'Kto', `<@${uid}> ${ui.code(interaction.user.username)}`),
    ui.row(ui.e('calendar'), 'Konto Założone', ui.ts(Math.floor(interaction.user.createdTimestamp / 1000), 'R')),
    VC().captcha ? ui.row(ui.e('ok'), 'Próby', ui.code(proby)) : null,
    ui.row(ui.e('chart'), 'Zweryfikowanych', ui.code(v.count)),
  ].filter(Boolean));
}

// ───────────── obsługa wr:* ─────────────
async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  const uid = interaction.user.id;
  const rola = ids.roleId('member');
  if (!VC().enabled || !rola) return interaction.reply(ui.notice(T().noRole, 'err'));
  if (interaction.member?.roles?.cache?.has(rola)) return interaction.reply(ui.notice(T().already, 'info'));
  const v = V();
  const p = v.pending[uid];
  if (p?.lockUntil > ui.now()) return interaction.reply(ui.notice(ui.fill(T().locked, { czas: ui.ts(p.lockUntil, 'R') }), 'err'));

  if (akcja === 'start') {
    const dni = VC().minAccountDays;
    if (dni && Date.now() - interaction.user.createdTimestamp < dni * 86400000) {
      await log(interaction.guild, 'Weryfikacja Odrzucona', [
        ui.row(ui.e('user'), 'Kto', `<@${uid}> ${ui.code(interaction.user.username)}`),
        ui.row(ui.e('calendar'), 'Konto Założone', ui.ts(Math.floor(interaction.user.createdTimestamp / 1000), 'R')),
      ]);
      return interaction.reply(ui.notice(ui.fill(T().young, { dni }), 'err'));
    }
    if (!VC().captcha) return zweryfikuj(interaction, 1); // jedno kliknięcie – jak w AquaCode
    if (p?.lockUntil) Object.assign(p, { lockUntil: null, proby: 0 }); // blokada minęła – liczymy od nowa
    return interaction.reply(buildCaptcha(nowyKod(uid)));
  }
  if (akcja === 'new') return interaction.update(doEdycji(buildCaptcha(nowyKod(uid))));
  if (akcja === 'code') {
    if (!p?.kod) return interaction.update(doEdycji(buildCaptcha(nowyKod(uid))));
    return interaction.showModal(okienko());
  }
  if (akcja === 'modal') {
    if (!p?.kod) return odpowiedz(interaction, buildCaptcha(nowyKod(uid), T().expired));
    const wpis = String(interaction.fields.getTextInputValue('kod') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (ui.now() - p.at > VC().codeMinutes * 60) return odpowiedz(interaction, buildCaptcha(nowyKod(uid), T().expired));
    if (wpis === p.kod) return zweryfikuj(interaction, p.proby + 1);
    p.proby += 1;
    if (p.proby >= VC().tries) {
      p.lockUntil = ui.now() + VC().lockMinutes * 60;
      p.proby = 0;
      zapisz();
      return odpowiedz(interaction, ui.notice(ui.fill(T().locked, { czas: ui.ts(p.lockUntil, 'R') }), 'err'));
    }
    const zostalo = VC().tries - p.proby;
    const np = nowyKod(uid);
    return odpowiedz(interaction, buildCaptcha(np, ui.fill(T().wrong, { proby: ui.code(ui.odm(zostalo, 'próba', 'próby', 'prób')) })));
  }
  return null;
}

module.exports = { buildVerifyPanel, buildCaptcha, handle };
