// Fabryki przycisków i menu w jednym stylu: „⟍ Tekst” + emotka z zestawu.
const {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder, UserSelectMenuBuilder,
} = require('discord.js');
const emojis = require('./emojis');

const PLACEHOLDER = '❌ ⟍ Nie wybrano żadnej opcji';
const MAX_BUTTONS_PER_ROW = 4;

const label = (text) => `⟍ ${text}`;

// Przycisk: domyślnie szary (Secondary). url → przycisk-link.
function button({ id, text, icon, style = ButtonStyle.Secondary, disabled = false, url }) {
  const b = new ButtonBuilder().setLabel(label(text)).setDisabled(disabled);
  if (icon) b.setEmoji(emojis.component(icon));
  if (url) return b.setStyle(ButtonStyle.Link).setURL(url);
  return b.setStyle(style).setCustomId(id);
}

// Przycisk po użyciu: wyłączony, z etykietą stanu (✓ ⟍ Wysłano).
function doneButton({ id, text }) {
  return new ButtonBuilder().setCustomId(id).setStyle(ButtonStyle.Secondary).setLabel(`✓ ${label(text)}`).setDisabled(true);
}

// Rzędy przycisków: maks. 4 w rzędzie (na telefonie 5 się ściska).
function buttonRows(...buttons) {
  const list = buttons.flat();
  const rows = [];
  for (let i = 0; i < list.length; i += MAX_BUTTONS_PER_ROW) {
    rows.push(new ActionRowBuilder().addComponents(list.slice(i, i + MAX_BUTTONS_PER_ROW)));
  }
  return rows;
}

function option({ value, text, description, icon, isDefault = false }) {
  const o = new StringSelectMenuOptionBuilder()
    .setValue(value)
    .setLabel(label(text))
    .setDescription(String(description).slice(0, 100))
    .setDefault(isDefault);
  if (icon) o.setEmoji(emojis.component(icon));
  return o;
}

// Menu wyboru: zawsze samo w rzędzie.
function selectRow({ id, options, min = 1, max = 1, disabled = false }) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(id)
    .setPlaceholder(PLACEHOLDER)
    .setMinValues(min)
    .setMaxValues(max)
    .setDisabled(disabled)
    .addOptions(options.map(option));
  return new ActionRowBuilder().addComponents(menu);
}

// Menu do formularza (bez rzędu – trafia do LabelBuilder).
function modalSelect({ id, options, required = true }) {
  return new StringSelectMenuBuilder()
    .setCustomId(id)
    .setPlaceholder(PLACEHOLDER)
    .setRequired(required)
    .addOptions(options.map(option));
}

function modalUserSelect({ id, required = true, defaults = [] }) {
  const m = new UserSelectMenuBuilder().setCustomId(id).setPlaceholder(PLACEHOLDER).setRequired(required).setMinValues(1).setMaxValues(1);
  if (defaults.length) m.setDefaultUsers(defaults);
  return m;
}

module.exports = { PLACEHOLDER, MAX_BUTTONS_PER_ROW, label, button, doneButton, buttonRows, option, selectRow, modalSelect, modalUserSelect };
