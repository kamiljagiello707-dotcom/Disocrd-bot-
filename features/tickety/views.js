// Widoki ticketów. Każdy zwraca gotową wiadomość z messageBuildera albo formularz.
const {
  LabelBuilder, ModalBuilder, TextInputBuilder, TextInputStyle,
} = require('discord.js');
const config = require('../../config');
const builder = require('../../utils/messageBuilder');
const ui = require('../../utils/components');
const f = require('../../utils/format');
const service = require('./service');

const TITLE = 'Tickety';
const EMOJI = '🎫';
const cfg = () => config.tickets;
const num = (n) => `#${f.pad(n)}`;

// ── Panel ──────────────────────────────────────────────────────────────
function panel(guild) {
  return builder.build({
    guild, emoji: EMOJI, title: TITLE,
    blocks: [[
      f.line(':ticket:', 'Potrzebujesz **pomocy**?'),
      f.line(':strzalka_prawo:', '__Wybierz__ kategorię z listy poniżej.'),
    ].join('\n')],
    image: cfg().banner,
    rows: [ui.selectRow({
      id: 'tickety:open',
      options: cfg().categories.map((c) => ({ value: c.id, text: c.label, description: c.description, icon: c.icon })),
    })],
  });
}

// ── Formularz zgłoszenia ───────────────────────────────────────────────
function formModal(cat) {
  const modal = new ModalBuilder().setCustomId(`tickety:form:${cat.id}`).setTitle(ui.label(cat.label).slice(0, 45));
  const labels = [];
  if (cat.reportUser) {
    labels.push(new LabelBuilder().setLabel('Zgłaszana osoba').setDescription('Wybierz osobę, której dotyczy zgłoszenie.')
      .setUserSelectMenuComponent(ui.modalUserSelect({ id: 'osoba' })));
  }
  for (const field of cat.fields) {
    const input = new TextInputBuilder().setCustomId(field.id)
      .setStyle(field.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
      .setRequired(field.required !== false)
      .setMaxLength(field.max ?? 1000);
    if (field.min) input.setMinLength(field.min);
    if (field.placeholder) input.setPlaceholder(field.placeholder);
    labels.push(new LabelBuilder().setLabel(field.label).setDescription(field.description).setTextInputComponent(input));
  }
  labels.push(new LabelBuilder().setLabel('Priorytet').setDescription('Jak pilna jest Twoja sprawa?')
    .setStringSelectMenuComponent(ui.modalSelect({
      id: 'priorytet',
      options: cfg().priorities.map((p) => ({ value: p.id, text: p.label, description: p.description, icon: p.icon, isDefault: Boolean(p.default) })),
    })));
  return modal.addLabelComponents(labels.slice(0, 5));
}

// ── Wiadomość w kanale ticketu ─────────────────────────────────────────
function ticketInfoLines(t) {
  const cat = service.category(t.category);
  const lines = [
    f.title(':ticket:', `Zgłoszenie ${num(t.number)}`),
    f.fieldRaw(':osoba:', 'Autor', `<@${t.userId}>`),
    f.field(':folder:', 'Kategoria', cat?.label ?? t.category),
    f.field(':strzalka_prawo:', 'Priorytet', service.priority(t.priority).label),
  ];
  if (t.reportedId) lines.push(f.fieldRaw(':zakaz:', 'Zgłaszany', `<@${t.reportedId}>`));
  lines.push(t.claimedBy ? f.fieldRaw(':support:', 'Obsługuje', `<@${t.claimedBy}>`) : f.field(':support:', 'Obsługuje', 'czeka na obsługę'));
  lines.push(f.fieldRaw(':zegar:', 'Utworzono', f.ts(t.createdAt, 'R')));
  return lines.join('\n');
}

function formLines(t) {
  const cat = service.category(t.category);
  const lines = [f.title(':lista:', 'Formularz')];
  for (const field of cat?.fields ?? []) {
    const value = (t.fields[field.id] ?? '').trim();
    if (!value) continue;
    if (field.style === 'paragraph') lines.push(f.line(':olowek:', `**${field.label}:**`), f.quoteBlock(value));
    else lines.push(f.field(':olowek:', field.label, f.esc(value)));
  }
  lines.push(f.hint(':info:', 'Obsługa odpowie najszybciej, jak to możliwe.'));
  return lines.join('\n');
}

function manageRow() {
  return ui.selectRow({
    id: 'tickety:manage',
    options: [
      { value: 'claim', text: 'Przejmij', description: 'Obsługa: zajmij się tym zgłoszeniem.', icon: 'support' },
      { value: 'add', text: 'Dodaj osobę', description: 'Obsługa: daj komuś dostęp do zgłoszenia.', icon: 'plus' },
      { value: 'remove', text: 'Usuń osobę', description: 'Obsługa: odbierz komuś dostęp do zgłoszenia.', icon: 'osoby' },
      { value: 'close', text: 'Zamknij', description: 'Zamknij zgłoszenie i zapisz transkrypt.', icon: 'klodka_zamknieta' },
    ],
  });
}

function ticketMessage(guild, t, { avatar, pings } = {}) {
  return builder.build({
    guild, emoji: EMOJI, title: TITLE,
    pings,
    blocks: [
      avatar ? { text: ticketInfoLines(t), thumbnail: avatar } : ticketInfoLines(t),
      formLines(t),
    ],
    rows: [manageRow()],
  });
}

// Krótka informacja w kanale (bez przycisków).
function notice(guild, lines) {
  return builder.build({ guild, emoji: EMOJI, title: TITLE, blocks: [lines.join('\n')] });
}

// ── Formularze obsługi ─────────────────────────────────────────────────
function memberModal(action, channelId) {
  const add = action === 'add';
  return new ModalBuilder().setCustomId(`tickety:${action}:${channelId}`).setTitle(ui.label(add ? 'Dodaj osobę' : 'Usuń osobę'))
    .addLabelComponents(new LabelBuilder()
      .setLabel(add ? 'Osoba do dodania' : 'Osoba do usunięcia')
      .setDescription(add ? 'Ta osoba zobaczy kanał i będzie mogła pisać.' : 'Ta osoba straci dostęp do kanału.')
      .setUserSelectMenuComponent(ui.modalUserSelect({ id: 'osoba' })));
}

function closeModal(channelId) {
  return new ModalBuilder().setCustomId(`tickety:close:${channelId}`).setTitle(ui.label('Zamknij zgłoszenie'))
    .addLabelComponents(new LabelBuilder()
      .setLabel('Powód zamknięcia')
      .setDescription('Trafi do logów i do wiadomości dla autora.')
      .setTextInputComponent(new TextInputBuilder().setCustomId('powod').setStyle(TextInputStyle.Paragraph)
        .setRequired(false).setMaxLength(300).setValue('Sprawa została rozwiązana.')));
}

// ── Logi i DM ──────────────────────────────────────────────────────────
function logOpen(guild, t) {
  const cat = service.category(t.category);
  return builder.build({
    guild, emoji: '📥', title: TITLE,
    blocks: [[
      f.title(':folder:', `Otwarto zgłoszenie ${num(t.number)}`),
      f.fieldRaw(':osoba:', 'Autor', `<@${t.userId}>`),
      f.fieldRaw(':konto:', 'ID autora', f.code(t.userId)),
      f.field(':lista:', 'Kategoria', cat?.label ?? t.category),
      f.fieldRaw(':hashtag:', 'Kanał', `<#${t.channelId}>`),
      f.fieldRaw(':zegar:', 'Utworzono', f.ts(t.createdAt, 'f')),
    ].join('\n')],
  });
}

function closeLines(t, heading) {
  const cat = service.category(t.category);
  return [
    f.title(':klodka_zamknieta:', heading),
    f.field(':folder:', 'Kategoria', cat?.label ?? t.category),
    f.fieldRaw(':support:', 'Obsługiwał', t.claimedBy ? `<@${t.claimedBy}>` : '__nikt__'),
    f.fieldRaw(':mlotek:', 'Zamknął', `<@${t.closedBy}>`),
    f.field(':olowek:', 'Powód', f.esc(f.truncate(t.closeReason, 300))),
    f.fieldRaw(':zegar:', 'Zamknięto', f.ts(t.closedAt, 'f')),
  ].join('\n');
}

function logClose(guild, t, transcript) {
  return builder.build({
    guild, emoji: '📤', title: TITLE,
    blocks: [
      closeLines(t, `Zamknięto zgłoszenie ${num(t.number)}`),
      [f.fieldRaw(':osoba:', 'Autor', `<@${t.userId}>`), f.fieldRaw(':konto:', 'ID autora', f.code(t.userId)), f.fieldRaw(':kalendarz:', 'Otwarto', f.ts(t.createdAt, 'f'))].join('\n'),
    ],
    file: transcript ? { buffer: transcript, name: `transkrypt-${f.pad(t.number)}.html` } : undefined,
  });
}

function dmClosed(guild, t, transcript) {
  return builder.build({
    guild, emoji: EMOJI, title: TITLE,
    blocks: [closeLines(t, `Twoje zgłoszenie ${num(t.number)} zostało zamknięte`) + '\n' + f.hint(':info:', 'Zapis rozmowy znajdziesz w pliku poniżej.')],
    file: transcript ? { buffer: transcript, name: `transkrypt-${f.pad(t.number)}.html` } : undefined,
  });
}

module.exports = { TITLE, EMOJI, panel, formModal, ticketMessage, notice, memberModal, closeModal, logOpen, logClose, dmClosed };
