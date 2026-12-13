const { EmbedBuilder, MessageFlags } = require('discord.js');
const theme = require('../config/theme');

const S = theme.sep;
const EPHEMERAL = MessageFlags.Ephemeral;

/** "❄️ EXCHANGE × WYMIANA" */
function heading(cfg, section, emoji) {
  const b = cfg?.branding || {};
  return `${emoji || b.emoji || '❄️'} ${b.name || 'EXCHANGE'} × ${section}`.toUpperCase();
}

/** > 💸 ︲ **Kwota:** `100,00 PLN` */
function line(emoji, label, value, { code = true } = {}) {
  const empty = value === null || value === undefined || value === '';
  const v = empty ? 'Brak' : String(value);
  const shown = code && !empty ? `\`${v.replace(/`/g, 'ˋ')}\`` : empty ? '`Brak`' : v;
  return `> ${emoji} ${S} **${label}:** ${shown}`;
}

/** > ℹ️ ︲ tekst */
const quote = (emoji, text) => `> ${emoji} ${S} ${text}`;

/**
 * Embed w stylu bota.
 * @param {object} cfg konfiguracja serwera
 * @param {object} o
 */
function embed(cfg, { emoji, section, title, description, lines, blocks, color, fields, image, thumbnail, footer, timestamp = true, banner = false, url } = {}) {
  const e = new EmbedBuilder().setColor(color ?? cfg?.branding?.color ?? theme.colors.primary);
  if (title !== null) e.setTitle(title || heading(cfg, section || 'INFORMACJA', emoji));
  if (url) e.setURL(url);
  const parts = [];
  if (description) parts.push(description);
  if (lines?.length) parts.push(lines.filter(Boolean).join('\n'));
  for (const b of blocks || []) if (b) parts.push(Array.isArray(b) ? b.filter(Boolean).join('\n') : b);
  const desc = parts.join('\n\n').slice(0, 4096);
  if (desc) e.setDescription(desc);
  if (fields?.length) e.addFields(fields.slice(0, 25));
  const bannerUrl = cfg?.branding?.bannerUrl;
  if (image) e.setImage(image);
  else if (banner && bannerUrl) e.setImage(bannerUrl);
  if (thumbnail) e.setThumbnail(thumbnail);
  e.setFooter({ text: footer || cfg?.branding?.footer || 'Exchange Shop' });
  if (timestamp) e.setTimestamp();
  return fit(e);
}

const MAX_TOTAL = 6000; // limit Discorda na łączną długość embeda

function embedSize(d) {
  return (d.title?.length || 0) + (d.description?.length || 0) + (d.footer?.text?.length || 0) + (d.author?.name?.length || 0) + (d.fields || []).reduce((s, f) => s + f.name.length + f.value.length, 0);
}

/** Przycina embed do limitu 6000 znaków: najpierw ostatnie pola (z dopiskiem), potem opis. */
function fit(e) {
  const d = e.data;
  if (embedSize(d) <= MAX_TOTAL) return e;
  const fields = d.fields || [];
  let removed = 0;
  while (fields.length && embedSize(d) > MAX_TOTAL - 120) {
    fields.pop();
    removed++;
  }
  if (removed) fields.push({ name: '➕ Więcej', value: `> … i jeszcze **${removed}** pozycji – nie zmieściły się w tej wiadomości.`, inline: false });
  const over = embedSize(d) - MAX_TOTAL;
  if (over > 0 && d.description) d.description = `${d.description.slice(0, Math.max(0, d.description.length - over - 1))}…`;
  return e;
}

const ICONS = { error: ['❌', theme.colors.danger], success: ['✅', theme.colors.success], info: ['ℹ️', theme.colors.primary], warning: ['⚠️', theme.colors.warning] };

/** Krótka odpowiedź (domyślnie prywatna). */
function notice(text, type = 'error', { ephemeral = true, components } = {}) {
  const [icon, color] = ICONS[type] || ICONS.info;
  const payload = { embeds: [new EmbedBuilder().setColor(color).setDescription(`${icon} ${S} ${text}`)] };
  if (components) payload.components = components;
  if (ephemeral) payload.flags = EPHEMERAL;
  return payload;
}

module.exports = { S, EPHEMERAL, heading, line, quote, embed, notice, theme, fit };
