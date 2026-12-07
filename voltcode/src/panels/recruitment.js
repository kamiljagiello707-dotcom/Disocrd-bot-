// ⚡ VoltCode ▸ REKRUTACJA – wybór stanowiska → krótkie podanie w okienku → karta na #podania z Przyjmij / Odrzuć.
// Przyjęcie = rola stanowiska + PV z gratulacjami, odrzucenie = powód na PV. Stanowiska otwierasz i zamykasz w #panel-admina.
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const S = require('../settings.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.recruitment;
const R = () => db.load('recruitment');
const zapisz = () => db.save('recruitment');
const pozycje = () => config.recruitment.positions.map((p) => S.pozycja(p.id));
const otwarte = () => pozycje().filter((p) => p.open);

function buildRecruitment() {
  const lista = otwarte();
  return ui.panel({
    title: T().title,
    lead: T().lead,
    blocks: [[ui.row(ui.e('users'), 'Szukamy', lista.length ? lista.map((p) => ui.code(p.name)).join(' ') : ui.code('teraz nikogo')), ui.row(ui.e('clock'), 'Odpowiadamy', ui.code('do 48 h'))].join('\n'), ui.cta(T().cta)],
    rows: [ui.select('rc:pick', `${ui.raw('search')} ${T().placeholder}`, lista.map((p) => ({ label: p.name, value: p.id, emoji: ui.e(p.emoji) })), { disabled: !lista.length })],
    banner: 'rekrutacja',
    footer: 'Rekrutacja',
  });
}
registry.register('recruitment', () => buildRecruitment());

const STATUS = { pending: ['st_new', 'Czeka na decyzję'], accepted: ['st_done', 'Przyjęte'], rejected: ['no', 'Odrzucone'] };
function buildPodanie(a) {
  const p = S.pozycja(a.pos);
  const [ikona, label] = STATUS[a.status];
  const krotkie = [];
  const dlugie = [];
  for (const q of config.recruitment.questions) {
    const v = a.answers[q.id];
    if (!v) continue;
    if (q.style === 'paragraph') dlugie.push(`${ui.sub(ui.e('pencil'), q.label.replace(/\?$/, ''))}\n\`\`\`\n${v.replace(/```/g, 'ˋˋˋ')}\n\`\`\``);
    else krotkie.push(ui.row(ui.e('info'), q.label.replace(/\?$/, ''), ui.code(v)));
  }
  const decyzja = a.status !== 'pending' ? ui.row(ui.e('hammer'), 'Decyzja', `<@${a.by}>${a.reason ? ` ${ui.sep()} ${ui.code(a.reason)}` : ''}`) : null;
  return ui.panel({
    title: `Podanie #${a.id}`,
    section: 'Rekrutacja',
    lead: `<@${a.userId}> chce dołączyć jako **${p?.name || a.pos}**.`,
    thumb: a.avatar,
    blocks: [[ui.row(ui.e(ikona), 'Status', ui.code(label)), ui.row(ui.e('calendar'), 'Konto od', ui.ts(a.created, 'R')), decyzja, ...krotkie].filter(Boolean).join('\n'), ...dlugie],
    rows: a.status === 'pending' ? [ui.buttons(ui.button(`rc:acc:${a.id}`, 'Przyjmij', ui.e('ok'), 'green'), ui.button(`rc:rej:${a.id}`, 'Odrzuć', ui.e('no'), 'red'))] : [],
    footer: 'Podania',
    mentions: { parse: [] },
  });
}

function modal(p) {
  const m = new ModalBuilder().setCustomId(`rc:send:${p.id}`).setTitle(ui.tnij(`Podanie: ${p.name}`, 45));
  for (const q of config.recruitment.questions.slice(0, 5)) {
    const i = new TextInputBuilder().setCustomId(q.id).setStyle(q.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short).setRequired(q.required !== false).setMaxLength(q.max || 200);
    if (q.placeholder) i.setPlaceholder(q.placeholder);
    m.addLabelComponents(new LabelBuilder().setLabel(ui.tnij(q.label, 45)).setTextInputComponent(i));
  }
  return m;
}

