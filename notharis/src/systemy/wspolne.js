// 🌙 Notharis Studio ︲ wspólne: panele, zakupy, czas, prywatne kanały, liczniki
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

const TK = () => config.tickets;
const randomTicketId = () => Array.from({ length: 8 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const msPanel = (title, blocks, footer, color) => {
  const c = newContainer(color);
  c.addTextDisplayComponents(head(title));
  for (const b of blocks) {
    c.addSeparatorComponents(sep());
    c.addTextDisplayComponents(text(Array.isArray(b) ? b.join('\n') : b));
  }
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot(footer));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
};
function addPurchaseMs({ guildId, clientId, sellerId, amount, note }) {
  db.counter += 1;
  const p = { number: db.counter, guildId, clientId, sellerId, amount, note: note || '', createdAt: now(), prowizja: sellerId ? prowizjaOf(guildId, sellerId) : 0 };
  db.purchases.push(p);
  saveDb();
  return p;
}

// czas Europe/Warsaw + „1d 12h” / „30.11.2026 20:00”
function warsawOffsetMs(utcMs) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Warsaw', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(new Date(utcMs))
      .map((x) => [x.type, x.value]),
  );
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - utcMs;
}
function parseEnd(input) {
  const s = String(input || '').trim().toLowerCase();
  const d = /^(\d{1,2})[.\-/](\d{1,2})(?:[.\-/](\d{2,4}))?(?:\s+(\d{1,2})[:.](\d{2}))?$/.exec(s);
  if (d) {
    let year = d[3] ? +d[3] : new Date().getFullYear();
    if (year < 100) year += 2000;
    const guess = Date.UTC(year, +d[2] - 1, +d[1], d[4] ? +d[4] : 20, d[5] ? +d[5] : 0);
    return guess - warsawOffsetMs(guess);
  }
  const units = { d: 86400000, dni: 86400000, dzien: 86400000, dzień: 86400000, h: 3600000, g: 3600000, godz: 3600000, m: 60000, min: 60000 };
  let total = 0;
  for (const [, n, u] of s.matchAll(/(\d+)\s*(dni|dzień|dzien|d|godz|h|g|min|m)/g)) total += +n * units[u];
  return total ? Date.now() + total : null;
}

// prywatny kanał tworzony, gdy brak w configu
async function privateChannel(guild, id, name, type = ChannelType.GuildText, extra = {}) {
  if (isId(id)) {
    const ch = await guild.channels.fetch(id).catch(() => null);
    if (ch) return ch;
  }
  const all = await guild.channels.fetch();
  const found = all.find((c) => c && c.type === type && c.name === name);
  if (found) return found;
  return guild.channels.create({
    name,
    type,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
      { id: guild.members.me.id, type: OverwriteType.Member, allow: [...RK_VIEW, PermissionFlagsBits.ManageChannels] },
      ...TK().staffRoleIds.filter(isId).map((r) => ({ id: r, type: OverwriteType.Role, allow: [PermissionFlagsBits.ViewChannel] })),
    ],
    ...extra,
  });
}

// liczniki w nazwach kanałów (np. „legit-checki→1010”) – Discord pozwala zmienić nazwę 2× / 10 min
const renameState = {};
function bumpCounter(channel, key) {
  sys.counters[key] = (sys.counters[key] || 0) + 1;
  saveSys();
  const st = (renameState[channel.id] ||= { last: 0 });
  if (st.timer) return;
  st.timer = setTimeout(async () => {
    st.timer = null;
    st.last = Date.now();
    const ch = await client.channels.fetch(channel.id).catch(() => null);
    if (!ch || !/\d+$/.test(ch.name)) return;
    const name = ch.name.replace(/\d+$/, String(sys.counters[key]));
    if (name !== ch.name) await ch.setName(name).catch((e) => console.error('Licznik kanału:', e.message));
  }, Math.max(0, st.last + 5 * 60000 - Date.now()));
}

// panel „zawsze na dole” (opinie, legit check): usuwa poprzedni panel bota i wysyła nowy pod ostatnią wiadomością.
// Szuka też starych paneli bez zapisanego ID (np. po przeniesieniu bota na inny hosting), żeby nie było duplikatów.
const naDoleTimers = {};
function panelNaDole(channel, { store, save, build, marker, delay = 2500 }) {
  clearTimeout(naDoleTimers[channel.id]);
  naDoleTimers[channel.id] = setTimeout(async () => {
    const old = store[channel.id];
    if (old) await channel.messages.delete(old).catch(() => {});
    const recent = await Promise.resolve()
      .then(() => channel.messages.fetch({ limit: 30 }))
      .catch(() => null);
    for (const x of recent?.values?.() || []) {
      if (x.id === old || x.author?.id !== client.user.id) continue;
      if (JSON.stringify(x.components?.map((c) => c.toJSON?.()) || []).includes(marker)) await x.delete().catch(() => {});
    }
    const msg = await channel.send(build()).catch((e) => console.error('Panel na dole:', e.message));
    if (msg) {
      store[channel.id] = msg.id;
      save();
    }
  }, delay);
}

Object.assign(global, { TK, randomTicketId, msPanel, addPurchaseMs, warsawOffsetMs, parseEnd, privateChannel, renameState, bumpCounter, naDoleTimers, panelNaDole });
