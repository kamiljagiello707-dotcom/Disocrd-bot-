// Krótkie budowanie formularzy (modal): pola tekstowe, wybór z listy, osoba, zdjęcia
const {
  ModalBuilder,
  LabelBuilder,
  TextInputBuilder,
  TextInputStyle,
  StringSelectMenuBuilder,
  UserSelectMenuBuilder,
  FileUploadBuilder,
  TextDisplayBuilder,
} = require('./lib');
const { eo } = require('../ui/emoji');

function label(nazwa, opis) {
  const l = new LabelBuilder().setLabel(String(nazwa).slice(0, 45));
  if (opis) l.setDescription(String(opis).slice(0, 100));
  return l;
}

function pole(nazwa, id, { dlugie = false, placeholder, max = 100, min, wymagane = true, wartosc, opis } = {}) {
  const t = new TextInputBuilder()
    .setCustomId(id)
    .setStyle(dlugie ? TextInputStyle.Paragraph : TextInputStyle.Short)
    .setRequired(wymagane)
    .setMaxLength(max);
  if (placeholder) t.setPlaceholder(String(placeholder).slice(0, 100));
  if (min) t.setMinLength(min);
  if (wartosc != null && wartosc !== '') t.setValue(String(wartosc).slice(0, max));
  return label(nazwa, opis).setTextInputComponent(t);
}

function wybor(nazwa, id, opcje, { opis, wymagane = true, min = 1, max = 1, placeholder } = {}) {
  const s = new StringSelectMenuBuilder().setCustomId(id).setRequired(wymagane).setMinValues(wymagane ? min : 0).setMaxValues(max);
  if (placeholder) s.setPlaceholder(placeholder);
  s.addOptions(
    opcje.slice(0, 25).map((o) => ({
      label: String(o.label).slice(0, 100),
      value: String(o.value),
      ...(o.description ? { description: String(o.description).slice(0, 100) } : {}),
      ...(o.emoji ? { emoji: eo(o.emoji) } : {}),
      ...(o.default ? { default: true } : {}),
    })),
  );
  return label(nazwa, opis).setStringSelectMenuComponent(s);
}

function osoba(nazwa, id, { opis, wymagane = false } = {}) {
  return label(nazwa, opis).setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId(id).setRequired(wymagane).setMinValues(wymagane ? 1 : 0).setMaxValues(1));
}

function zdjecia(nazwa, id, { opis, wymagane = false, max = 10 } = {}) {
  return label(nazwa, opis).setFileUploadComponent(new FileUploadBuilder().setCustomId(id).setRequired(wymagane).setMinValues(wymagane ? 1 : 0).setMaxValues(max));
}

// formularz: elementy to LabelBuilder albo zwykły tekst (string → opis u góry)
function modal(id, tytul, ...elementy) {
  const m = new ModalBuilder().setCustomId(id).setTitle(String(tytul).slice(0, 45));
  for (const el of elementy.flat().filter(Boolean)) {
    if (typeof el === 'string') m.addTextDisplayComponents(new TextDisplayBuilder().setContent(el));
    else m.addLabelComponents(el);
  }
  return m;
}

// odczyt pól bez wyjątków
const tekst = (i, id) => {
  try {
    return (i.fields.getTextInputValue(id) || '').trim();
  } catch {
    return '';
  }
};
const wybrane = (i, id) => {
  try {
    return [...(i.fields.getStringSelectValues(id) || [])];
  } catch {
    return [];
  }
};
const wybranaOsoba = (i, id) => {
  try {
    return i.fields.getSelectedUsers(id)?.first() || null;
  } catch {
    return null;
  }
};

module.exports = { pole, wybor, osoba, zdjecia, modal, tekst, wybrane, wybranaOsoba };
