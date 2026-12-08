const test = require('node:test');
const assert = require('node:assert/strict');
const { ComponentType, MessageFlags, ButtonStyle } = require('discord.js');
const builder = require('../utils/messageBuilder');
const ui = require('../utils/components');
const f = require('../utils/format');
const emojis = require('../utils/emojis');
const { toSmallCaps, toBold } = require('../utils/smallcaps');
const { checkPayload, textOf } = require('./mocks');

const guild = { name: 'MyServer' };
const types = (p) => p.components.at(-1).toJSON().components.map((c) => c.type);
const T = ComponentType;

test('pełny układ: nagłówek, bloki, zdjęcie, przyciski, stopka – z separatorami tylko pomiędzy', () => {
  const p = checkPayload(builder.build({
    guild, emoji: '👋', title: 'Powitalnia', blocks: ['> a', '> b'], image: 'https://x/y.png',
    rows: ui.buttonRows(ui.button({ id: 'a:b', text: 'Regulamin', icon: 'regulamin' })), pings: ['<@1>', '<@&2>'],
  }));
  assert.deepEqual(types(p), [T.TextDisplay, T.Separator, T.TextDisplay, T.Separator, T.TextDisplay, T.Separator, T.MediaGallery, T.Separator, T.ActionRow, T.Separator, T.TextDisplay]);
  assert.equal(p.components[0].toJSON().content, '<@1> <@&2>');
  assert.deepEqual(p.allowedMentions, { parse: [], users: ['1'], roles: ['2'], repliedUser: false });
  assert.equal(p.components.at(-1).toJSON().accent_color, require('../config').accentColor);
});

test('brak zdjęcia i przycisków = brak tych elementów i ich separatorów', () => {
  const p = checkPayload(builder.build({ guild, title: 'Test', blocks: ['> a'] }));
  assert.deepEqual(types(p), [T.TextDisplay, T.Separator, T.TextDisplay, T.Separator, T.TextDisplay]);
  assert.equal(p.components.length, 1);
  assert.ok(!('files' in p));
});

test('puste bloki są pomijane (bez pustych komponentów)', () => {
  const p = checkPayload(builder.build({ guild, title: 'Test', blocks: ['> a', '', null, '   '] }));
  assert.equal(types(p).filter((t) => t === T.TextDisplay).length, 3);
});

test('nagłówek: kapitaliki serwera i pogrubiona nazwa funkcji; stopka z rokiem', () => {
  const p = builder.build({ guild: { name: 'Moja Łódź' }, emoji: '🎫', title: 'Zgłoszenia', blocks: ['> x'] });
  const items = p.components.at(-1).toJSON().components;
  assert.equal(items[0].content, `# \`\`\`🎫 ︲ ${toSmallCaps('Moja Łódź')} × ${toBold('Zgłoszenia')}\`\`\``);
  assert.match(items.at(-1).content, new RegExp(`^-# .+ © ${new Date().getFullYear()} Moja Łódź × \\*\\*Zgłoszenia\\*\\*$`));
});

test('ephemeral: flagi IsComponentsV2 | Ephemeral, edycja bez Ephemeral', () => {
  assert.equal(builder.error(guild, 'x').flags, MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral);
  assert.equal(builder.edit({ guild, title: 'T', blocks: ['> x'] }).flags, MessageFlags.IsComponentsV2);
  assert.match(textOf(builder.error(guild, 'Coś')), /> ❌ ︲ Coś/);
  assert.match(textOf(builder.success(guild, 'OK')), /> ✅ ︲ OK/);
});

test('limit 4000 znaków: najdłuższy blok jest skracany', () => {
  const p = checkPayload(builder.build({ guild, title: 'T', blocks: ['> ' + 'a'.repeat(6000), '> krótki'] }));
  assert.ok(builder.textLength(p.components.map((c) => c.toJSON())) <= 4000);
  assert.match(textOf(p), /…/);
  assert.match(textOf(p), /krótki/);
});

