// 💎 VanityWaluta ˈ WERYFIKACJA – panel z przyciskiem, szybkie działanie w okienku (odsiewa boty), minimalny wiek konta,
// rola „Zweryfikowany” (bez niej gracz widzi tylko #weryfikacja), licznik graczy na przycisku odświeżany sam.
// Weryfikacja wyłączona w #panel-admina → rola od razu po wejściu.
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle } = require('../lib.js');
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const S = require('../settings.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.verify;
const infoMsg = (linie, o = {}) => ui.info(linie, { footer: 'Weryfikacja', ...o }); // krótka wiadomość ze stopką sekcji

function buildVerify(guild) {
  return ui.panel({
    title: T().title,
    blocks: [`${ui.quote(ui.e('verify'), T().p1)}\n\n${ui.cta(T().cta)}`],
    rows: [ui.buttons(ui.button('vf:start', T().button, ui.e('ok')), ui.button('vf:count', ui.fill(T().count, { liczba: guild?.memberCount ?? 0 }), ui.e('users'), 'gray', true))],
    banner: 'weryfikacja',
    footer: T().footer,
  });
}
registry.register('verify', (guild) => buildVerify(guild));

// licznik graczy na przycisku – po wejściu / wyjściu (max raz na X s)
const odswiezLicznik = (client) => registry.refreshSoon(client, 'verify', (config.verify.countEvery || 60) * 1000);

async function nadajRole(member, sposob) {
  const rola = ids.roleId('member');
  if (!rola) return false;
  await member.roles.add(rola, 'Weryfikacja');
  await log(member.guild, 'Weryfikacja', [
    ui.row(ui.e('user'), 'Gracz', `<@${member.id}> ${ui.code(member.user.username)}`),
    ui.row(ui.e('calendar'), 'Konto Założone', ui.ts(member.user.createdTimestamp / 1000, 'R')),
    ui.row(ui.e('verify'), 'Sposób', ui.code(sposob)),
  ]);
  return true;
}
const gotowe = () => ui.notice(ui.fill(T().done, { serwer: config.name, cennik: ids.channelMention('cennik') }), 'ok');

// wejście na serwer: weryfikacja wyłączona = rola od razu
async function onJoin(member) {
  odswiezLicznik(member.client);
  if (!S.verify('enabled') && !member.user.bot) await nadajRole(member, 'automatycznie (weryfikacja wyłączona)').catch((e) => console.error('⚠️ Rola po wejściu:', e.message));
}
const onLeave = (member) => odswiezLicznik(member.client);

async function handle(interaction) {
  const [, akcja, a, b] = interaction.customId.split(':');
  const rola = ids.roleId('member');
  if (!rola) return interaction.reply(ui.notice(config.texts.errors.noSetup, 'err'));
  const member = interaction.member;
  if (member.roles.cache.has(rola)) return interaction.reply(ui.notice(T().already, 'info'));

  if (akcja === 'start') {
    const dni = S.verify('minAccountDays');
    if (dni > 0 && Date.now() - interaction.user.createdTimestamp < dni * 86400000) {
      await log(interaction.guild, 'Weryfikacja Odrzucona', [ui.row(ui.e('user'), 'Gracz', `<@${member.id}> ${ui.code(interaction.user.username)}`), ui.row(ui.e('calendar'), 'Konto Założone', ui.ts(interaction.user.createdTimestamp / 1000, 'R'))]);
      return interaction.reply(ui.notice(ui.fill(T().tooYoung, { dni }), 'err'));
    }
    if (!S.verify('captcha')) {
      await nadajRole(member, 'przycisk');
      return interaction.reply(gotowe());
    }
    const x = 2 + Math.floor(Math.random() * 8);
    const y = 1 + Math.floor(Math.random() * 9);
    return interaction.showModal(
      new ModalBuilder()
        .setCustomId(`vf:m:${x}:${y}`)
        .setTitle('Weryfikacja')
        .addLabelComponents(new LabelBuilder().setLabel(ui.fill(T().question, { a: x, b: y })).setTextInputComponent(new TextInputBuilder().setCustomId('wynik').setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(3).setPlaceholder('Wpisz wynik'))),
    );
  }
  if (akcja === 'm') {
    const wynik = Number((interaction.fields.getTextInputValue('wynik') || '').trim());
    if (wynik !== Number(a) + Number(b)) return interaction.reply(ui.notice(T().wrong, 'err'));
    await nadajRole(member, 'działanie');
    return interaction.reply(gotowe());
  }
  return null;
}

module.exports = { buildVerify, onJoin, onLeave, handle, odswiezLicznik };
