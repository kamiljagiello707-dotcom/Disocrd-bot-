// ❄️ Wygląd bota: kolory, separatory i emoji używane we wszystkich wiadomościach.
// Nazwę sklepu, kolor główny i baner admin zmienia komendą /admin branding (zapis w MongoDB).

module.exports = {
  sep: '︲',
  divider: '❄ ━━━━━━━━━━━━━━━━━━━━━━ ❄',
  colors: {
    primary: 0x38bdf8,
    ice: 0x7dd3fc,
    deep: 0x1d4ed8,
    success: 0x22c55e,
    warning: 0xfbbf24,
    danger: 0xef4444,
    info: 0xa78bfa,
    gold: 0xfacc15,
    neutral: 0x64748b,
  },
  // statusy wymian (kolejność = kolejność w procesie)
  exchangeStatus: {
    pending: { label: 'Oczekuje na obsługę', emoji: '⏳', color: 0xfbbf24 },
    in_progress: { label: 'W trakcie realizacji', emoji: '🔄', color: 0x38bdf8 },
    awaiting_confirmation: { label: 'Oczekuje na potwierdzenie', emoji: '📨', color: 0xa78bfa },
    completed: { label: 'Zrealizowana', emoji: '✅', color: 0x22c55e },
    cancelled: { label: 'Anulowana', emoji: '❌', color: 0xef4444 },
  },
  middlemanStatus: {
    pending: { label: 'Oczekuje na middlemana', emoji: '⏳', color: 0xfbbf24 },
    assigned: { label: 'Middleman przypisany', emoji: '🤝', color: 0x7dd3fc },
    in_progress: { label: 'W trakcie', emoji: '🔄', color: 0x38bdf8 },
    completed: { label: 'Zakończona', emoji: '✅', color: 0x22c55e },
    cancelled: { label: 'Anulowana', emoji: '❌', color: 0xef4444 },
  },
  payoutStatus: {
    pending: { label: 'Oczekuje', emoji: '⏳', color: 0xfbbf24 },
    approved: { label: 'Zatwierdzona', emoji: '☑️', color: 0x38bdf8 },
    completed: { label: 'Zrealizowana', emoji: '✅', color: 0x22c55e },
    rejected: { label: 'Odrzucona', emoji: '❌', color: 0xef4444 },
  },
  directions: {
    sell: { label: 'Oddaję środki z platformy', short: 'Sprzedaż', emoji: '📤' },
    buy: { label: 'Kupuję środki na platformie', short: 'Zakup', emoji: '📥' },
  },
};