test('limit 40 komponentów: zbyt wiele przycisków rzuca błąd', () => {
  const buttons = Array.from({ length: 40 }, (_, i) => ui.button({ id: `x:${i}`, text: String(i) }));
  assert.throws(() => builder.build({ guild, title: 'T', blocks: ['> x'], rows: ui.buttonRows(buttons) }), /limit 40/);
});

test('maks. 4 przyciski w rzędzie', () => {
  const five = Array.from({ length: 5 }, (_, i) => ui.button({ id: `x:${i}`, text: String(i) }));
  assert.equal(ui.buttonRows(five).length, 2);
  const { ActionRowBuilder } = require('discord.js');
  assert.throws(() => builder.build({ guild, title: 'T', blocks: ['> x'], rows: [new ActionRowBuilder().addComponents(five)] }), /4 przyciski/);
});

test('przyciski szare z „⟍”, menu z placeholderem, przycisk po użyciu wyłączony', () => {
  const b = ui.button({ id: 'a:b', text: 'Wyślij', icon: 'tak' }).toJSON();
  assert.equal(b.style, ButtonStyle.Secondary);
  assert.equal(b.label, '⟍ Wyślij');
  const done = ui.doneButton({ id: 'a:b', text: 'Wysłano' }).toJSON();
  assert.equal(done.label, '✓ ⟍ Wysłano');
  assert.equal(done.disabled, true);
  const menu = ui.selectRow({ id: 'a:c', options: [{ value: 'x', text: 'X', description: 'y'.repeat(150), icon: 'info' }] }).toJSON().components[0];
  assert.equal(menu.placeholder, '❌ ⟍ Nie wybrano żadnej opcji');
  assert.equal(menu.options[0].description.length, 100);
});

test('blok z akcesorium (sekcja) i przyciski przypięte do bloku', () => {
  const p = checkPayload(builder.build({
    guild, title: 'T',
    blocks: [{ text: '> a', thumbnail: 'https://x/a.png' }, { text: '> b', rows: ui.buttonRows(ui.button({ id: 'x:y', text: 'Powiadom' })) }],
  }));
  assert.deepEqual(types(p), [T.TextDisplay, T.Separator, T.Section, T.Separator, T.TextDisplay, T.ActionRow, T.Separator, T.TextDisplay]);
});

test('plik (np. transkrypt) w miejscu zdjęcia', () => {
  const p = checkPayload(builder.build({ guild, title: 'T', blocks: ['> a'], file: { buffer: Buffer.from('x'), name: 'a.html' } }));
  assert.ok(types(p).includes(T.File));
  assert.equal(p.files.length, 1);
});

test('małe kapitaliki i pogrubienie z polskimi znakami', () => {
  assert.equal(toSmallCaps('MyServer'), 'ᴍʏꜱᴇʀᴠᴇʀ');
  assert.equal(toBold('Powitalnia'), '𝗣𝗢𝗪𝗜𝗧𝗔𝗟𝗡𝗜𝗔');
  assert.equal(toBold('Ó'), '𝗢́');
  assert.equal(toBold('ł'), '𝗟̷');
  assert.equal(toSmallCaps('Ł'), 'ʟ̷');
  assert.equal(toBold('0'), '𝟬');
  assert.equal(toSmallCaps('a-1!'), 'ᴀ-1!');
});

test('format pl-PL i emotki :nazwa:', () => {
  assert.equal(f.number(1234), '1 234');
  assert.equal(f.money(1234.5), '1 234,50 zł');
  assert.equal(emojis.parse(':ticket: <t:123:R> :nieznana:'), '🎫 <t:123:R> :nieznana:');
  emojis.setLoaded({ ticket: { id: '99', name: 'cb_ticket', animated: false } });
  assert.equal(emojis.parse(':ticket:'), '<:cb_ticket:99>');
  assert.equal(emojis.parse('<:cb_ticket:99>'), '<:cb_ticket:99>');
  emojis.setLoaded({});
  assert.equal(f.esc('**x** _y_'), '\\*\\*x\\*\\* \\_y\\_');
});
