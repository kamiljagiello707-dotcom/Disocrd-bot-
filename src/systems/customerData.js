// 📝 Dane klienta potrzebne do wypłaty: walidowane, szyfrowane, widoczne tylko dla obsługi
const { User } = require('../models');
const { embed, line, quote, theme, EPHEMERAL } = require('../utils/embeds');
const { btn, row, modal } = require('../utils/discord');
const { encrypt, decrypt } = require('../utils/crypto');
const { UserError } = require('../utils/reply');
const { clean, ts } = require('../utils/format');

const FORBIDDEN = /(has[łl]o|password|passwd|token|login|pin\b|2fa|seed|fraza|private\s*key|klucz\s*prywatny)/i;
const DISCORD_TOKEN = /[\w-]{23,28}\.[\w-]{6,7}\.[\w-]{27,40}/;

function ibanValid(iban) {
  const s = iban.replace(/\s/g, '').toUpperCase();
  const full = /^\d{26}$/.test(s) ? `PL${s}` : s;
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(full)) return false;
  const rearranged = full.slice(4) + full.slice(0, 4);
  const digits = rearranged.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let rem = 0;
  for (const ch of digits) rem = (rem * 10 + Number(ch)) % 97;
  return rem === 1;
}

/** Walidacja pola „dane do wypłaty” w zależności od tego, jak wygląda wpis. */
function validateAccount(raw) {
  const v = raw.trim();
  if (v.length < 3 || v.length > 120) throw new UserError('Dane do wypłaty muszą mieć od 3 do 120 znaków.');
  const compact = v.replace(/[\s-]/g, '');
  if (/^(PL)?\d{26}$/i.test(compact) || /^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/i.test(compact)) {
    if (!ibanValid(compact)) throw new UserError('Numer konta (IBAN) jest niepoprawny – sprawdź cyfry.');
    return compact.toUpperCase();
  }
  if (v.includes('@')) {
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)) throw new UserError('Adres e-mail jest niepoprawny.');
    return v.toLowerCase();
  }
  if (/^\+?\d[\d\s-]{6,}$/.test(v)) {
    const digits = v.replace(/\D/g, '');
    if (digits.length < 9 || digits.length > 15) throw new UserError('Numer telefonu jest niepoprawny.');
    return v.startsWith('+') ? `+${digits}` : digits;
  }
  return v;
}

function assertSafe(values) {
  for (const v of values) {
    if (FORBIDDEN.test(v) || DISCORD_TOKEN.test(v)) {
      throw new UserError('Nie podawaj haseł, tokenów, kodów ani danych logowania! Obsługa **nigdy** o nie nie prosi.');
    }
  }
}

const mask = (s) => {
  const v = String(s || '');
  if (v.length <= 4) return '•'.repeat(v.length);
  return `${'•'.repeat(Math.min(12, v.length - 4))}${v.slice(-4)}`;
};

function buildPanel(guild, cfg) {
  return {
    embeds: [
      embed(cfg, {
        emoji: '☃️',
        section: 'DODAJ DANE',
        banner: true,
        description: 'Uzupełnij dane potrzebne do **wypłaty środków** – obsługa zobaczy je w Twojej wymianie i nie będzie musiała o nie pytać.',
        lines: [
          quote('🔐', 'Dane są **szyfrowane** i widoczne tylko dla uprawnionej obsługi'),
          quote('✏️', 'W każdej chwili możesz je **zmienić** lub **usunąć**'),
          quote('🚫', '**Nigdy** nie podawaj haseł, tokenów ani danych logowania'),
        ],
      }),
    ],
    components: [row(btn('cd:edit', 'Dodaj / edytuj dane', '📝', 'primary'), btn('cd:view', 'Moje dane', '👁️'), btn('cd:delete', 'Usuń dane', '🗑️', 'danger'))],
  };
}

async function read(guildId, userId) {
  const u = await User.findOne({ guildId, userId }).lean();
  if (!u?.data?.encrypted) return null;
  const d = decrypt(u.data.encrypted);
  return d ? { ...d, updatedAt: u.data.updatedAt } : null;
}

