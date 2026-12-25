// ⚔️ AnarchiaShop︲KARY, które bot daje sam: przerwa (reakcja „nie legit” bez dowodu), wyrzucenie i ban (osoba z blacklisty – config.blacklist.onJoin).
// bany od bota mają pełny log, więc zdarzenie Discorda nie loguje ich drugi raz
const swoje = new Set();
const oznacz = (userId) => {
  swoje.add(userId);
  setTimeout(() => swoje.delete(userId), 30000).unref?.();
};
const swojBan = (userId) => swoje.delete(userId);

const KARY = {
  timeout: { tytul: 'Przerwa', moze: (m) => m.moderatable, zrob: (m, powod, ms) => m.timeout(ms, powod) },
  kick: { tytul: 'Wyrzucenie', moze: (m) => m.kickable, zrob: (m, powod) => m.kick(powod) },
  ban: {
    tytul: 'Ban',
    moze: (m) => m.bannable,
    zrob: (m, powod) => {
      oznacz(m.id);
      return m.ban({ reason: powod });
    },
  },
};

module.exports = { KARY, swojBan, oznacz };