async function odswiezKarte(client, a) {
  const ch = await client.channels.fetch(a.channelId).catch(() => null);
  const msg = ch && (await ch.messages.fetch(a.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(buildPodanie(a))).catch(() => {});
}

async function decyzja(interaction, a, status, reason = null) {
  a.status = status;
  a.by = interaction.user.id;
  a.reason = reason;
  a.decidedAt = ui.now();
  zapisz();
  const p = S.pozycja(a.pos);
  let rolaOk = false;
  if (status === 'accepted') {
    const rola = ids.roleId(`pos_${a.pos}`);
    const m = rola && (await interaction.guild.members.fetch(a.userId).catch(() => null));
    if (m) rolaOk = Boolean(await m.roles.add(rola, `Rekrutacja: ${p?.name}`).catch(() => null));
  }
  const u = await interaction.client.users.fetch(a.userId).catch(() => null);
  const tekst = ui.fill(status === 'accepted' ? T().accepted : T().rejected, { stanowisko: ui.code(p?.name || a.pos), marka: ui.marka() });
  const dm = u && (await u.send(ui.panel({ title: status === 'accepted' ? 'Witaj W Zespole' : 'Decyzja W Sprawie Podania', section: 'Rekrutacja', lead: tekst, blocks: reason ? [ui.row(ui.e('scroll'), 'Powód', ui.code(reason))] : [], footer: 'Rekrutacja' })).catch(() => null));
  await interaction.update(ui.forEdit(buildPodanie(a)));
  await interaction.followUp(ui.notice(`${status === 'accepted' ? '**Przyjęty!**' : '**Odrzucone.**'} ${dm ? 'Wysłałem PV.' : 'PV zablokowane.'}${status === 'accepted' && !rolaOk ? ' Roli nie nadałem – wpisz /setup.' : ''}`, status === 'accepted' ? 'ok' : 'info')).catch(() => {});
  return log(interaction.guild, status === 'accepted' ? 'Podanie Przyjęte' : 'Podanie Odrzucone', [ui.row(ui.e('user'), 'Kandydat', `<@${a.userId}>`), ui.row(ui.e('folder'), 'Stanowisko', ui.code(p?.name || a.pos)), ui.row(ui.e('hammer'), 'Decyzja', `<@${interaction.user.id}>`), reason ? ui.row(ui.e('scroll'), 'Powód', ui.code(reason)) : null]);
}

async function handle(interaction) {
  const [, akcja, a1] = interaction.customId.split(':');
  const r = R();
  const uid = interaction.user.id;
  if (akcja === 'pick') {
    const odp = await (async () => {
      const p = S.pozycja(interaction.values[0]);
      if (!p?.open) return interaction.reply(ui.notice(T().closed, 'warn'));
      if (Object.values(r.apps).some((a) => a.userId === uid && a.status === 'pending')) return interaction.reply(ui.notice(T().pending, 'warn'));
      const za = (r.last[uid] || 0) + config.recruitment.cooldownDays * 86400;
      if (ui.now() < za) return interaction.reply(ui.notice(ui.fill(T().cooldown, { czas: ui.ts(za, 'R') }), 'warn'));
      return interaction.showModal(modal(p));
    })();
    await registry.reset(interaction, 'recruitment');
    return odp;
  }
  if (akcja === 'send') {
    const p = S.pozycja(a1);
    if (!p?.open) return interaction.reply(ui.notice(T().closed, 'warn'));
    const id = ids.channelId('applications');
    const ch = id && (await interaction.guild.channels.fetch(id).catch(() => null));
    if (!ch) return interaction.reply(ui.notice(config.texts.errors.noSetup, 'err'));
    const answers = {};
    for (const q of config.recruitment.questions.slice(0, 5)) answers[q.id] = (interaction.fields.getTextInputValue(q.id) || '').trim();
    r.counter += 1;
    const a = { id: r.counter, userId: uid, avatar: interaction.user.displayAvatarURL({ extension: 'png', size: 256 }), created: Math.floor(interaction.user.createdTimestamp / 1000), pos: p.id, answers, status: 'pending', at: ui.now() };
    const msg = await ch.send(buildPodanie(a)).catch((e) => console.error('⚠️ Podanie:', e.message));
    if (!msg) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    Object.assign(a, { channelId: ch.id, messageId: msg.id });
    r.apps[a.id] = a;
    r.last[uid] = ui.now();
    zapisz();
    return interaction.reply(ui.notice(T().sent, 'ok'));
  }
  // decyzje – tylko administracja
  if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
  const a = r.apps[a1];
  if (!a) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
  if (a.status !== 'pending' && akcja !== 'rejm') return interaction.reply(ui.notice('To podanie ma **już decyzję**.', 'info'));
  if (akcja === 'acc') return decyzja(interaction, a, 'accepted');
  if (akcja === 'rej')
    return interaction.showModal(
      new ModalBuilder()
        .setCustomId(`rc:rejm:${a.id}`)
        .setTitle(`Odrzuć podanie #${a.id}`)
        .addLabelComponents(new LabelBuilder().setLabel('Powód (dostanie go kandydat)').setTextInputComponent(new TextInputBuilder().setCustomId('powod').setStyle(TextInputStyle.Paragraph).setRequired(false).setMaxLength(300).setPlaceholder('np. Za mało doświadczenia – wróć za miesiąc!'))),
    );
  if (akcja === 'rejm') {
    if (a.status !== 'pending') return interaction.reply(ui.notice('To podanie ma **już decyzję**.', 'info'));
    return decyzja(interaction, a, 'rejected', (interaction.fields.getTextInputValue('powod') || '').trim().slice(0, 300) || null);
  }
  return null;
}

module.exports = { buildRecruitment, buildPodanie, handle, pozycje, odswiezKarte };