async function editModal(cfg, guildId, userId) {
  const cur = (await read(guildId, userId)) || {};
  const methods = cfg.methods.filter((m) => m.enabled);
  const fields = [];
  if (methods.length) {
    fields.push({
      id: 'method',
      type: 'select',
      label: 'Preferowana metoda wypłaty',
      options: methods.map((m) => ({ label: m.name, value: m.key, emoji: m.emoji, default: cur.method === m.key })),
    });
  }
  fields.push(
    { id: 'account', label: 'Dane do wypłaty', description: 'Nr konta / telefon BLIK / e-mail / adres portfela', value: cur.account, max: 120 },
    { id: 'holder', label: 'Odbiorca (imię i nazwisko / nazwa)', value: cur.holder, required: false, max: 80 },
    { id: 'nick', label: 'Nick na platformie / serwerze', value: cur.nick, required: false, max: 60 },
    { id: 'notes', label: 'Dodatkowe informacje', style: 'paragraph', value: cur.notes, required: false, max: 300 },
  );
  return modal('cd:form', '📝 Dane do wypłaty', fields);
}

async function save(guildId, userId, cfg, input) {
  const values = [input.account, input.holder, input.nick, input.notes].map((v) => String(v || ''));
  assertSafe(values);
  const account = validateAccount(input.account || '');
  if (input.method && !cfg.methods.some((m) => m.key === input.method)) throw new UserError('Wybrana metoda nie istnieje.');
  const data = {
    method: input.method || '',
    account,
    holder: clean(input.holder).slice(0, 80),
    nick: clean(input.nick).slice(0, 60),
    notes: clean(input.notes).slice(0, 300),
  };
  const methodName = cfg.methods.find((m) => m.key === data.method)?.name || '';
  await User.updateOne(
    { guildId, userId },
    { $set: { 'data.encrypted': encrypt(data), 'data.method': methodName, 'data.updatedAt': new Date() } },
    { upsert: true },
  );
  return data;
}

async function remove(guildId, userId) {
  const res = await User.updateOne({ guildId, userId, 'data.encrypted': { $ne: null } }, { $set: { 'data.encrypted': null, 'data.method': '', 'data.updatedAt': new Date() } });
  return res.modifiedCount > 0;
}

/** Widok dla klienta (zamaskowany) albo dla obsługi (pełny). */
function view(cfg, data, { full = false, userId } = {}) {
  if (!data) {
    return {
      embeds: [embed(cfg, { emoji: '📝', section: 'DANE KLIENTA', color: theme.colors.warning, description: `${userId ? `<@${userId}> nie uzupełnił` : 'Nie uzupełniłeś'} jeszcze danych.` })],
      flags: EPHEMERAL,
    };
  }
  const methodName = cfg.methods.find((m) => m.key === data.method)?.name || data.method || null;
  return {
    embeds: [
      embed(cfg, {
        emoji: '📝',
        section: full ? 'DANE KLIENTA (POUFNE)' : 'MOJE DANE',
        color: full ? theme.colors.info : cfg.branding.color,
        lines: [
          userId ? line('👤', 'Klient', `<@${userId}>`, { code: false }) : null,
          line('💳', 'Metoda wypłaty', methodName),
          line('🏦', 'Dane do wypłaty', full ? data.account : mask(data.account)),
          line('🧾', 'Odbiorca', data.holder || null),
          line('🎮', 'Nick', data.nick || null),
          data.notes ? quote('📝', data.notes) : null,
          line('🕒', 'Aktualizacja', ts(data.updatedAt, 'R'), { code: false }),
        ],
        footer: full ? 'Dane poufne – nie przekazuj ich dalej. Podgląd zapisano w logach.' : undefined,
      }),
    ],
    flags: EPHEMERAL,
  };
}

module.exports = { buildPanel, editModal, save, remove, read, view, validateAccount, ibanValid, assertSafe };
