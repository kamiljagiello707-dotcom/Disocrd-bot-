// Panele „zawsze na dole” (opinie, blacklista, oszuści): po nowym wpisie stary panel znika,
// a nowy pojawia się pod ostatnią wiadomością. Plus licznik w nazwie kanału.
const client = require('./client');
const { setup } = require('./miejsca');

const timers = {};
function naDole(channel, build, marker, delay = 2500) {
  if (!channel) return;
  setup.data.sticky = setup.data.sticky || {};
  clearTimeout(timers[channel.id]);
  timers[channel.id] = setTimeout(async () => {
    const old = setup.data.sticky[channel.id];
    if (old) await channel.messages.delete(old).catch(() => {});
    // stare panele bez zapisanego ID (np. po przenosinach bota) – żeby nie było duplikatów
    const recent = await Promise.resolve()
      .then(() => channel.messages.fetch({ limit: 25 }))
      .catch(() => null);
    for (const x of recent?.values?.() || []) {
      if (x.id === old || x.author?.id !== client.user?.id) continue;
      if (JSON.stringify(x.components?.map((c) => c.toJSON?.()) || []).includes(marker)) await x.delete().catch(() => {});
    }
    const msg = await channel.send(build()).catch((e) => console.error('Panel na dole:', e.message));
    if (msg) {
      setup.data.sticky[channel.id] = msg.id;
      setup.save();
    }
  }, delay);
}

// licznik w nazwie kanału, np. „⭐・opinie-128” (Discord pozwala na 2 zmiany nazwy / 10 min)
const liczniki = {};
function licznikWNazwie(channel, n) {
  if (!channel?.setName) return;
  const st = (liczniki[channel.id] = liczniki[channel.id] || { last: 0, timer: null, n });
  st.n = n;
  const run = () => {
    st.timer = null;
    st.last = Date.now();
    const base = channel.name.replace(/[-・︱|]?\d+$/, '');
    channel.setName(`${base}-${st.n}`).catch(() => {});
  };
  if (st.timer) return;
  const wait = Math.max(0, st.last + 6 * 60000 - Date.now());
  st.timer = setTimeout(run, wait || 1000);
}

module.exports = { naDole, licznikWNazwie };
