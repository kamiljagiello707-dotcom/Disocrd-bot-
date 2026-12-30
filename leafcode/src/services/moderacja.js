const swoje = new Set();
const oznacz = (id) => {
  swoje.add(id);
  setTimeout(() => swoje.delete(id), 30000).unref?.();
};
const zrobilBot = (id) => swoje.delete(id);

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

module.exports = { KARY, zrobilBot, oznacz };
