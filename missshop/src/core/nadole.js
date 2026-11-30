// Panele „zawsze na dole” (opinie, legit check) + liczniki w nazwach kanałów („opinie→128”)
const client = require('./client');
const { setup } = require('./miejsca');

const timers = {};
function naDole(channel, build, marker, delay = 2500) {
  if (!channel) return;
  clearTimeout(timers[channel.id]);
  timers[channel.id] = setTimeout(async () => {
    const old = setup.data.sticky[channel.id];
    if (old) await channel.messages.delete(old).catch(() => {});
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

// Discord pozwala zmienić nazwę kanału 2× na 10 min – dlatego najwyżej raz na ~6 min
const liczniki = {};
function licznik(channel, n) {
  if (!channel?.setName) return;
  const st = (liczniki[channel.id] = liczniki[channel.id] || { last: 0, timer: null });
  st.n = n;
  if (st.timer) return;
  st.timer = setTimeout(
    () => {
      st.timer = null;
      st.last = Date.now();
      const base = channel.name.replace(/(→|-|・)?\d+$/, '');
      channel.setName(`${base}→${st.n}`).catch(() => {});
    },
    Math.max(1000, st.last + 6 * 60000 - Date.now()),
  );
}

module.exports = { naDole, licznik };
